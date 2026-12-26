"use client";

import { useCallback, useEffect, useState } from "react";
import { apiRequest, peekApiCache } from "@/lib/api";
import { useAuthStore } from "@/store/authStore";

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

export function useRemote<T>(path: string | null) {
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
