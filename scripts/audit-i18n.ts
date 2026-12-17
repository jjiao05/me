#!/usr/bin/env bun
/**
 * i18n key audit: unused, missing, and asymmetric keys.
 *
 * Usage:
 *   bun run i18n:audit            # report only
 *   bun run i18n:audit --delete   # remove unused from both JSON files
 */

import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const EN_PATH = join(ROOT, "messages/en.json");
const ZH_PATH = join(ROOT, "messages/zh.json");
const SOURCES = ["app", "components", "lib", "actions"]
  .map((d) => join(ROOT, d))
  .filter(existsSync);
const SKIP = new Set(["node_modules", ".next", ".git"]);

type Obj = Record<string, unknown>;
type Ref = { key: string; file: string; dynamic: boolean };

function leafKeys(obj: Obj, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) => {
    const path = prefix ? `${prefix}.${k}` : k;
    return v && typeof v === "object" && !Array.isArray(v)
      ? leafKeys(v as Obj, path)
      : [path];
  });
}

function walkFiles(dirs: string[]): string[] {
  const out: string[] = [];
  const walk = (dir: string) => {
    for (const e of readdirSync(dir)) {
      if (SKIP.has(e)) continue;
      const p = join(dir, e);
      // Tests name keys the app doesn't have on purpose, and a key that only a
      // test uses is unused: count the app's own code only.
      statSync(p).isDirectory()
        ? walk(p)
        : /\.tsx?$/.test(e) && !/\.test\.tsx?$/.test(e) && out.push(p);
    }
  };
  dirs.forEach(walk);
  return out;
}

