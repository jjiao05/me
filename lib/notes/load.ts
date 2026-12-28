import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { Locale } from "next-intl";
import { cache } from "react";
import { isNode, parseDocument, visit } from "yaml";

import { routing } from "@/lib/i18n/routing";

// A note is a Markdown file in each language, named for its address: content/notes/en/<slug>.md is /notes/<slug>, and
// content/notes/zh/<slug>.md is /zh/notes/<slug>. They're read at request time, which the build doesn't trace, so the
// Dockerfile copies the folder into the image. Found on each read rather than once, so the test can point it at a
// folder of its own.
const notesDir = () =>
  path.join(/* turbopackIgnore: true */ process.cwd(), "content", "notes");

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Some editors start a file with a byte order mark, invisible in them.
const HEADER = /^﻿?---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;

// Plain string order, not localeCompare, whose order depends on the runtime's ICU data: two notes on one day keep
// their numbers wherever the site runs.
const order = (a: string, b: string) => Number(a > b) - Number(a < b);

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
  const doc = parseDocument(yaml);
  const [error] = doc.errors;
  if (error) {
    throw new Error(`${where}: its header isn't valid YAML: ${error.message}`);
  }
  // YAML drops a comment without a word, and " #" starts one: "title: 学习 #1" would be 学习.
  let comment = Boolean(doc.comment || doc.commentBefore);
  visit(doc, (_, node) => {
    comment ||= isNode(node) && Boolean(node.comment || node.commentBefore);
  });
  if (comment) {
    throw new Error(
      `${where}: a # at the start of a line or after a space starts a comment, which YAML drops: take it out, or put the value it's in inside quotes`
    );
  }
  const value: unknown = doc.toJS();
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

const readNote = (
  locale: Locale,
  file: string,
  text: string
): Omit<Note, "n"> => {
  const where = `content/notes/${locale}/${file}`;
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
  // An impossible date comes back from Date as another day (2026-02-30) or as none (2026-13-01).
  const day = new Date(`${date}T00:00:00Z`);
  const real =
    DATE.test(date) &&
    !Number.isNaN(day.getTime()) &&
    day.toISOString().startsWith(date);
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

// A language with no notes yet has no folder: git keeps no empty ones.
const readLanguage = async (locale: Locale) => {
  const dir = path.join(notesDir(), locale);
  let files: string[];
  try {
    files = await readdir(dir);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      // A missing content/notes is a broken build, not a site without notes: stat throws, so the pages fail, not show none.
      await stat(notesDir());
      return [];
    }
    throw error;
  }
  return Promise.all(
    files
      .filter((file) => file.endsWith(".md"))
      .map(async (file) =>
        readNote(locale, file, await readFile(path.join(dir, file), "utf8"))
      )
  );
};

// Every language's notes, oldest first, numbered in that order. Each note is in every language on one date, so a
// session has the same number and address in each. Cached for the request: a page and its metadata both read them.
const readAll = cache(async (): Promise<Map<Locale, Note[]>> => {
  const languages = await Promise.all(
    routing.locales.map(
      async (locale) => [locale, await readLanguage(locale)] as const
    )
  );
  // Each note's date, and the file that first gave it.
  const dates = new Map<string, { date: string; where: string }>();
  for (const [locale, notes] of languages) {
    for (const { slug, date } of notes) {
      const where = `content/notes/${locale}/${slug}.md`;
      const first = dates.get(slug);
      if (!first) {
        dates.set(slug, { date, where });
      } else if (first.date !== date) {
        throw new Error(
          `${where}: "date" is ${date}, but ${first.where} says ${first.date}: a note has one date in every language`
        );
      }
    }
  }
  for (const [locale, notes] of languages) {
    const slugs = new Set(notes.map((note) => note.slug));
    const lacking = [...dates.keys()].find((slug) => !slugs.has(slug));
    if (lacking) {
      throw new Error(
        `content/notes/${locale}/${lacking}.md is missing: write every note in each language (${routing.locales.join(", ")}), under the same name`
      );
    }
  }
  return new Map(
    languages.map(([locale, notes]) => [
      locale,
      notes
        .sort((a, b) => order(a.date, b.date) || order(a.slug, b.slug))
        .map((note, i) => ({ ...note, n: i + 1 })),
    ])
  );
});

export const getNotes = async (locale: Locale): Promise<Note[]> =>
  (await readAll()).get(locale) ?? [];

// The note whose file the slug names. It comes from the address, so it's looked up among the notes read, never joined
// into a path: no address can reach a file outside the folder.
export const getNote = async (
  locale: Locale,
  slug: string
): Promise<Note | undefined> =>
  (await getNotes(locale)).find((note) => note.slug === slug);
