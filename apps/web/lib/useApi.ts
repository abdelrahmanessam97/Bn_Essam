"use client";

import { useCallback, useEffect, useState } from "react";
import { localeFromPath, readStoredLocale } from "@/lib/localePath";
import type { ApiErrorBody, FieldError } from "@/types/api";

const apiBaseUrl = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
).replace(/\/+$/, "");

export class ApiError extends Error {
  status: number;
  errors: FieldError[];

  constructor(status: number, message: string, errors: FieldError[] = []) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.errors = errors;
  }
}

export class ConnectionError extends Error {
  constructor() {
    super("Portfolio API is currently unreachable. Please check your connection and try again.");
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  locale?: string;
  signal?: AbortSignal;
  cache?: "default" | "reload";
  noCache?: boolean;
}

const getCache = new Map<string, unknown>();
const getInflight = new Map<string, Promise<unknown>>();
let cacheEpoch = 0;

const CACHE_ROOTS = [
  "/messages",
  "/projects",
  "/content",
  "/theme",
  "/languages",
  "/definitions",
  "/media",
];

function apiUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${apiBaseUrl}/web${normalized}`;
}

function requestMethod(options: RequestOptions): string {
  return (options.method ?? "GET").toUpperCase();
}

function requestLocale(options: RequestOptions): string | undefined {
  if (options.locale) return options.locale;
  if (typeof window === "undefined") return undefined;
  return localeFromPath(window.location.pathname) ?? readStoredLocale() ?? undefined;
}

function cacheKey(path: string, options: RequestOptions): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return `${normalized}::${requestLocale(options) ?? ""}`;
}

function canCacheGet(path: string, options: RequestOptions): boolean {
  if (typeof window === "undefined") return false;
  if (requestMethod(options) !== "GET") return false;
  if (options.body !== undefined || options.signal || options.noCache) return false;
  return Boolean(path);
}

function pathMatchesRoot(path: string, root: string): boolean {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  return (
    normalized === root ||
    normalized.startsWith(`${root}/`) ||
    normalized.startsWith(`${root}?`)
  );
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
    const cachedPath = key.split("::")[0] ?? key;
    if (pathMatchesRoot(cachedPath, root)) getCache.delete(key);
  }
  for (const key of [...getInflight.keys()]) {
    const pendingPath = key.split("::")[0] ?? key;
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
    Accept: "application/json",
    ...(options.headers ?? {}),
  };
  const locale = requestLocale(options);
  if (locale) {
    headers["Accept-Language"] = locale;
  }
  if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  return headers;
}

async function send(path: string, options: RequestOptions): Promise<Response> {
  try {
    return await fetch(apiUrl(path), {
      method: options.method ?? "GET",
      headers: buildHeaders(options),
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
      cache: requestMethod(options) === "GET" && !options.noCache ? "default" : "no-store",
      signal: options.signal,
    });
  } catch {
    throw new ConnectionError();
  }
}

async function executeRequest<T>(path: string, options: RequestOptions): Promise<T> {
  const response = await send(path, options);
  const body = (await parseBody(response)) as (T & ApiErrorBody) | null;

  if (!response.ok || !body || body.success === false) {
    const message =
      body && "message" in body && body.message
        ? body.message
        : `Request failed (${response.status})`;
    throw new ApiError(response.status, message, body?.errors ?? []);
  }

  return body;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = requestMethod(options);

  if (method !== "GET") {
    const result = await executeRequest<T>(path, options);
    invalidateAfterWrite(path);
    return result;
  }

  const key = cacheKey(path, options);
  const reload = options.cache === "reload" || Boolean(options.noCache);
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

  if (!reload) getInflight.set(key, request);
  return request;
}

export function applyFieldErrors(
  error: unknown,
  setError: (field: string, issue: { message: string }) => void,
): string | null {
  if (error instanceof ConnectionError) return error.message;
  if (!(error instanceof ApiError)) {
    return error instanceof Error ? error.message : "errors.generic";
  }
  if (error.errors.length === 0) return error.message;
  for (const item of error.errors) {
    if (item.field) setError(item.field, { message: item.message });
  }
  return error.errors.length === 1 ? null : error.message;
}

interface RemoteState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

function cachedState<T>(path: string | null, options: RequestOptions): RemoteState<T> | null {
  if (!path) return null;
  const cached = peekApiCache<T>(path, options);
  return cached === undefined ? null : { data: cached, error: null, loading: false };
}

export function useApi<T>(path: string | null, options: RequestOptions = {}) {
  const locale = options.locale;
  const [state, setState] = useState<RemoteState<T>>(
    () => cachedState<T>(path, options) ?? { data: null, error: null, loading: true },
  );
  const [tick, setTick] = useState(0);

  const cached = cachedState<T>(path, { locale });
  const data = state.data ?? cached?.data ?? null;
  const loading = Boolean(path) && !data && state.loading;
  const error = data ? null : state.error;

  useEffect(() => {
    if (!path) return;
    let active = true;
    const requestOptions: RequestOptions = {
      locale,
      cache: tick > 0 ? "reload" : "default",
    };

    if (tick === 0) {
      const hit = peekApiCache<T>(path, requestOptions);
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

    apiRequest<T>(path, requestOptions)
      .then((next) => {
        if (active) setState({ data: next, error: null, loading: false });
      })
      .catch((reason: unknown) => {
        if (!active) return;
        setState((current) => ({
          data: current.data,
          error: reason instanceof Error ? reason.message : "errors.loadFailed",
          loading: false,
        }));
      });

    return () => {
      active = false;
    };
  }, [path, locale, tick]);

  const reload = useCallback(() => {
    setState((current) => ({ ...current, loading: current.data ? false : true, error: null }));
    setTick((value) => value + 1);
  }, []);

  const mutate = useCallback((updater: (current: T) => T) => {
    setState((current) => (current.data ? { ...current, data: updater(current.data) } : current));
  }, []);

  return { data, error, loading, reload, mutate };
}
