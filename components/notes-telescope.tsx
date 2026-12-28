"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { Fragment } from "react";

import { NoteReadLink } from "@/components/note-read-link";
import { NoteStar } from "@/components/note-star";
import { frauncesUpright, notoSerifSC } from "@/lib/fonts";
import { dotted, NOTE_LANG, sessionNumber } from "@/lib/notes/format";
import type { NoteSummary } from "@/lib/notes/load";
import {
  dateOfDay,
  dayOf,
  dottedDay,
  type Galaxy,
  SPAN,
  TURN,
} from "@/lib/notes/sky";
import { cn } from "@/lib/utils";

type Props = {
  notes: NoteSummary[];
  galaxy: Galaxy;
  // The galaxy's day at the eyepiece's left edge.
  from: number;
  shown: NoteSummary;
  onShow: (note: NoteSummary) => void;
  onTurn: (from: number) => void;
};

// The eyepiece is worked out in units 400 across and 300 down, its 4:3, so the lines between stars keep their angles at
// any width; the margin keeps the stars on its first and last day inside it.
const U = 400;
const V = 300;
const MARGIN = 24;
// Stars take turns above and below the middle, at three heights, so their names never sit on each other.
const yOf = (n: number) => 150 + (n % 2 ? -1 : 1) * (46 + 20 * (n % 3));
const percent = (value: number, of: number) => `${(value / of) * 100}%`;

// Buttons with nowhere to go are aria-disabled, not disabled: a button that turns disabled drops the keyboard's focus
// to the page. React writes aria-disabled="false" as well as "true", which the hover style keys on.
const PILL =
  "inline-flex min-h-11 items-center gap-2 rounded-full border border-[rgba(178,249,235,.35)] px-4 text-sm text-[#E4FFFA] hover:aria-[disabled=false]:bg-[rgba(141,238,233,.12)] aria-disabled:opacity-35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8DEEE9]";
const ROUND =
  "inline-flex size-12 items-center justify-center rounded-full border border-[rgba(178,249,235,.35)] text-[#E4FFFA] hover:aria-[disabled=false]:bg-[rgba(141,238,233,.12)] aria-disabled:opacity-35 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8DEEE9]";

