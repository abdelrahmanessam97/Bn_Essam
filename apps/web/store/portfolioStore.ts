"use client";

import { useCallback } from "react";
import { create } from "zustand";
import { apiRequest, clearApiCache } from "@/lib/useApi";
import {
  localeDirection,
  localeFromPath,
  persistLocale,
  readStoredLocale,
} from "@/lib/localePath";
import { applyPortfolioThemeDom } from "@/lib/themeDom";
import { useLocaleSeed } from "@/components/layout/localeProvider";
import type {
  LanguageData,
  LanguageSummary,
  LocalizedText,
  MediaData,
  ProjectData,
  SiteContent,
  ThemeSettings,
} from "@/types/api";

let localeReqSeq = 0;
let bootstrapPromise: Promise<void> | null = null;
let reloadPromise: Promise<void> | null = null;

interface PortfolioState {
  initialized: boolean;
  loading: boolean;
  error: string | null;
  content: SiteContent | null;
  theme: ThemeSettings | null;
  projects: ProjectData[];
  languages: LanguageSummary[];
  locale: string;
  direction: "ltr" | "rtl";
  translations: Record<string, string>;
  dictionaries: Record<string, Record<string, string>>;
  dataVersion: number;
  logoUrl: string | null;
  resume: MediaData | null;
  cmdOpen: boolean;
  setCmdOpen: (open: boolean) => void;
  bootstrap: () => Promise<void>;
  reload: () => Promise<void>;
  switchLocale: (code: string) => Promise<void>;
}

function applyHtmlLocale(code: string, direction: "ltr" | "rtl") {
  if (typeof document === "undefined") return;
  document.documentElement.lang = code;
  document.documentElement.dir = direction;
}

async function fetchPortfolioPayload(reload: boolean) {
  const cache = reload ? ("reload" as const) : ("default" as const);
  const [contentRes, themeRes, projectsRes, languagesRes] = await Promise.all([
    apiRequest<{ success: true; data: SiteContent }>("/content", { cache }),
    apiRequest<{ success: true; data: ThemeSettings }>("/theme", { cache }),
    apiRequest<{ success: true; data: ProjectData[] }>(
      "/projects?page=1&limit=100",
      { cache },
    ),
    apiRequest<{ success: true; data: LanguageSummary[] }>(
      "/languages?page=1&limit=100",
      { cache },
    ),
  ]);

  const [logoRes, resumeRes] = await Promise.allSettled([
    apiRequest<{ success: true; data: MediaData[] }>(
      "/media?page=1&limit=1&kind=logo",
      { cache },
    ),
    apiRequest<{ success: true; data: MediaData | null }>("/media/resume", {
      cache,
    }),
  ]);

  const resolvedLogoUrl =
    logoRes.status === "fulfilled" ? (logoRes.value.data[0]?.url ?? null) : null;

  return {
    content: contentRes.data,
    theme: themeRes.data,
    projects: [...projectsRes.data].sort((a, b) => a.order - b.order),
    languages: languagesRes.data,
    logoUrl: resolvedLogoUrl,
    resume: resumeRes.status === "fulfilled" ? resumeRes.value.data : null,
  };
}

function resolveLanguage(
  enabledLangs: LanguageSummary[],
  preferredCode: string | null,
): LanguageSummary {
  return (
    enabledLangs.find((l) => l.code === preferredCode) ??
    enabledLangs.find((l) => l.isDefault) ??
    enabledLangs[0] ?? {
      id: "en",
      code: "en",
      name: "English",
      nativeName: "English",
      direction: "ltr",
      isDefault: true,
      enabled: true,
    }
  );
}

async function fetchDictionary(
  code: string,
  reload: boolean,
): Promise<Record<string, string>> {
  try {
    const langDetail = await apiRequest<{
      success: true;
      data: LanguageData;
    }>(`/languages/${code}`, {
      locale: code,
      cache: reload ? "reload" : "default",
    });
    return langDetail.data.translations ?? {};
  } catch {
    return {};
  }
}

