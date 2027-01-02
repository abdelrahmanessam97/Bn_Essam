import { Suspense } from "react";
import { notFound } from "next/navigation";
import { LocaleProvider } from "@/components/layout/localeProvider";
import { Toaster } from "@/components/ui/sonner";
import { isLocaleSegment, localeDirection } from "@/lib/localePath";
import {
  fetchEnabledLocaleCodes,
  fetchLocalePayload,
} from "@/lib/localeServer";

export async function generateStaticParams() {
  const locales = await fetchEnabledLocaleCodes();
  return (locales.length > 0 ? locales : ["en", "ar"]).map((locale) => ({
    locale,
  }));
}

async function LocaleShell({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: rawLocale } = await params;
  const locale = rawLocale.toLowerCase();
  if (!isLocaleSegment(locale)) notFound();

  const [enabled, payload] = await Promise.all([
    fetchEnabledLocaleCodes(),
    fetchLocalePayload(locale),
  ]);

  if (enabled.length > 0 && !enabled.includes(locale)) notFound();

  const resolved =
    payload ?? {
      code: locale,
      direction: localeDirection(locale),
      translations: {},
    };

  return (
    <LocaleProvider
      seed={{
        locale: resolved.code,
        direction: resolved.direction,
        translations: resolved.translations,
      }}
    >
      {children}
      <Toaster />
    </LocaleProvider>
  );
}

export default function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <LocaleShell params={params}>{children}</LocaleShell>
    </Suspense>
  );
}