// The whole galaxy in a strip, the bright frame on it the eight weeks the telescope points at; below, those weeks up
// close, every star named; beside them, the note shown.
export function NotesTelescope({
  notes,
  galaxy,
  from,
  shown,
  onShow,
  onTurn,
}: Props) {
  const t = useTranslations("notes");
  const format = useFormatter();
  const locale = useLocale();
  const to = from + SPAN;
  const days = notes.map((note) => dayOf(galaxy, note.date));
  // n counts from 1, so the note before shown is at n - 2. Not .at(), which would wrap from the first to the newest.
  const earlier: NoteSummary | undefined = notes[shown.n - 2];
  const later: NoteSummary | undefined = notes[shown.n];
  const x = (day: number) => MARGIN + ((day - from) / SPAN) * (U - 2 * MARGIN);
  const month = (day: number, style: "short" | "long", year: boolean) =>
    format.dateTime(dateOfDay(galaxy, day), {
      month: style,
      year: year ? "numeric" : undefined,
      timeZone: "UTC",
    });

  return (
    <div className="hidden flex-col gap-6 sm:flex">
      <section
        aria-label={t("overview")}
        className="relative h-[116px] overflow-hidden rounded-[18px] border border-[rgba(178,249,235,.14)] bg-[#020812]"
      >
        <span
          aria-hidden
          className="absolute inset-x-0 top-7 h-11 bg-[linear-gradient(180deg,transparent,rgba(141,238,233,.08)_30%,rgba(214,255,250,.16)_50%,rgba(141,238,233,.08)_70%,transparent)] blur-[4px]"
        />
        {notes.map((note, i) => {
          const size = note === shown ? 8 : 4;
          return (
            <span
              aria-hidden
              className="absolute rounded-full bg-[#E4FFFA]"
              key={note.slug}
              style={{
                // A note in the galaxy's first days would sit on the strip's edge, where overflow-hidden cuts its dot.
                left: `max(8px, ${percent(days[i], galaxy.length)})`,
                top: 50 + (note.n % 2 ? -7 : 7),
                width: size,
                height: size,
                margin: `${-size / 2}px 0 0 ${-size / 2}px`,
                boxShadow: `0 0 ${note === shown ? 10 : 3}px #8DEEE9`,
              }}
            />
          );
        })}
        <span
          aria-hidden
          className="pointer-events-none absolute top-2 bottom-[34px] rounded-[10px] border-[1.5px] border-[#8DEEE9] bg-[rgba(141,238,233,.07)] shadow-[0_0_18px_rgba(141,238,233,.3)]"
          style={{
            left: percent(from, galaxy.length),
            width: percent(SPAN, galaxy.length),
          }}
        />
        {galaxy.months.map((day, i) => {
          const next = galaxy.months[i + 1] ?? galaxy.length;
          const january = dateOfDay(galaxy, day).getUTCMonth() === 0;
          return (
            <button
              aria-label={t("pointAt", { month: month(day, "long", true) })}
              className="absolute inset-y-0 flex items-end overflow-hidden border-l border-dashed border-[rgba(178,249,235,.14)] pb-[9px] pl-2 font-mono text-[13px] whitespace-nowrap text-[#9CC9C2] hover:bg-[rgba(141,238,233,.06)] hover:text-[#E4FFFA] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8DEEE9]"
              key={day}
              onClick={() => onTurn(day - 4)}
              style={{
                left: percent(day, galaxy.length),
                width: percent(next - day, galaxy.length),
              }}
              type="button"
            >
              {month(day, "short", i === 0 || january)}
            </button>
          );
        })}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="text-[15px] text-[#B2F9EB]">
          {t.rich("range", {
            from: dottedDay(galaxy, from),
            to: dottedDay(galaxy, to),
            count: days.filter((day) => day >= from && day <= to).length,
            dates: (chunks) => (
              <span className="font-mono text-[#E4FFFA]">{chunks}</span>
            ),
          })}
        </p>
        <div className="flex gap-2">
          {/* At either end the turn is clamped to where the telescope already is. */}
          <button
            aria-disabled={from === 0}
            className={PILL}
            onClick={() => onTurn(from - TURN)}
            type="button"
          >
            <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
            {t("earlier")}
          </button>
          <button
            aria-disabled={from === galaxy.length - SPAN}
            className={PILL}
            onClick={() => onTurn(from + TURN)}
            type="button"
          >
            {t("later")}
            <ArrowRight aria-hidden className="size-4" strokeWidth={1.8} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,.9fr)] gap-10 max-[880px]:grid-cols-1">
        <section
          aria-label={t("eyepiece")}
          className="relative aspect-[4/3] overflow-hidden rounded-[28px] border border-[rgba(178,249,235,.18)] bg-[radial-gradient(ellipse_at_50%_50%,#0B2332_0%,#05121D_55%,#01050B_100%)]"
        >
          <span
            aria-hidden
            className="absolute inset-y-0 left-1/2 border-l border-dashed border-[rgba(178,249,235,.1)]"
          />
          <span
            aria-hidden
            className="absolute inset-x-0 top-1/2 -mt-[45px] h-[90px] bg-[linear-gradient(180deg,transparent,rgba(141,238,233,.07)_35%,rgba(214,255,250,.13)_50%,rgba(141,238,233,.07)_65%,transparent)] blur-[5px]"
          />
          {Array.from({ length: SPAN + 1 }, (_, k) => {
            const week = k % 7 === 0;
            const left = percent(x(from + k), U);
            return (
              <Fragment key={k}>
                <span
                  aria-hidden
                  className={cn(
                    "absolute bottom-0 border-l",
                    week
                      ? "h-3 border-[rgba(178,249,235,.5)]"
                      : "h-[5px] border-[rgba(178,249,235,.22)]"
                  )}
                  style={{ left }}
                />
                {week && (
                  <span
                    aria-hidden
                    className="absolute bottom-[18px] -translate-x-1/2 font-mono text-[11px] text-[#9CC9C2]"
                    style={{ left }}
                  >
                    {dottedDay(galaxy, from + k).slice(5)}
                  </span>
                )}
              </Fragment>
            );
          })}
          {notes.slice(1).map((later, i) => {
            const [a, b] = [days[i], days[i + 1]];
            if (b < from - 40 || a > to + 40) {
              return null;
            }
            const p = { x: x(a), y: yOf(notes[i].n) };
            const q = { x: x(b), y: yOf(later.n) };
            return (
              <span
                aria-hidden
                className="absolute origin-top-left border-t border-[rgba(178,249,235,.3)]"
                key={later.slug}
                // Rounded: the server's Math.atan2 gave 0.4834470015671989 where the browser's gave
                // 0.48344700156719894, and React reports such a style as the page not matching what the server sent.
                style={{
                  left: percent(p.x, U),
                  top: percent(p.y, V),
                  width: percent(
                    Number(Math.hypot(q.x - p.x, q.y - p.y).toFixed(3)),
                    U
                  ),
                  rotate: `${Math.atan2(q.y - p.y, q.x - p.x).toFixed(4)}rad`,
                }}
              />
            );
          })}
          {notes.map((note, i) => {
            const day = days[i];
            if (day < from - 3 || day > to + 3) {
              return null;
            }
            const on = note === shown;
            const left = percent(x(day), U);
            const top = percent(yOf(note.n), V);
            return (
              <Fragment key={note.slug}>
                <button
                  aria-current={on || undefined}
                  aria-label={t("star", {
                    date: dotted(note.date),
                    n: sessionNumber(note.n, locale),
                    title: note.title,
                  })}
                  className="group absolute -mt-[22px] -ml-[22px] size-11 rounded-full focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#8DEEE9]"
                  onClick={() => onShow(note)}
                  style={{ left, top }}
                  type="button"
                >
                  <NoteStar
                    dot={on ? 13 : 8}
                    glow={on ? 40 : 16}
                    halo={on ? 16 : 7}
                    spike={on ? 64 : 30}
                  />
                </button>
                {day >= from && day <= to && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute flex flex-col items-center gap-0.5 whitespace-nowrap"
                    style={{
                      left,
                      top,
                      translate:
                        yOf(note.n) < V / 2
                          ? "-50% calc(-100% - 20px)"
                          : "-50% 20px",
                    }}
                  >
                    <span
                      className={cn(
                        "text-[15px] font-medium",
                        on ? "text-[#E4FFFA]" : "text-[#B2F9EB]"
                      )}
                      lang={NOTE_LANG}
                    >
                      {note.short}
                    </span>
                    <span className="font-mono text-[11px] text-[#9CC9C2]">
                      {dotted(note.date).slice(5)}
                    </span>
                  </span>
                )}
              </Fragment>
            );
          })}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_50%,transparent_58%,rgba(1,5,11,.75)_100%)]"
          />
          <span
            aria-hidden
            className="absolute top-[18px] left-[22px] text-[13px] text-[#9CC9C2]"
          >
            {t("eyepieceCorner")}
          </span>
        </section>

        <aside className="flex flex-col gap-7 rounded-3xl border border-[rgba(178,249,235,.2)] bg-[rgba(4,11,22,.85)] px-8 pt-9 pb-8">
          {/* Says which note is shown when it changes, as its star does; the whole panel would be read out again. */}
          <p className="sr-only" role="status">
            {t("star", {
              date: dotted(shown.date),
              n: sessionNumber(shown.n, locale),
              title: shown.title,
            })}
          </p>
          <div className="flex flex-col gap-2.5">
            <p
              className={cn(
                frauncesUpright.className,
                "text-[44px] leading-none text-[#8DEEE9]"
              )}
            >
              {dotted(shown.date)}
            </p>
            <p className="text-[15px] text-[#9CC9C2]">
              {t("session", { n: sessionNumber(shown.n, locale) })} ·{" "}
              <span lang={NOTE_LANG}>{shown.topic}</span>
            </p>
          </div>
          <div className="flex flex-col gap-3.5">
            <h2
              className={cn(
                notoSerifSC.className,
                "text-[34px] leading-[1.3] font-bold"
              )}
              lang={NOTE_LANG}
            >
              {shown.title}
            </h2>
            <p className="text-[19px] leading-[1.7]" lang={NOTE_LANG}>
              {shown.answer}
            </p>
            <p className="text-base leading-[1.7] text-[#9CC9C2]">
              {t.rich("ask", {
                ask: shown.ask,
                note: (chunks) => <span lang={NOTE_LANG}>{chunks}</span>,
              })}
            </p>
          </div>
          <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
            <NoteReadLink slug={shown.slug} />
            <div className="flex gap-2">
              <button
                aria-disabled={!earlier}
                aria-label={t("earlierNote")}
                className={ROUND}
                onClick={() => {
                  if (earlier) {
                    onShow(earlier);
                  }
                }}
                type="button"
              >
                <ArrowLeft aria-hidden className="size-4" strokeWidth={1.8} />
              </button>
              <button
                aria-disabled={!later}
                aria-label={t("laterNote")}
                className={ROUND}
                onClick={() => {
                  if (later) {
                    onShow(later);
                  }
                }}
                type="button"
              >
                <ArrowRight aria-hidden className="size-4" strokeWidth={1.8} />
              </button>
            </div>
          </div>
        </aside>
      </div>
      <p className="text-[13px] text-[#9CC9C2]">{t("telescopeHint")}</p>
    </div>
  );
}
