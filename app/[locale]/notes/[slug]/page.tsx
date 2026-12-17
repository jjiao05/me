import { ArrowLeft } from "lucide-react";
import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";

import { NoteMarkdown } from "@/components/note-markdown";
import { SiteHeader } from "@/components/site-header";
import { fraunces, instrumentSans, notoSerifSC } from "@/lib/fonts";
import { alternates } from "@/lib/i18n/alternates";
import { Link } from "@/lib/i18n/navigation";
import { routing } from "@/lib/i18n/routing";
import { dotted, NOTE_LANG, sessionNumber } from "@/lib/notes/format";
import { getNote, getNotes } from "@/lib/notes/load";
import { cn } from "@/lib/utils";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
};

export const viewport: Viewport = { themeColor: "#04101C" };

const LABEL = "text-sm font-medium tracking-[.2em]";
const NEIGHBOUR =
  "flex min-h-[88px] flex-[1_1_260px] flex-col justify-center gap-1.5 rounded-[18px] border border-[rgba(178,249,235,.25)] bg-[rgba(6,26,42,.6)] px-[22px] py-4 hover:bg-[rgba(141,238,233,.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8DEEE9]";

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const note = await getNote(slug);
  if (!(note && hasLocale(routing.locales, locale))) {
    return {};
  }
  return {
    title: note.title,
    description: note.answer,
    alternates: alternates(`/notes/${note.slug}`, locale),
  };
}

export default async function NotePage({ params }: Props) {
  const { slug } = await params;
  const note = await getNote(slug);
  if (!note) {
    notFound();
  }
  const t = await getTranslations("notes");
  const locale = await getLocale();
  const notes = await getNotes();
  const earlier = notes[note.n - 2];
  const later = notes[note.n];

  return (
    <div
      className={cn(
        instrumentSans.className,
        fraunces.variable,
        "min-h-dvh bg-[linear-gradient(180deg,#04101C_0%,#061A2A_45%,#04101C_100%)] text-[#E4FFFA]"
      )}
      data-night
    >
      <SiteHeader path={`/notes/${note.slug}`} />
      <article className="mx-auto flex max-w-[1040px] flex-col gap-12 px-[clamp(20px,4vw,48px)] pt-2 pb-22 sm:gap-14">
        <div className="flex min-h-11 flex-wrap items-center justify-between gap-4">
          {/* Back to this note's star, shown and, on a phone, scrolled to. */}
          <Link
            className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[rgba(178,249,235,.35)] pr-[18px] pl-3.5 text-[15px] font-medium hover:bg-[rgba(141,238,233,.12)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#8DEEE9]"
            href={`/notes?note=${note.slug}#note-${note.slug}`}
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
            {t("back")}
          </Link>
          <span className="ml-auto font-mono text-[13px] text-[#9CC9C2]">
            {t("position", { n: note.n, total: notes.length })}
          </span>
        </div>

        <header className="flex flex-col gap-4">
          <p className="font-mono text-sm text-[#8DEEE9]">
            {t("session", { n: sessionNumber(note.n, locale) })} ·{" "}
            {dotted(note.date)} · <span lang={NOTE_LANG}>{note.topic}</span>
          </p>
          <h1
            className={cn(
              notoSerifSC.className,
              "text-[clamp(40px,7vw,80px)] leading-[1.15] font-bold"
            )}
            lang={NOTE_LANG}
          >
            {note.title}
          </h1>
          <p className="text-lg leading-[1.6] text-[#B2F9EB] sm:text-[22px]">
            {t.rich("ask", {
              ask: note.ask,
              note: (chunks) => <span lang={NOTE_LANG}>{chunks}</span>,
            })}
          </p>
        </header>

        <section className="flex max-w-[840px] flex-col gap-3.5">
          <h2 className={cn(LABEL, "text-[#8DEEE9]")}>{t("answer")}</h2>
          <p
            className={cn(
              notoSerifSC.className,
              "text-[clamp(24px,3.4vw,38px)] leading-[1.45] font-semibold"
            )}
            lang={NOTE_LANG}
          >
            {note.answer}
          </p>
        </section>

        <div
          className="flex max-w-[840px] flex-col gap-5 text-lg leading-[1.75]"
          lang={NOTE_LANG}
        >
          <NoteMarkdown source={note.body} />
        </div>

        {(note.usedToThink || note.nextQuestion) && (
          <div className="flex flex-wrap gap-5">
            {note.usedToThink && (
              <section className="flex flex-[1_1_300px] flex-col gap-3 rounded-[18px] border border-[rgba(255,138,128,.3)] bg-[rgba(255,138,128,.06)] px-7 py-6">
                <h2 className={cn(LABEL, "text-[#FFB4AC]")}>
                  {t("usedToThink")}
                </h2>
                <p
                  className="text-xl leading-[1.6] text-[#C9DEDA] line-through decoration-[#FF8A80] decoration-2 sm:text-[22px]"
                  lang={NOTE_LANG}
                >
                  {note.usedToThink}
                </p>
              </section>
            )}
            {note.nextQuestion && (
              <section className="flex flex-[1_1_300px] flex-col gap-3 rounded-[18px] border border-[rgba(141,238,233,.3)] bg-[rgba(141,238,233,.07)] px-7 py-6">
                <h2 className={cn(LABEL, "text-[#8DEEE9]")}>
                  {t("nextQuestion")}
                </h2>
                <p
                  className="text-xl leading-[1.6] sm:text-[22px]"
                  lang={NOTE_LANG}
                >
                  {note.nextQuestion}
                </p>
              </section>
            )}
          </div>
        )}

        {(earlier || later) && (
          <nav
            aria-label={t("neighbours")}
            className="flex flex-wrap gap-4 border-t border-[rgba(178,249,235,.2)] pt-8"
          >
            {earlier && (
              <Link
                className={cn(NEIGHBOUR, "items-start text-left")}
                href={`/notes/${earlier.slug}`}
                rel="prev"
              >
                <span className="text-[13px] text-[#9CC9C2]">
                  {t("previous", { n: sessionNumber(earlier.n, locale) })}
                </span>
                <span
                  className={cn(
                    notoSerifSC.className,
                    "text-[22px] font-semibold"
                  )}
                  lang={NOTE_LANG}
                >
                  {earlier.title}
                </span>
              </Link>
            )}
            {later && (
              <Link
                className={cn(NEIGHBOUR, "items-end text-right")}
                href={`/notes/${later.slug}`}
                rel="next"
              >
                <span className="text-[13px] text-[#9CC9C2]">
                  {t("next", { n: sessionNumber(later.n, locale) })}
                </span>
                <span
                  className={cn(
                    notoSerifSC.className,
                    "text-[22px] font-semibold"
                  )}
                  lang={NOTE_LANG}
                >
                  {later.title}
                </span>
              </Link>
            )}
          </nav>
        )}
      </article>
    </div>
  );
}
