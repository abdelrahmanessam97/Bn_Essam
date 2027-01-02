"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuthStore } from "@/store/authStore";
import type { ApiErrorBody, FieldError } from "@/types/api";

const apiBaseUrl = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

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

function apiUrl(path: string): string {
  return `${apiBaseUrl}/admin${path}`;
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

function buildHeaders(options: RequestOptions): Record<string, string> {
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
  return headers;
}

export async function refreshSession(): Promise<boolean> {
  const refreshToken = useAuthStore.getState().refreshToken;
  const headers: Record<string, string> = {
    "Accept-Language": "en",
  };
  if (refreshToken) headers["X-Refresh-Token"] = refreshToken;

  let response: Response;
  try {
    response = await fetch(apiUrl("/auth/refresh"), {
      method: "POST",
      credentials: "include",
      headers,
    });
  } catch {
    return Boolean(useAuthStore.getState().accessToken);
  }

  const body = (await parseBody(response)) as
    | { success: true; data: { accessToken: string; refreshToken: string } }
    | ApiErrorBody
    | null;

  if (!response.ok || !body || body.success !== true) {
    if (response.status === 401 || response.status === 403) {
      useAuthStore.getState().clearSession();
      clearApiCache();
    }
    return false;
  }

  useAuthStore.getState().setTokens(body.data.accessToken, body.data.refreshToken);
  return true;
}

async function send(path: string, options: RequestOptions, retried: boolean): Promise<Response> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method: options.method ?? "GET",
      credentials: "include",
      headers: buildHeaders(options),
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
    useAuthStore.getState().clearSession();
    clearApiCache();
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

interface RemoteState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

function cachedState<T>(path: string | null): RemoteState<T> | null {
  if (!path) return null;
  const cached = peekApiCache<T>(path);
  return cached === undefined ? null : { data: cached, error: null, loading: false };
}

export function useApi<T>(path: string | null) {
  const hydrated = useAuthStore((state) => state.hydrated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [state, setState] = useState<RemoteState<T>>(
    () => cachedState<T>(path) ?? { data: null, error: null, loading: true },
  );
  const [tick, setTick] = useState(0);

  const cached = hydrated && accessToken ? cachedState<T>(path) : null;
  const data = state.data ?? cached?.data ?? null;
  const loading = Boolean(path) && !data && (state.loading || !hydrated || !accessToken);
  const error = data ? null : state.error;

  useEffect(() => {
    if (!hydrated || !accessToken || !path) return;
    let active = true;
    if (tick === 0) {
      const hit = peekApiCache<T>(path);
      if (hit !== undefined) {
        queueMicrotask(() => {
          if (active) setState({ data: hit, error: null, loading: false });
        });
        return () => {
          active = false;
        };
      }
    }

    if (tick === 0) {
      queueMicrotask(() => {
        if (active) {
          setState((current) =>
            current.data ? current : { data: null, error: null, loading: true },
          );
        }
      });
    }

    apiRequest<T>(path, tick > 0 ? { cache: "reload" } : {})
      .then((next) => {
        if (active) setState({ data: next, error: null, loading: false });
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setState((current) => ({
          data: current.data,
          error: reason instanceof Error ? reason.message : "Could not load this data.",
          loading: false,
        }));
      });
    return () => {
      active = false;
    };
  }, [hydrated, accessToken, path, tick]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: current.data ? false : true, error: null }));
    setTick((value) => value + 1);
  }, []);

  const mutate = useCallback((updater: (current: T) => T) => {
    setState((current) => (current.data ? { ...current, data: updater(current.data) } : current));
  }, []);

  return { data, error, loading, reload, mutate };
}
