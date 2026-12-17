import { expect, test } from "bun:test";

import { getNote, getNotes } from "@/lib/notes/load";

// /notes/<slug> hands its slug to getNote: only a note's own file name may answer it, never a path to another file.
test.each([
  "..",
  "../README",
  "../../package",
  "../../.env",
  "/etc/hosts",
  "%2e%2e%2fREADME",
  "",
  ".md",
])("getNote(%p) finds nothing", async (slug) => {
  expect(await getNote(slug)).toBeUndefined();
});

// On a disk that ignores case, as a Mac's does, a path built from DOCKER would open docker.md.
test("getNote finds each note by its file name, and no other way", async () => {
  for (const note of await getNotes()) {
    expect(await getNote(note.slug)).toEqual(note);
    expect(await getNote(`${note.slug}.md`)).toBeUndefined();
    if (note.slug !== note.slug.toUpperCase()) {
      expect(await getNote(note.slug.toUpperCase())).toBeUndefined();
    }
  }
});
