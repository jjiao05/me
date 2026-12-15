import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["en", "zh"],
  defaultLocale: "en",
  localePrefix: "as-needed",
  localeDetection: false,
  // The middleware's hreflang header is built from the request's Host, which a
  // proxy can rewrite: pages set theirs from APP_URL instead.
  alternateLinks: false,
});
