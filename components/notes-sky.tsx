"use client";

import { parseAsString, useQueryState } from "nuqs";
import { useState } from "react";

import { NotesRiver } from "@/components/notes-river";
import { NotesTelescope } from "@/components/notes-telescope";
import type { NoteSummary } from "@/lib/notes/load";
import { dayOf, galaxyOf, SPAN } from "@/lib/notes/sky";

type Props = {
  // Oldest first, and at least one.
  notes: NoteSummary[];
};

// The notes as stars: a telescope on screens 640 px wide and up, the galaxy upright down a phone. Both show the note
// the address names (?note=docker), else the newest, so the way back from a note's page returns to it; on a phone a
// second tap folds it away.
export function NotesSky({ notes }: Props) {
  const [slug, setSlug] = useQueryState(
    "note",
    parseAsString.withOptions({ history: "replace", scroll: false })
  );
  const [newest] = notes.slice(-1);
  const shown = notes.find((note) => note.slug === slug) ?? newest;
  const galaxy = galaxyOf(notes[0].date, newest.date);
  const clamp = (from: number) =>
    Math.max(0, Math.min(galaxy.length - SPAN, Math.round(from)));
  // A note near or past the eyepiece's edge turns it, so the note sits in the middle.
  const aimAt = (note: NoteSummary, from: number) => {
    const day = dayOf(galaxy, note.date);
    return day < from + 3 || day > from + SPAN - 3
      ? clamp(day - SPAN / 2)
      : from;
  };
  // The telescope opens with the newest star near its right edge, taking in the weeks before it too.
  const [from, setFrom] = useState(() =>
    aimAt(shown, clamp(dayOf(galaxy, newest.date) - SPAN + 4))
  );
  const [folded, setFolded] = useState(false);

  const show = (note: NoteSummary) => {
    setSlug(note.slug);
    setFrom(aimAt(note, from));
    setFolded(false);
  };

  return (
    <>
      <NotesTelescope
        from={from}
        galaxy={galaxy}
        notes={notes}
        onShow={show}
        onTurn={(to) => setFrom(clamp(to))}
        shown={shown}
      />
      <NotesRiver
        galaxy={galaxy}
        notes={notes}
        onToggle={(note) =>
          note === shown && !folded ? setFolded(true) : show(note)
        }
        open={folded ? undefined : shown}
      />
    </>
  );
}
