import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { parse } from "yaml";

// One Markdown file a note, named for its address: content/notes/docker.md is /notes/docker. They're read at request
// time, which the build doesn't trace, so the Dockerfile copies the folder into the image.
const DIR = path.join(
  /* turbopackIgnore: true */ process.cwd(),
  "content",
  "notes"
);

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const HEADER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

const REQUIRED = ["date", "topic", "title", "ask", "answer"] as const;
const OPTIONAL = ["short", "usedToThink", "nextQuestion"] as const;
const FIELDS: readonly string[] = [...REQUIRED, ...OPTIONAL];

type Header = Record<(typeof REQUIRED)[number], string> &
  Partial<Record<(typeof OPTIONAL)[number], string>>;

export type Note = Omit<Header, "short"> & {
  slug: string;
  // Its place in time: 1 is the first note.
  n: number;
  // The label beside its star, where the title would be too long: the title unless the note gives one.
  short: string;
  // The Markdown after the header.
  body: string;
};

// What the galaxy of notes needs of each, without the bodies.
export type NoteSummary = Pick<
  Note,
  "slug" | "n" | "date" | "topic" | "title" | "short" | "ask" | "answer"
>;

const readHeader = (where: string, yaml: string): Header => {
  let value: unknown;
  try {
    value = parse(yaml);
  } catch (error) {
    throw new Error(
      `${where}: its header isn't valid YAML: ${(error as Error).message}`
    );
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error(`${where}: its header should be lines of "name: value"`);
  }
  const fields = value as Record<string, unknown>;
  const unknown = Object.keys(fields).find((key) => !FIELDS.includes(key));
  if (unknown) {
    throw new Error(
      `${where}: "${unknown}" isn't a note field (${FIELDS.join(", ")})`
    );
  }
  for (const key of FIELDS) {
    const field = fields[key];
    if (field === undefined || field === null) {
      if ((REQUIRED as readonly string[]).includes(key)) {
        throw new Error(`${where}: "${key}" is missing`);
      }
    } else if (typeof field !== "string" || !field.trim()) {
      throw new Error(`${where}: "${key}" should be text: put it in quotes`);
    }
  }
  return fields as Header;
};

const readNote = (file: string, text: string): Omit<Note, "n"> => {
  const where = `content/notes/${file}`;
  const slug = file.slice(0, -".md".length);
  if (!SLUG.test(slug)) {
    throw new Error(
      `${where}: name it in lowercase letters, digits and dashes: the name is the note's address`
    );
  }
  const match = HEADER.exec(text);
  if (!match) {
    throw new Error(`${where}: start it with a header between two --- lines`);
  }
  const { short, ...header } = readHeader(where, match[1]);
  const date = header.date.trim();
  // An impossible date (2026-02-30) comes back from Date as another day.
  const real =
    DATE.test(date) &&
    new Date(`${date}T00:00:00Z`).toISOString().startsWith(date);
  if (!real) {
    throw new Error(`${where}: "date" should be a day like 2026-12-16`);
  }
  return {
    ...header,
    date,
    slug,
    short: short ?? header.title,
    body: text.slice(match[0].length),
  };
};

// Every note, oldest first, numbered in that order. Cached for the request: a page and its metadata both read them.
export const getNotes = cache(async (): Promise<Note[]> => {
  const files = (await readdir(DIR)).filter((file) => file.endsWith(".md"));
  const notes = await Promise.all(
    files.map(async (file) =>
      readNote(file, await readFile(path.join(DIR, file), "utf8"))
    )
  );
  return notes
    .sort(
      (a, b) => a.date.localeCompare(b.date) || a.slug.localeCompare(b.slug)
    )
    .map((note, i) => ({ ...note, n: i + 1 }));
});

// The note whose file the slug names. It comes from the address, so it's looked up among the notes read, never joined
// into a path: no address can reach a file outside the folder.
export const getNote = async (slug: string): Promise<Note | undefined> =>
  (await getNotes()).find((note) => note.slug === slug);
