"use client";

import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Fragment, useEffect } from "react";

import { NoteReadLink } from "@/components/note-read-link";
import { NoteStar } from "@/components/note-star";
import { dotted, NOTE_LANG, sessionNumber } from "@/lib/notes/format";
import type { NoteSummary } from "@/lib/notes/load";
import { dateOfNote, dayOf, type Galaxy } from "@/lib/notes/sky";
import { cn } from "@/lib/utils";

type Props = {
  notes: NoteSummary[];
  galaxy: Galaxy;
  // The note opened in place, if any.
  open?: NoteSummary;
  onToggle: (note: NoteSummary) => void;
};

// Three weeks or more without a note is a break: the galaxy goes dark for a stretch, saying how long.
const BREAK = 21;
// Otherwise the space above a star grows with the days since the one above it: 1.4 px a day, at most 40.
const space = (days: number) => Math.round(Math.min(40, days * 1.4));

// The galaxy upright, for a phone: the newest star on top, and scrolling down goes back in time.
export function NotesRiver({ notes, galaxy, open, onToggle }: Props) {
  const t = useTranslations("notes");
  const format = useFormatter();
  const locale = useLocale();
  const newestFirst = [...notes].reverse();

  // The way back from a note ends in #note-<slug>, but Next spends its scroll to a hash on the first thing it mounts,
  // here the loading screen, before the list is there: measured, the page came back at the top.
  // Not decoded: a slug needs no decoding, and a mistyped link such as #% would make decodeURIComponent throw.
  useEffect(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView();
  }, []);

  return (
    <div className="flex flex-col gap-6 sm:hidden">
      <section aria-label={t("river")} className="relative">
        <div
          aria-hidden
          className="absolute inset-y-0 left-[22px] w-11 bg-[linear-gradient(90deg,transparent,rgba(141,238,233,.1)_25%,rgba(214,255,250,.2)_50%,rgba(141,238,233,.1)_75%,transparent)] blur-[5px]"
        />
        <div
          aria-hidden
          className="absolute top-7 bottom-7 left-11 border-l border-[rgba(178,249,235,.25)]"
        />
        <div
          aria-hidden
          className="absolute top-0 left-11 h-7 border-l border-dashed border-[rgba(178,249,235,.45)]"
        />
        <p className="relative mb-1.5 ml-[76px] text-[13px] text-[#8FB5AF]">
          {t("nextStar")}
        </p>
        {newestFirst.map((note, i) => {
          const newer = newestFirst[i - 1];
          const days = newer
            ? dayOf(galaxy, newer.date) - dayOf(galaxy, note.date)
            : 0;
          const isOpen = note === open;
          return (
            <Fragment key={note.slug}>
              <div
                className="relative"
                style={{ paddingTop: days >= BREAK ? 0 : space(days) }}
              >
                {days >= BREAK && (
                  <div className="relative flex h-[72px] items-center pl-[76px] text-[13px] text-[#9CC9C2]">
                    <span
                      aria-hidden
                      className="absolute inset-y-1.5 left-5 w-12 bg-[linear-gradient(180deg,transparent,#01050B_30%,#01050B_70%,transparent)]"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-y-2.5 left-11 border-l border-dashed border-[rgba(178,249,235,.4)]"
                    />
                    {t("pause", { days })}
                  </div>
                )}
                {newer?.date.slice(0, 7) !== note.date.slice(0, 7) && (
                  <p className="relative mt-3.5 mb-1 ml-[76px] flex items-baseline gap-2 font-mono text-[13px] text-[#9CC9C2]">
                    {format.dateTime(dateOfNote(note.date), {
                      month: "short",
                      timeZone: "UTC",
                    })}
                    {newer?.date.slice(0, 4) !== note.date.slice(0, 4) && (
                      <span className="font-medium text-[#E4FFFA]">
                        {note.date.slice(0, 4)}
                      </span>
                    )}
                  </p>
                )}
                <button
                  aria-expanded={isOpen}
                  className={cn(
                    "group relative flex min-h-14 w-full scroll-mt-24 items-center rounded-[14px] py-1.5 pr-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8DEEE9]",
                    isOpen
                      ? "bg-[rgba(141,238,233,.1)]"
                      : "hover:bg-[rgba(141,238,233,.06)]"
                  )}
                  id={`note-${note.slug}`}
                  onClick={() => onToggle(note)}
                  type="button"
                >
                  <span
                    aria-hidden
                    className="relative h-11 w-[88px] flex-none"
                  >
                    <NoteStar
                      dot={isOpen ? 12 : 7}
                      glow={isOpen ? 30 : 10}
                      halo={isOpen ? 14 : 5}
                      spike={isOpen ? 40 : 18}
                    />
                  </span>
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="font-mono text-xs text-[#9CC9C2]">
                      {dotted(note.date)} ·{" "}
                      {t("session", { n: sessionNumber(note.n, locale) })}
                    </span>
                    <span
                      className={cn(
                        "text-[17px] leading-[1.35]",
                        isOpen
                          ? "font-bold text-white"
                          : "font-medium text-[#E4FFFA]"
                      )}
                      lang={NOTE_LANG}
                    >
                      {note.title}
                    </span>
                  </span>
                </button>
              </div>
              {isOpen && (
                <div className="relative mt-1.5 mb-3.5 flex flex-col gap-3 rounded-[20px] border border-[rgba(178,249,235,.24)] bg-[#061521] p-5">
                  <p className="text-[13px] text-[#9CC9C2]">
                    <span lang={NOTE_LANG}>{note.topic}</span> ·{" "}
                    {t("session", { n: sessionNumber(note.n, locale) })}
                  </p>
                  <p className="text-[17px] leading-[1.6]" lang={NOTE_LANG}>
                    {note.answer}
                  </p>
                  <p className="text-[15px] leading-[1.6] text-[#9CC9C2]">
                    {t.rich("ask", {
                      ask: note.ask,
                      note: (chunks) => <span lang={NOTE_LANG}>{chunks}</span>,
                    })}
                  </p>
                  <NoteReadLink className="mt-1" slug={note.slug} />
                </div>
              )}
            </Fragment>
          );
        })}
        <p className="relative mt-[18px] ml-[76px] text-[13px] text-[#8FB5AF]">
          {t("start")}
        </p>
      </section>
      <p className="text-[13px] leading-[1.6] text-[#9CC9C2]">
        {t("riverHint")}
      </p>
    </div>
  );
}
