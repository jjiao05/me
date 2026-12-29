> **Note**: CLAUDE.md is symlinked to AGENTS.md for Claude Code compatibility. Edit AGENTS.md only.

# AGENTS.md

Guidelines for AI agents working in this Next.js 16 template: email and password sign-in (better-auth), English and
Chinese (next-intl), Postgres (Drizzle), shadcn/ui, and a Docker deploy to a VPS by GitHub Actions (README.md).

## Hard rules

- **Don't run a production build unless asked.** `bun run build` and Docker builds are slow: check work with
  `bun run typecheck`, `bun lint` and `bun test`.
- **Never hardcode user-facing text**, in pages, emails or toasts: it goes in both `messages/en.json` and
  `messages/zh.json`. Nor show a library's: better-auth's `error.message` is English, so map its status or code to a
  message of your own (`components/auth-form.tsx`).
- **Never commit secrets.** `.env` stays local; production values are GitHub secrets.
- **Never touch a production database.** Local work uses the one `bun run db:up` starts.
- **Never merge a pull request or force-push its branch.** The owner merges; fixes go in as follow-up commits.

## Layout

```
app/
  [locale]/             pages, per locale: home, notes (the galaxy, and each note), login, forgot-password, …
  api/auth/[...all]/    better-auth's routes
  api/health/           the deploy's health check, with the commit it runs
  robots.ts, sitemap.ts
components/
  ui/                   shadcn/ui primitives
  *.tsx                 the app's own: aurora-window, site-header, notes-sky (telescope and river), note-markdown,
                        auth-form, …
content/notes/          the notes, each a Markdown file in en/ and in zh/: how to write one is in README.md
lib/
  aurora-window/        the homepage's misted glass in WebGL: shader, scene, mist and water beads
  notes/                reads content/notes (load), places notes in the galaxy (sky), formats dates and numbers
  auth.ts               better-auth: sign-up off, reset emails, admin plugin
  auth-server.ts        getServerSession() in server code
  authz.ts              requireUserId() and requireAdmin() for protected pages
  auth-email.ts         the reset email, in the visitor's language
  db.ts, db/schema.ts   Drizzle client and schema
  env.ts                validated environment
  fonts.ts              the site's typefaces: Fraunces, Instrument Sans and Noto Serif SC
  i18n/                 routing (locales), navigation (Link, redirect, getPathname, …) and alternates for metadata
  safe-next-path.ts     keeps ?next= on this site
messages/               en.json, zh.json
drizzle/                SQL migrations
scripts/                create-user, screenshots, audit-i18n
```

## Commands

```bash
bun dev                  # dev server on localhost:3000
bun lint                 # Biome
bun format               # Biome's formatter
bun run typecheck        # TypeScript (tsgo)
bun test                 # unit tests: *.test.ts beside the code
bun run i18n:audit       # unused, missing and one-language message keys
bun run db:up            # local Postgres in Docker, migrated
bun run db:generate      # a migration, after changing lib/db/schema.ts
bun run db:migrate       # apply migrations
bun run user:create --email you@example.com --name You [--admin] [--password …]
bun run screenshots --base http://localhost:3000 --out .screenshots/after /login /zh/login
bun run build            # production build: only when asked
```

Sign-up is off: accounts come from `bun run user:create`, which prints a generated password unless given one. On the
server it runs in the migrator image (README.md).

## Conventions

- **Minimize local state.** Treat UI as a thin layer over data. Skip `useState` unless absolutely needed; use
  variables or `useRef` for values that don't render.
- **Derive data, don't sync it.** `useEffect` is for external systems (document events), not for transforming data.
- **Comments say what the code can't:** a reason, a constraint, a race, a measured number. No comments that repeat
  the code, and no section dividers or decorative headers.
- **Don't fix formatting by hand:** run `bun format`. The pre-commit hook runs `ultracite fix` on the staged files.
- **Edit tool diagnostics can be stale.** Run `bun run typecheck` for the real ones.
- Imports use the `@/*` alias (the repository root), and `import type` for types.
- Files are kebab-case (`auth-form.tsx`), besides Next's own (`page.tsx`, `layout.tsx`, `not-found.tsx`). Server
  actions go in `actions.ts`, queries in `queries.ts`.
