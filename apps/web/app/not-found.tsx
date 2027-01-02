import { cookies } from "next/headers";
import { LocaleProvider } from "@/components/layout/localeProvider";
import { NotFoundView } from "@/components/shared/notFoundView";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_KEY,
  isLocaleSegment,
  localeDirection,
} from "@/lib/localePath";
import { fetchLocalePayload } from "@/lib/localeServer";

export default async function RootNotFound() {
  const cookieLocale = (await cookies())
    .get(LOCALE_COOKIE_KEY)
    ?.value?.toLowerCase();
  const locale =
    cookieLocale && isLocaleSegment(cookieLocale)
      ? cookieLocale
      : DEFAULT_LOCALE;
  const payload = await fetchLocalePayload(locale);

  return (
    <LocaleProvider
      seed={{
        locale: payload?.code ?? locale,
        direction: payload?.direction ?? localeDirection(locale),
        translations: payload?.translations ?? {},
      }}
    >
      <NotFoundView />
    </LocaleProvider>
  );
}
