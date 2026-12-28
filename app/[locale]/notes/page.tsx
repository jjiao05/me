import type { Metadata, Viewport } from "next";
import { hasLocale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { NotesSky } from "@/components/notes-sky";
import { SiteHeader } from "@/components/site-header";
import { fraunces, frauncesUpright, instrumentSans } from "@/lib/fonts";
import { alternates } from "@/lib/i18n/alternates";
import { routing } from "@/lib/i18n/routing";
import { dotted } from "@/lib/notes/format";
import { getNotes } from "@/lib/notes/load";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ locale: string }>;
};

export const viewport: Viewport = { themeColor: "#010409" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    return {};
  }
  const t = await getTranslations({ locale, namespace: "notes" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: alternates("/notes", locale),
  };
}

export default async function NotesPage() {
  const t = await getTranslations("notes");
  const notes = await getNotes(await getLocale());
  const first = notes[0];
  const newest = notes.at(-1);

  return (
    <div
      className={cn(
        instrumentSans.className,
        fraunces.variable,
        "min-h-dvh bg-[linear-gradient(180deg,#010409_0%,#040B16_60%,#07131F_100%)] text-[#E4FFFA]"
      )}
      data-night
    >
      <SiteHeader path="/notes" />
      <div className="mx-auto flex max-w-[1240px] flex-col gap-6 px-5 pt-1 pb-14 sm:px-[clamp(20px,4vw,48px)] sm:pt-2 sm:pb-16">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-2.5 sm:gap-y-4">
          <div className="flex max-w-[680px] flex-col gap-2.5 sm:gap-3">
            <h1
              className={cn(
                frauncesUpright.className,
                "text-[56px] leading-none font-medium tracking-[-.02em] sm:text-[72px]"
              )}
            >
              {t("title")}
            </h1>
            <p className="hidden text-lg leading-[1.7] text-[#B2F9EB] sm:block">
              {t("introTelescope")}
            </p>
            <p className="text-base leading-[1.7] text-[#B2F9EB] sm:hidden">
              {t("introRiver")}
            </p>
          </div>
          {first && newest && (
            <p className="font-mono text-[13px] text-[#9CC9C2] sm:text-sm">
              {t.rich("span", {
                first: dotted(first.date).slice(0, 7),
                last: dotted(newest.date).slice(0, 7),
                count: notes.length,
                b: (chunks) => <span className="text-[#E4FFFA]">{chunks}</span>,
              })}
            </p>
          )}
        </div>
        {notes.length > 0 ? (
          <NotesSky
            notes={notes.map(
              ({ slug, n, date, topic, title, short, ask, answer }) => ({
                slug,
                n,
                date,
                topic,
                title,
                short,
                ask,
                answer,
              })
            )}
          />
        ) : (
          <p className="text-[#B2F9EB]">{t("empty")}</p>
        )}
      </div>
    </div>
  );
}
