"use client";

import { useEffect, useState } from "react";
import { LocaleProvider, type LocaleSeed } from "@/components/layout/localeProvider";
import { StatusScreen } from "@/components/shared/statusScreen";
import {
  DEFAULT_LOCALE,
  isLocaleSegment,
  localeDirection,
  localeFromPath,
  readLocaleCookie,
} from "@/lib/localePath";
import { apiRequest } from "@/lib/useApi";
import { useI18n } from "@/store/portfolioStore";

function readClientLocale() {
  if (typeof window === "undefined") return DEFAULT_LOCALE;
  const fromPath = localeFromPath(window.location.pathname);
  if (fromPath) return fromPath;
  const cookie = readLocaleCookie()?.toLowerCase();
  if (cookie && isLocaleSegment(cookie)) return cookie;
  return DEFAULT_LOCALE;
}

function fallbackSeed(locale: string): LocaleSeed {
  return {
    locale,
    direction: localeDirection(locale),
    translations: {},
  };
}

function RootErrorBody({ reset }: { reset: () => void }) {
  const { t } = useI18n();
  return (
    <StatusScreen
      code="500"
      title={t("errorTitle", "Something Went Wrong")}
      description={t(
        "errorDesc",
        "An unexpected error occurred while rendering this view.",
      )}
      onRetry={reset}
    />
  );
}

export default function RootError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [seed, setSeed] = useState<LocaleSeed>(() =>
    fallbackSeed(readClientLocale()),
  );

  useEffect(() => {
    const locale = readClientLocale();
    let active = true;
    void apiRequest<{
      success: true;
      data: {
        code?: string;
        direction?: "ltr" | "rtl";
        translations?: Record<string, string>;
      };
    }>(`/languages/${locale}`, { locale })
      .then((payload) => {
        if (!active) return;
        const code = String(payload.data.code ?? locale).toLowerCase();
        setSeed({
          locale: code,
          direction:
            payload.data.direction === "rtl" || payload.data.direction === "ltr"
              ? payload.data.direction
              : localeDirection(code),
          translations: payload.data.translations ?? {},
        });
      })
      .catch(() => {
        if (active) setSeed(fallbackSeed(locale));
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <LocaleProvider seed={seed}>
      <RootErrorBody reset={reset} />
    </LocaleProvider>
  );
}
