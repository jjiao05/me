import { afterAll, beforeAll, describe, expect, test } from "bun:test";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import { getNote, getNotes } from "@/lib/notes/load";

// A note with a mistake in it takes /notes, every note's page and the sitemap down with it: this names the file and
// the mistake before a deploy does.
test("every note in content/notes reads", async () => {
  expect(await getNotes()).toBeArray();
});

// /notes/<slug> hands the address's slug to getNote, so only a note's own file name may answer it. The decoys beside
// and above the notes have good headers: a getNote that built a path from the slug would find them.
describe("getNote", () => {
  const note = (title: string) =>
    `---\ndate: 2026-12-16\ntopic: t\ntitle: ${title}\nask: a\nanswer: b\n---\n`;
  const cwd = process.cwd();
  let root = "";

  beforeAll(async () => {
    root = await mkdtemp(path.join(tmpdir(), "notes-"));
    await mkdir(path.join(root, "content", "notes"), { recursive: true });
    await writeFile(
      path.join(root, "content", "notes", "kept.md"),
      note("kept")
    );
    await writeFile(path.join(root, "content", "decoy.md"), note("decoy"));
    await writeFile(path.join(root, "decoy.md"), note("decoy"));
    process.chdir(root);
  });

  afterAll(async () => {
    process.chdir(cwd);
    await rm(root, { recursive: true });
  });

  test("finds a note by its file name", async () => {
    expect((await getNote("kept"))?.title).toBe("kept");
  });

  // KEPT would open kept.md on a disk that ignores case, as a Mac's does.
  test.each([
    "../decoy",
    "../../decoy",
    "%2e%2e%2fdecoy",
    "..",
    "",
    "kept.md",
    "KEPT",
  ])("finds nothing for %p", async (slug) => {
    expect(await getNote(slug)).toBeUndefined();
  });

  test("finds nothing for an absolute path", async () => {
    expect(await getNote(path.join(root, "decoy"))).toBeUndefined();
  });
});
