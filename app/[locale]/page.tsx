import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { AuroraWindow } from "@/components/aurora-window";
import { fraunces, instrumentSans } from "@/lib/fonts";
import { getPathname } from "@/lib/i18n/navigation";
import { routing } from "@/lib/i18n/routing";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ locale: string }>;
};

// A phone's browser bars take the colour of the night at the top of the page.
export const viewport: Viewport = { themeColor: "#030818" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const home = (l: typeof locale) => getPathname({ href: "/", locale: l });
  return {
    alternates: {
      canonical: home(locale),
      languages: {
        ...Object.fromEntries(routing.locales.map((l) => [l, home(l)])),
        "x-default": home(routing.defaultLocale),
      },
    },
  };
}

export default async function HomePage() {
  const locale = await getLocale();
  const t = await getTranslations("home");
  const other = locale === "zh" ? "en" : "zh";

  return (
    <div
      className={cn(
        instrumentSans.className,
        "relative h-dvh overflow-hidden bg-[#0A2430] text-[#D0FDF5]"
      )}
    >
      <AuroraWindow />
      {/* The header lets the pointer through to the glass, except on its link. */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-center justify-between gap-3 px-[max(4vw,16px)] py-5">
        <h1
          className={cn(
            fraunces.className,
            "text-[22px] leading-none font-semibold italic"
          )}
        >
          {t("name")}
        </h1>
        {/* A full page load, not Link: Link would show the light loading screen (loading.tsx), which it prefetches for
        this dynamic page, until the server has rendered the other language. The ::after reaches past the text, so a
        finger can hit the link. */}
        <a
          className="pointer-events-auto relative border-b-[1.5px] border-transparent py-1.5 text-[15px] font-medium after:absolute after:-inset-3 hover:border-current focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-current max-[700px]:text-sm"
          href={getPathname({ href: "/", locale: other })}
          hrefLang={other}
          lang={other === "zh" ? "zh-CN" : "en"}
        >
          {t("otherLanguage")}
        </a>
      </header>
      <p className="pointer-events-none absolute inset-x-0 bottom-[18px] z-10 text-center text-[13px] text-[#91F9DF]">
        <span className="pointer-coarse:hidden">{t("hint")}</span>
        <span className="hidden pointer-coarse:inline">{t("hintTouch")}</span>
      </p>
    </div>
  );
}