- Exported and page components are function declarations; helpers in the same file are arrow functions.
- Prefer async Server Components; add `"use client"` only where a component needs the browser.
- Throw errors whose message says what went wrong. Catch only the errors you expect (a unique violation, say), and
  rethrow the rest.

## i18n

- Locales: `en` (default, no prefix: `/login`) and `zh` (`/zh/login`), in `lib/i18n/routing.ts`.
- Each component gets its own translator. Never pass `t` or labels as props: the i18n audit can't trace them.

```typescript
// Server components
import { getTranslations } from "next-intl/server";
const t = await getTranslations("auth");

// Client components
import { useTranslations } from "next-intl";
const t = useTranslations("auth");

<h1>{t("welcomeBack")}</h1>
<p>{t("greeting", { name })}</p>
```

- Navigation comes from `@/lib/i18n/navigation`, never `next/link` or `next/navigation`'s `redirect`: `Link` and
  `useRouter` keep the visitor's locale, `usePathname` gives the path without it, `redirect({ href, locale })`
  redirects in server code, and `getPathname({ href, locale })` gives the path of a locale's page (for links in
  emails and metadata).
- Paths handed around, such as `?next=`, leave the locale out: the router adds it.
- Outside a request (an email, a script), use `createTranslator` with the messages imported (`lib/auth-email.ts`).

## Auth

- better-auth with email and password, sign-up off (`lib/auth.ts`); the client is `@/lib/auth-client`.
- Protected server pages call `requireUserId(path)` or `requireAdmin(path)` (`lib/authz.ts`), which send a visitor to
  `/login?next=<path>`; `path` leaves the locale out. `<AuthGate mode="require-auth">` only hides content in the
  browser: what a server component renders inside it is sent anyway, so a page with private data calls
  `requireUserId`.
- `?next=` goes through `safeNextPath()`, so a link can only lead back into this site.
- A form shows its own message for each failure, by status (401, 429) or code (`INVALID_TOKEN`).
- Emails are sent in the background (`advanced.backgroundTasks`), so a reset for a real account answers as fast as
  one for an unknown email. Keep it that way: a slower answer tells strangers the email has an account.

## Database (Drizzle)

- The schema is `lib/db/schema.ts`, with tables and columns mapped to snake_case names. After changing it, run
  `bun run db:generate` and review the SQL in `drizzle/`.
- Use the pooled client from `@/lib/db`. It's given the schema, so `db.query` works. Writes that belong together go in
  one transaction.

```typescript
import { eq } from "drizzle-orm";

import db from "@/lib/db";
import { user } from "@/lib/db/schema";

const currentUser = await db.query.user.findFirst({
  where: eq(user.id, userId),
  columns: { name: true, email: true },
});

await db.transaction(async (tx) => {
  await tx.update(user).set({ name: "Updated" }).where(eq(user.id, userId));
});
```

## Server actions

```typescript
"use server";

import { revalidatePath } from "next/cache";
import { getLocale } from "next-intl/server";

import { requireUserId } from "@/lib/authz";
import { redirect } from "@/lib/i18n/navigation";

export async function renameAction(formData: FormData) {
  const userId = await requireUserId("/settings");
  const locale = await getLocale();
  // validate formData, then write
  revalidatePath("/[locale]/settings", "page");
  redirect({ href: { pathname: "/settings", query: { notice: "i18n:flash.saved" } }, locale });
}
```

Revalidate the route (`/[locale]/settings`), not a path: the default locale's `/settings` renders as `/en/settings`
inside the app, so the path would miss it.

## Flash toasts

`<FlashToast />` (`components/flash-toast.tsx`) shows `?notice=` as a success toast and `?error=` as an error toast,
then removes the parameter. Nothing mounts it yet: add it to the page or layout the redirect lands on, and the keys
you use (`flash.saved`) to both message files. It shows only messages from those files, given as `i18n:` keys
(`?notice=i18n:flash.saved`), and nothing for any other value, so a link can't put its own words on the page.

## Environment variables

