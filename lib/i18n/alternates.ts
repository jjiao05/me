import type { Metadata } from "next";

import { getPathname } from "@/lib/i18n/navigation";
import { routing } from "@/lib/i18n/routing";

type Locale = (typeof routing.locales)[number];

// A page's canonical address and its address in each language, made absolute by the layout's metadataBase (APP_URL):
// the middleware's hreflang header is off (lib/i18n/routing.ts).
export const alternates = (
  href: string,
  locale: Locale
): Metadata["alternates"] => {
  const path = (l: Locale) => getPathname({ href, locale: l });
  return {
    canonical: path(locale),
    languages: {
      ...Object.fromEntries(routing.locales.map((l) => [l, path(l)])),
      "x-default": path(routing.defaultLocale),
    },
  };
};