export const usePortfolioStore = create<PortfolioState>((set, get) => ({
  initialized: false,
  loading: true,
  error: null,
  content: null,
  theme: null,
  projects: [],
  languages: [],
  locale: "en",
  direction: "ltr",
  translations: {},
  dictionaries: {},
  dataVersion: 0,
  logoUrl: null,
  resume: null,
  cmdOpen: false,

  setCmdOpen: (open) => set({ cmdOpen: open }),

  bootstrap: async () => {
    const state = get();
    if (state.initialized && !state.error) return;
    if (bootstrapPromise) return bootstrapPromise;

    bootstrapPromise = (async () => {
      set({ loading: true, error: null });
      try {
        const payload = await fetchPortfolioPayload(false);
        applyPortfolioThemeDom(payload.theme.colors, payload.logoUrl);

        const pathCode =
          typeof window !== "undefined"
            ? localeFromPath(window.location.pathname)
            : null;
        const storedCode = readStoredLocale();
        const defaultLang = resolveLanguage(
          payload.languages,
          pathCode ?? storedCode,
        );
        const translations = await fetchDictionary(defaultLang.code, false);
        const dictionaries: Record<string, Record<string, string>> = {
          [defaultLang.code]: translations,
        };
        if (defaultLang.code !== "en") {
          dictionaries.en = await fetchDictionary("en", false);
        }

        applyHtmlLocale(defaultLang.code, defaultLang.direction);
        persistLocale(defaultLang.code);

        set({
          initialized: true,
          loading: false,
          error: null,
          content: payload.content,
          theme: payload.theme,
          projects: payload.projects,
          languages: payload.languages,
          locale: defaultLang.code,
          direction: defaultLang.direction,
          translations,
          dictionaries,
          logoUrl: payload.logoUrl,
          resume: payload.resume,
        });
      } catch (reason) {
        set({
          initialized: true,
          loading: false,
          error:
            reason instanceof Error
              ? reason.message
              : "Could not load portfolio data from the API.",
        });
      } finally {
        bootstrapPromise = null;
      }
    })();

    return bootstrapPromise;
  },

  reload: async () => {
    const state = get();
    if (!state.initialized) {
      await get().bootstrap();
      return;
    }
    if (reloadPromise) return reloadPromise;

    reloadPromise = (async () => {
      try {
        clearApiCache();
        const payload = await fetchPortfolioPayload(true);
        applyPortfolioThemeDom(payload.theme.colors, payload.logoUrl);

        const current = get();
        const nextLang = resolveLanguage(payload.languages, current.locale);
        const translations = await fetchDictionary(nextLang.code, true);
        const dictionaries = {
          ...current.dictionaries,
          [nextLang.code]: translations,
        };
        if (nextLang.code !== "en") {
          dictionaries.en = await fetchDictionary("en", true);
        }

        applyHtmlLocale(nextLang.code, nextLang.direction);

        set({
          error: null,
          content: payload.content,
          theme: payload.theme,
          projects: payload.projects,
          languages: payload.languages,
          locale: nextLang.code,
          direction: nextLang.direction,
          translations,
          dictionaries,
          logoUrl: payload.logoUrl,
          resume: payload.resume,
          dataVersion: current.dataVersion + 1,
        });
      } catch {
        // Keep the last successful payload on screen
      } finally {
        reloadPromise = null;
      }
    })();

    return reloadPromise;
  },

  switchLocale: async (code: string) => {
    const seq = ++localeReqSeq;
    const { languages, dictionaries, locale } = get();
    if (code === locale) return;

    const target = languages.find((l) => l.code === code);
    const direction = target?.direction ?? localeDirection(code);
    const cached = dictionaries[code];
    const currentTheme = get().theme;
    if (currentTheme) {
      applyPortfolioThemeDom(currentTheme.colors, get().logoUrl);
    }

    if (cached) {
      persistLocale(code);
      applyHtmlLocale(code, direction);
      set({ locale: code, direction, translations: cached });
    }

    try {
      const langDetail = await apiRequest<{
        success: true;
        data: LanguageData;
      }>(`/languages/${code}`, { locale: code });
      if (seq !== localeReqSeq) return;
      const translations = langDetail.data.translations ?? {};
      const dictionaries = { ...get().dictionaries, [code]: translations };
      if (code !== "en" && !dictionaries.en) {
        dictionaries.en = await fetchDictionary("en", false);
      }
      persistLocale(code);
      applyHtmlLocale(code, langDetail.data.direction);
      set({
        locale: code,
        direction: langDetail.data.direction,
        translations,
        dictionaries,
      });
    } catch {
      // Keep the previous locale if the first dictionary fetch fails
    }
  },
}));

export function useI18n() {
  const seed = useLocaleSeed();
  const initialized = usePortfolioStore((s) => s.initialized);
  const storeLocale = usePortfolioStore((s) => s.locale);
  const storeDirection = usePortfolioStore((s) => s.direction);
  const storeTranslations = usePortfolioStore((s) => s.translations);
  const dictionaries = usePortfolioStore((s) => s.dictionaries);
  const locale = initialized ? storeLocale : (seed?.locale ?? storeLocale);
  const direction = initialized
    ? storeDirection
    : (seed?.direction ?? storeDirection);
  const translations =
    initialized && Object.keys(storeTranslations).length > 0
      ? storeTranslations
      : (seed?.translations ?? storeTranslations);
  const english = dictionaries.en ?? (locale === "en" ? translations : {});

  const t = useCallback(
    (key: string, fallback: string) => {
      const hit = translations[key] || english[key];
      return hit && hit.trim().length > 0 ? hit : fallback;
    },
    [english, translations],
  );

  const loc = useCallback(
    (value: LocalizedText | undefined, fallback = "") => {
      if (!value) return fallback;
      const localized = value[locale];
      if (localized && localized.trim().length > 0) return localized;
      return value.en || fallback;
    },
    [locale],
  );

  return { locale, direction, translations, t, loc };
}