- Read them from `env` in `@/lib/env`, never `process.env`: it throws when one is missing.
- A new one goes in `lib/env.ts`, `.env.example`, the `.env` the deploy writes (`.github/workflows/deploy.yml`) and
  README.md's secrets.
- `APP_URL` is read per request, so one image serves every environment. Nothing may use it at build time, when it's a
  placeholder (`SKIP_ENV_VALIDATION_AT_BUILD`): the `[locale]` pages, robots.txt and the sitemap are dynamic for this.

## UI

- shadcn/ui components (on Base UI) in `components/ui/`, Tailwind CSS v4, and `cn()` from `@/lib/utils` for
  conditional classes.
- A link that looks like a button is a `Link` with `buttonVariants()`, not a `Button` inside a `Link`.

## Worktrees

- Each task gets its own git worktree and branch, so tasks run side by side. Claude Code puts them in
  `.claude/worktrees/<name>` (ignored by git) and copies `.env` into each (`.worktreeinclude`); run `bun install` in a
  new one.
- Worktrees share the local database: `bun run db:up` from any of them starts the same one, so a branch's migrations
  are there for every tree.
- A second dev server needs its own port, and an `APP_URL` to match, as better-auth trusts only that origin:
  `APP_URL=http://localhost:3001 bun dev --port 3001`.

## Testing

### What earns a test

A test exists to catch a bug that would hurt someone. Before writing or keeping one, ask: if this broke in
production, who would be hurt, and would nothing else catch it (types, lint, a look at the page)? If nobody, or
something else would, don't write it.

- **Write one for:** who can see or do what (sessions, roles); where a link can send someone (`safeNextPath`); what
  leaks to strangers (whether an email has an account); money; data integrity (migrations, transactions).
- **Never write one that:** pins a value (a label, copy, a CSS class, a colour); restates the code; covers what types
  or lint guarantee; or depends on timing or global state it doesn't control.
- **Bug fixes:** add a test only if the bug could hurt someone and could come back. It must fail without the fix.
- **Prefer one table-driven test** (`test.each`) over many small ones, as in `lib/safe-next-path.test.ts`.
- When a test fails on a legitimate change, the test is usually wrong: rewrite it, don't patch in the new value.

### Running them

- `bun test` runs them all; `bun test lib/safe-next-path.test.ts` runs one file.
- Before pushing: `bun run typecheck`, `bun lint`, `bun test`, and for a UI change, a look at it in both languages.
- GitHub runs the first three on every pull request, and first in each deploy (`.github/workflows/check.yml`, which
  `deploy.yml` calls), with the Dockerfile's Bun: a red check on a pull request is a failure to fix before merging,
  and on main it stops the deploy.
- Run long commands (a dev server, a Docker build) in the background with their output in a file, and keep working.

## Pull requests

- Commit messages and PR titles follow Conventional Commits (`feat:`, `fix:`, `refactor:`, `test:`, `docs:`, `ci:`,
  `chore:`) and say what changes for the people using it:
  `fix(auth): a password reset no longer tells strangers whether an email has an account`, not
  `fix: update auth.ts`. The body says why, with the evidence: an error message, a measurement.
- A PR's description has three parts:
  - **What**: what changed and why, for a reader who hasn't seen the code.
  - **Screenshots**: before and after, for anything people see (a page, an email, a toast).
  - **Checks**: what was run, and what it showed.
- Screenshots come from `bun run screenshots --base <url> --out .screenshots/<before|after> <paths…>` (`--full-page`;
  `--email` and `--password` sign in first; the first time, `bunx playwright install chromium`). It warns when a page
  answers with an error. *Before* comes from main (a worktree of main on its own port), *after*
  from the branch, at the same paths and size. Attach them with `gh pr create --attach` or `gh pr edit --attach`,
  where the body's `![Login, after](./.screenshots/after/login.png)` becomes the uploaded image. Never commit them
  (`.screenshots/` is ignored).
- Big PRs get an independent review before they're pushed: subagents split by area, plus one for the overall design,
  from a different model than the one that wrote the code. Its fixes go in as follow-up commits.
- Reviews stop after two rounds: the review, then one check of its fixes. What's found after that is fixed if it's
  quick, and otherwise listed in the PR for later.