function splitTopLevel(body: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let cur = "";
  for (const ch of body) {
    if (ch === "(") depth++;
    else if (ch === ")") depth--;
    if (ch === "," && depth === 0) {
      parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

function extractRefs(content: string, filePath: string): Ref[] {
  const refs: Ref[] = [];
  const file = filePath.replace(`${ROOT}/`, "");
  const translators = new Map<string, string>();

  const bind = (varName: string, ns: string) => translators.set(varName, ns);
  const ref = (key: string, dynamic = false) =>
    refs.push({ key, file, dynamic });

  const TRANS_RE =
    /(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\s*\(\s*["']([^"']+)["']\s*\)/g;
  const OBJ_TRANS_RE =
    /(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:getTranslations|createTranslator)\s*\(\s*\{[^}]*namespace:\s*["']([^"']+)["'][^}]*\}\s*\)/g;
  const PROMISE_ALL_RE =
    /(?:const|let)\s+\[([^\]]+)\]\s*=\s*await\s+Promise\.all\s*\(\s*\[([\s\S]*?)\]\s*\)/g;

  for (const m of content.matchAll(TRANS_RE)) bind(m[1], m[2]);
  for (const m of content.matchAll(OBJ_TRANS_RE)) bind(m[1], m[2]);

  for (const m of content.matchAll(PROMISE_ALL_RE)) {
    const vars = m[1].split(",").map((v) => v.trim());
    const elements = splitTopLevel(m[2]);
    for (let i = 0; i < Math.min(vars.length, elements.length); i++) {
      const ns = elements[i].match(
        /getTranslations\s*\(\s*["']([^"']+)["']\s*\)/
      );
      if (ns?.[1] && vars[i]) bind(vars[i], ns[1]);
    }
  }

  for (const [v, ns] of translators) {
    // t("key"), and t.rich("key") for a message with tags in it.
    for (const m of content.matchAll(
      new RegExp(`\\b${v}(?:\\.rich)?\\s*\\(\\s*["']([^"']+)["']`, "g")
    ))
      ref(`${ns}.${m[1]}`);

    for (const m of content.matchAll(
      new RegExp(`\\b${v}\\s*\\(\\s*\`([^\`\\$]+)\\$\\{`, "g")
    ))
      ref(`${ns}.${m[1]}*`, true);
  }

  for (const m of content.matchAll(/["'`]i18n:([^"'`]+?)(?:::|\s*["'`])/g))
    ref(m[1]);
  for (const m of content.matchAll(/[`]i18n:([^`$]+)\$\{/g))
    ref(`${m[1]}*`, true);

  for (const m of content.matchAll(/\bkey:\s*["'](\w+)["']\s+as\s+const/g)) {
    for (const [v, ns] of translators) {
      if (new RegExp(`\\b${v}\\s*\\(\\s*\\w+\\.key\\b`).test(content))
        ref(`${ns}.${m[1]}`);
    }
  }

  return refs;
}

function deepDelete(obj: Obj, parts: string[]): boolean {
  if (parts.length === 1) {
    if (!(parts[0] in obj)) return false;
    delete obj[parts[0]];
    return true;
  }
  const child = obj[parts[0]];
  if (!child || typeof child !== "object") return false;
  const ok = deepDelete(child as Obj, parts.slice(1));
  if (ok && Object.keys(child).length === 0) delete obj[parts[0]];
  return ok;
}

function deepExists(obj: Obj, parts: string[]): boolean {
  if (parts.length === 0) return true;
  if (parts.length === 1) return parts[0] in obj;
  const child = obj[parts[0]];
  return child && typeof child === "object"
    ? deepExists(child as Obj, parts.slice(1))
    : false;
}

function groupByNs(keys: string[]): Map<string, string[]> {
  const map = new Map<string, string[]>();
  for (const k of keys) {
    const ns = k.split(".")[0];
    if (!map.has(ns)) map.set(ns, []);
    map.get(ns)?.push(k);
  }
  return map;
}

function printGrouped(label: string, keys: string[]) {
  if (keys.length === 0) {
    console.log(`${label} \u2014 none.\n`);
    return;
  }
  console.log(`${label} \u2014 ${keys.length} keys:\n`);
  for (const [ns, group] of [...groupByNs(keys).entries()].sort()) {
    console.log(`  ${ns}: (${group.length})`);
    for (const k of group) console.log(`    ${k}`);
    console.log();
  }
}

const shouldDelete = process.argv.includes("--delete");
const en: Obj = JSON.parse(readFileSync(EN_PATH, "utf-8"));
const zh: Obj = JSON.parse(readFileSync(ZH_PATH, "utf-8"));
const enKeys = new Set(leafKeys(en));
const zhKeys = new Set(leafKeys(zh));
const allKeys = new Set([...enKeys, ...zhKeys]);
const files = walkFiles(SOURCES);

const statics = new Set<string>();
const wildcards: string[] = [];
const allRefs: Ref[] = [];

for (const f of files) {
  for (const r of extractRefs(readFileSync(f, "utf-8"), f)) {
    allRefs.push(r);
    r.dynamic ? wildcards.push(r.key.slice(0, -1)) : statics.add(r.key);
  }
}

const unused = [...allKeys].filter(
  (k) => !statics.has(k) && !wildcards.some((w) => k.startsWith(w))
);

const seenMissing = new Set<string>();
const missing = allRefs.filter((r) => {
  if (r.dynamic || allKeys.has(r.key) || seenMissing.has(r.key)) return false;
  if (r.key.includes("${")) return false;
  if (deepExists(en, r.key.split("."))) return false;
  seenMissing.add(r.key);
  return true;
});

const enOnly = [...enKeys].filter((k) => !zhKeys.has(k)).sort();
const zhOnly = [...zhKeys].filter((k) => !enKeys.has(k)).sort();

console.log(
  `Scanned ${allKeys.size} leaf keys across ${files.length} source files`
);
console.log(
  `Resolved ${statics.size} static refs + ${wildcards.length} dynamic patterns\n`
);

printGrouped("UNUSED", unused);

if (missing.length > 0) {
  console.log(
    `MISSING \u2014 ${missing.length} keys in code but not in JSON:\n`
  );
  for (const { key, file } of missing.sort((a, b) =>
    a.key.localeCompare(b.key)
  ))
    console.log(`    ${key}  (${file})`);
  console.log();
} else {
  console.log("MISSING \u2014 none.\n");
}

if (enOnly.length > 0 || zhOnly.length > 0) {
  console.log("ASYMMETRIC \u2014 keys in only one locale file:\n");
  if (enOnly.length > 0) {
    console.log(`  en.json only: (${enOnly.length})`);
    for (const k of enOnly) console.log(`    ${k}`);
    console.log();
  }
  if (zhOnly.length > 0) {
    console.log(`  zh.json only: (${zhOnly.length})`);
    for (const k of zhOnly) console.log(`    ${k}`);
    console.log();
  }
} else {
  console.log(
    "ASYMMETRIC \u2014 none, both locale files have identical keys.\n"
  );
}

if (unused.length > 0 && shouldDelete) {
  let enDel = 0;
  let zhDel = 0;
  for (const k of unused) {
    if (deepDelete(en, k.split("."))) enDel++;
    if (deepDelete(zh, k.split("."))) zhDel++;
  }
  writeFileSync(EN_PATH, `${JSON.stringify(en, null, 2)}\n`);
  writeFileSync(ZH_PATH, `${JSON.stringify(zh, null, 2)}\n`);
  console.log(`Deleted ${enDel} keys from en.json, ${zhDel} keys from zh.json`);
} else if (unused.length > 0) {
  console.log(
    "Run with --delete to remove unused keys from both en.json and zh.json"
  );
}
