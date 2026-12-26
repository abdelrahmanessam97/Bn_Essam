import { apiBaseUrl } from "@/lib/config";
import { useAuthStore } from "@/store/authStore";
import type { ApiErrorBody, FieldError } from "@/types/api";

export class ApiError extends Error {
  status: number;
  errors: FieldError[];

  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

export class ConnectionError extends Error {
  constructor() {
    super("The admin API is not reachable. Check that it is running, then try again.");
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  auth?: boolean;
  form?: FormData;
  cache?: "default" | "reload";
}

let refreshInFlight: Promise<boolean> | null = null;
const getCache = new Map<string, unknown>();
const getInflight = new Map<string, Promise<unknown>>();
let cacheEpoch = 0;

const CACHE_ROOTS = [
  "/messages",
  "/projects",
  "/content",
  "/theme",
  "/profile",
  "/languages",
  "/notifications",
  "/definitions",
  "/media",
];

function adminUrl(path: string): string {
  return `${apiBaseUrl.replace(/\/$/, "")}/admin${path}`;
}

function requestMethod(options: RequestOptions): string {
  return (options.method ?? "GET").toUpperCase();
}

function cacheKey(path: string, options: RequestOptions): string {
  const scope = options.auth === false ? "public" : "session";
  return `${scope}:${path}`;
}

function canCacheGet(path: string, options: RequestOptions): boolean {
  if (requestMethod(options) !== "GET") return false;
  if (options.form || options.body !== undefined) return false;
  if (path.startsWith("/auth/") || path.startsWith("/profile/password")) return false;
  return true;
}

function pathMatchesRoot(path: string, root: string): boolean {
  return path === root || path.startsWith(`${root}/`) || path.startsWith(`${root}?`);
}

export function peekApiCache<T>(path: string, options: RequestOptions = {}): T | undefined {
  if (!canCacheGet(path, options)) return undefined;
  const key = cacheKey(path, options);
  return getCache.has(key) ? (getCache.get(key) as T) : undefined;
}

export function clearApiCache(): void {
  cacheEpoch += 1;
  getCache.clear();
  getInflight.clear();
}

export function invalidateApiCache(path: string): void {
  invalidateAfterWrite(path);
}

function invalidateAfterWrite(path: string): void {
  cacheEpoch += 1;
  const root = CACHE_ROOTS.find((item) => pathMatchesRoot(path, item));
  if (!root) {
    getCache.clear();
    getInflight.clear();
    return;
  }
  for (const key of [...getCache.keys()]) {
    const cachedPath = key.slice(key.indexOf(":") + 1);
    if (pathMatchesRoot(cachedPath, root)) getCache.delete(key);
  }
  for (const key of [...getInflight.keys()]) {
    const pendingPath = key.slice(key.indexOf(":") + 1);
    if (pathMatchesRoot(pendingPath, root)) getInflight.delete(key);
  }
}

async function parseBody(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function refreshSession(): Promise<boolean> {
  const refreshToken = useAuthStore.getState().refreshToken;
  if (!refreshToken) return false;

  const response = await fetch(adminUrl("/auth/refresh"), {
    method: "POST",
    headers: {
      "Accept-Language": "en",
      "X-Refresh-Token": refreshToken,
    },
  });
  const body = (await parseBody(response)) as
    | { success: true; data: { accessToken: string; refreshToken: string } }
    | ApiErrorBody
    | null;

  if (!response.ok || !body || body.success !== true) {
    useAuthStore.getState().clearSession();
    clearApiCache();
    return false;
  }

  useAuthStore.getState().setTokens(body.data.accessToken, body.data.refreshToken);
  return true;
}

async function send(path: string, options: RequestOptions, retried: boolean): Promise<Response> {
  const headers: Record<string, string> = {
    "Accept-Language": "en",
    ...(options.headers ?? {}),
  };
  const token = useAuthStore.getState().accessToken;
  if (options.auth !== false && token) {
    headers.Authorization = `Bearer ${token}`;
  }
  if (options.body !== undefined && !options.form) {
    headers["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(adminUrl(path), {
      method: options.method ?? "GET",
      headers,
      body: options.form ?? (options.body !== undefined ? JSON.stringify(options.body) : undefined),
    });
  } catch {
    throw new ConnectionError();
  }

  if (response.status === 401 && options.auth !== false && !retried) {
    refreshInFlight ??= refreshSession().finally(() => {
      refreshInFlight = null;
    });
    const refreshed = await refreshInFlight;
    if (refreshed) return send(path, options, true);
  }

  return response;
}

async function executeRequest<T>(path: string, options: RequestOptions): Promise<T> {
  const response = await send(path, options, false);
  const body = (await parseBody(response)) as (T & ApiErrorBody) | null;

  if (!response.ok || !body || body.success === false) {
    const message =
      body && "message" in body && body.message
        ? body.message
        : "The request failed. Please try again.";
    throw new ApiError(response.status, message, body?.errors ?? []);
  }

  return body;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = requestMethod(options);

  if (method !== "GET") {
    const result = await executeRequest<T>(path, options);
    if (path.startsWith("/auth/logout") || path.startsWith("/auth/login")) clearApiCache();
    else invalidateAfterWrite(path);
    return result;
  }

  const key = cacheKey(path, options);
  const reload = options.cache === "reload";
  if (!reload && canCacheGet(path, options) && getCache.has(key)) {
    return getCache.get(key) as T;
  }

  if (!reload) {
    const pending = getInflight.get(key);
    if (pending) return pending as Promise<T>;
  }

  const epoch = cacheEpoch;
  const request = executeRequest<T>(path, options)
    .then((value) => {
      if (canCacheGet(path, options) && epoch === cacheEpoch) getCache.set(key, value);
      return value;
    })
    .finally(() => {
      if (getInflight.get(key) === request) getInflight.delete(key);
    });

  getInflight.set(key, request);
  return request;
}

export function applyFieldErrors(
  error: unknown,
  setError: (field: string, issue: { message: string }) => void,
): string | null {
  if (error instanceof ConnectionError) return error.message;
  if (!(error instanceof ApiError)) return "Something went wrong. Please try again.";
  if (error.errors.length === 0) return error.message;
  for (const item of error.errors) {
    setError(item.field, { message: item.message });
  }
  return error.errors.length === 1 ? null : error.message;
}
