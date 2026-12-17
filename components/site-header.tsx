import { getLocale, getTranslations } from "next-intl/server";

import { fraunces } from "@/lib/fonts";
import { getPathname } from "@/lib/i18n/navigation";
import { cn } from "@/lib/utils";

type Props = {
  // The page's path without the locale: the language link leads to the same page in the other language.
  path: string;
};

const LINK =
  "pointer-events-auto inline-flex min-h-11 items-center px-3 text-[15px] font-medium decoration-[1.5px] underline-offset-[6px] hover:underline focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current max-[700px]:text-sm";

// The name and the site's links. They're plain <a>, full page loads: Link would show the light loading screen
// (app/[locale]/loading.tsx), which it prefetches for these dynamic pages, until the server has rendered the next one.
// On the homepage the header lies over the glass, which takes the pointer everywhere but on the links, and the name is
// the page's heading.
export async function SiteHeader({ path }: Props) {
  const locale = await getLocale();
  const t = await getTranslations("nav");
  const other = locale === "zh" ? "en" : "zh";
  const home = path === "/";
  const inNotes = path === "/notes" || path.startsWith("/notes/");

  return (
    <header
      className={cn(
        "z-10 flex items-center justify-between gap-3",
        home
          ? "pointer-events-none absolute inset-x-0 top-0 px-[max(4vw,16px)] py-3"
          : "relative mx-auto max-w-[1240px] px-[clamp(20px,4vw,48px)] py-5"
      )}
    >
      {home ? (
        <h1
          className={cn(
            fraunces.className,
            "text-[22px] leading-none font-semibold italic"
          )}
        >
          {t("name")}
        </h1>
      ) : (
        <a
          className={cn(
            fraunces.className,
            LINK,
            "-ml-3 text-[26px] font-normal italic max-[700px]:text-[24px]"
          )}
          href={getPathname({ href: "/", locale })}
        >
          {t("name")}
        </a>
      )}
      <nav aria-label={t("label")} className="-mr-3 flex">
        <a
          aria-current={
            path === "/notes" ? "page" : inNotes ? "true" : undefined
          }
          className={cn(LINK, inNotes && "underline decoration-[#8DEEE9]")}
          href={getPathname({ href: "/notes", locale })}
        >
          {t("notes")}
        </a>
        <a
          className={LINK}
          href={getPathname({ href: path, locale: other })}
          hrefLang={other}
          lang={other === "zh" ? "zh-CN" : "en"}
        >
          {t("otherLanguage")}
        </a>
      </nav>
    </header>
  );
}
