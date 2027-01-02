import { cacheLife } from "next/cache";
import { localeDirection } from "@/lib/localePath";
import type { ThemeColors } from "@/types/api";

const API_BASE = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"
).replace(/\/+$/, "");

export interface LocalePayload {
  code: string;
  direction: "ltr" | "rtl";
  translations: Record<string, string>;
}

export async function fetchEnabledLocaleCodes(): Promise<string[]> {
  "use cache";
  cacheLife("minutes");
  try {
    const response = await fetch(`${API_BASE}/web/languages?page=1&limit=100`);
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      data?: Array<{ code?: string; enabled?: boolean }>;
    };
    return (payload.data ?? [])
      .filter((language) => language.enabled !== false && language.code)
      .map((language) => String(language.code).toLowerCase());
  } catch {
    return [];
  }
}

export async function fetchLocalePayload(
  code: string,
): Promise<LocalePayload | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const response = await fetch(`${API_BASE}/web/languages/${code}`);
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: {
        code?: string;
        direction?: "ltr" | "rtl";
        enabled?: boolean;
        translations?: Record<string, string>;
      };
    };
    if (!payload.data || payload.data.enabled === false) return null;
    const resolved = String(payload.data.code ?? code).toLowerCase();
    return {
      code: resolved,
      direction:
        payload.data.direction === "rtl" || payload.data.direction === "ltr"
          ? payload.data.direction
          : localeDirection(resolved),
      translations: payload.data.translations ?? {},
    };
  } catch {
    return null;
  }
}

export async function fetchBrandLogoUrl(): Promise<string | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const response = await fetch(
      `${API_BASE}/web/media?page=1&limit=1&kind=logo`,
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: Array<{ url?: string }>;
    };
    const url = payload.data?.[0]?.url;
    return url ? String(url) : null;
  } catch {
    return null;
  }
}

export async function fetchThemeColors(): Promise<ThemeColors | null> {
  "use cache";
  cacheLife("minutes");
  try {
    const response = await fetch(`${API_BASE}/web/theme`);
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      data?: { colors?: ThemeColors };
    };
    const colors = payload.data?.colors;
    if (
      !colors?.bg ||
      !colors.surface ||
      !colors.ink ||
      !colors.muted ||
      !colors.border ||
      !colors.accent
    ) {
      return null;
    }
    return colors;
  } catch {
    return null;
  }
}
