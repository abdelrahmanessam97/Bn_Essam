"use client";

import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  type ReactNode,
} from "react";
import { persistLocale } from "@/lib/localePath";

export interface LocaleSeed {
  locale: string;
  direction: "ltr" | "rtl";
  translations: Record<string, string>;
}

const LocaleContext = createContext<LocaleSeed | null>(null);

export function useLocaleSeed() {
  return useContext(LocaleContext);
}

export function LocaleProvider({
  seed,
  children,
}: {
  seed: LocaleSeed;
  children: ReactNode;
}) {
  useLayoutEffect(() => {
    document.documentElement.lang = seed.locale;
    document.documentElement.dir = seed.direction;
  }, [seed.locale, seed.direction]);

  useEffect(() => {
    persistLocale(seed.locale);
  }, [seed.locale]);

  return (
    <LocaleContext.Provider value={seed}>{children}</LocaleContext.Provider>
  );
}
