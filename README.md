# Project Setup

## Quick Start

```bash
bun install
cp .env.example .env    # then set BETTER_AUTH_SECRET: openssl rand -base64 32
bun run db:up           # Postgres in Docker on 127.0.0.1:55432, migrated
bun run user:create --email you@example.com --name You --admin   # prints the password
bun dev
```

Sign-up is off: accounts come from `bun run user:create`. Password reset emails need a real `RESEND_API_KEY` and
`FROM_EMAIL`; until then a reset logs why its email wasn't sent.

Working with AI agents: AGENTS.md (CLAUDE.md links to it) has the conventions, the worktree setup and how pull
requests are made.

## Notes

Each note is written in both of the site's languages, as two Markdown files under one name: in Chinese,
`content/notes/zh/globaldsim-partners.md` is `/zh/notes/globaldsim-partners`, and in English,
`content/notes/en/globaldsim-partners.md` is `/notes/globaldsim-partners`. Name them in lowercase letters, digits and
dashes. Each language's pages show the note in that language, so the two files say the same thing, on the same date.
The easiest start is a copy of an existing note. A new note is a new pair of files in a pull request, online a few
minutes after it's merged: each push to main is deployed once it passes Check. A note starts with a header between two
`---` lines:

```yaml
---
date: 2026-12-16
topic: 部署
title: 把网站装进 Docker
short: Docker
ask: 我的网站，是怎么变成镜像、在服务器上跑起来的？
answer: 镜像是打包好的网站，容器是跑起来的镜像。
usedToThink: Docker 就是虚拟机
nextQuestion: 镜像为什么是一层一层叠起来的？
---
```

- `date`: the day you studied it. It places the star, and numbers the notes in date order, so a note dated before
  others renumbers the ones after it.
- `topic`: a word or two, shown beside the date.
- `title`, and `short` if the title is too long to name the star in the telescope (optional). Keep `short` to a word
  or two, in English too: the names of stars close together can overlap.
- `ask`: what you set out to understand. `answer`: the answer in one sentence, which the summary shows.
- `usedToThink`, what you thought before (shown struck through), and `nextQuestion`, what's still to learn (both
  optional).

The English file has the same header, in English, with the same `date`. Write both in plain words, short sentences
and everyday words, so the note is easy to read in either language.

A value with `: ` or ` #` in it goes in quotes. The rest of the file is the note, in Markdown with tables. A link to a
page on this site leaves the language out, as in `[the partners note](/notes/globaldsim-partners)`, and keeps the
reader's. A fenced block draws as a figure, and the words after its language are its caption:

- `console`, `shell` or `bash` with lines starting with `$ `: a terminal, where those lines are what was typed and the
  rest what came back.
- `flow`: boxes joined by arrows, one box a line; a line starting with `→` (or `->`) labels the arrow to the next box.
  Boxes and labels don't wrap, so a flow wider than the page breaks onto a second row: keep them short, in English too.
- Any other language, such as `dockerfile` or `python`: code, with line numbers.

A note that breaks these rules, such as a missing field, a date that doesn't exist or a note in only one language,
stops the Notes pages. Run `bun test` before opening the pull request: it reads every note, and names the file and
what's wrong.

## Files to Customize

### Required

| File | What to change |
|------|----------------|
| `package.json` | `name` |
| `messages/en.json` | `common.appName`, `common.appDescription` |
| `messages/zh.json` | `common.appName`, `common.appDescription` |
| `.env` | All values |

### Database

| File | What to change |
|------|----------------|
| `lib/db/schema.ts` | Add your models, then `bun run db:generate` |
| `drizzle/` | Review generated SQL migrations |
| `docker-compose.dev.infra.yml` | `name`, one per app, so apps don't share a local database |

### Deployment

| File | What to change |
|------|----------------|
| `.github/workflows/deploy.yml` | The `push` trigger deploys each push to main: comment it out to deploy only by hand; `APP_PORT` if 3013 is taken on the server |
| `docker-compose.yml` | `image` (`ghcr.io/<owner>/<repo>`, lowercase); container names and the network name, unique on the server (the network is also in `deploy.yml`'s migration step) |
| `Dockerfile` | Custom build steps if needed |

### Branding

| File | What to change |
|------|----------------|
| `app/globals.css` | Colors (`--primary`, `--accent`, `--secondary`) |
| `lib/auth-email.ts` | Email template (its text is in `messages/*.json`, `email`) |
| `app/[locale]/layout.tsx` | Metadata (title, description) |
| `app/icon.png`, `app/favicon.ico` | Add your icons |

### i18n (if changing locales)

| File | What to change |
|------|----------------|
| `lib/i18n/routing.ts` | `locales`, `defaultLocale` |
| `messages/` | Add/remove locale JSON files |

## Deployment

The Deploy workflow runs for each push to main, and when started by hand (Actions → Deploy → Run workflow). It runs
Check first (lint, types and tests) and goes no further if Check fails, so the site stays as it was. Then it builds the
app image and the migrator image (rebuilt only when its inputs change), then over SSH
writes the server's `.env`, starts Postgres, runs the migrations, starts the app on `127.0.0.1:APP_PORT` and waits for
`/api/health`. Every deploy runs the migrations: drizzle-kit applies only those the database hasn't had. Then it
removes this site's unused images, and no other's: the server runs other services too.

### GitHub Secrets

| Secret | Description |
|--------|-------------|
| `VPS_HOST` | Server IP or hostname |
| `VPS_USER` | SSH username |
| `VPS_SSH_KEY` | SSH private key |
| `VPS_KNOWN_HOSTS` | The server's host keys: `ssh-keyscan -p <port> <host>`, checked against `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` on the server |
| `VPS_APP_DIR` | App directory on server (e.g. `/home/user/myapp`) |
| `GH_PAT` | GitHub PAT with `read:packages` scope, for the server to pull images |
| `BETTER_AUTH_SECRET` | Random secret for auth (`openssl rand -base64 32`) |
| `DATABASE_URL` | `postgres://app:<password>@db:5432/app`: `db` is the Postgres container, and the password must be URL-safe (`openssl rand -hex 24`) |
| `APP_URL` | Public URL (e.g. `https://myapp.com`) |
| `RESEND_API_KEY` | Resend API key |
| `FROM_EMAIL` | Sender, e.g. `App <noreply@myapp.com>` |

Optional:

| Secret | Description |
|--------|-------------|
| `VPS_SSH_PORT` | SSH port (default: 22) |

### Server

- Docker with the Compose plugin. The app listens on `127.0.0.1:3013` only (`APP_PORT` in `deploy.yml`).
- Point a reverse proxy or a Cloudflare Tunnel at `http://localhost:3013`, and add the domain.

### First deploy

1. Set `image:` in `docker-compose.yml` to `ghcr.io/<owner>/<repo>` (lowercase), and add the secrets above.
2. Actions → Deploy → Run workflow.
3. Create the first admin on the server, in `VPS_APP_DIR`. It prints the password:

   ```bash
   docker run --rm --env-file .env --network heyjoyce-net --entrypoint bun \
     ghcr.io/jjiao05/me-migrator:latest run user:create --email you@example.com --name You --admin
   ```

## What's Included

- **Auth**: Email/password, password reset, admin role (better-auth); sign-up off
- **i18n**: English (default) + Chinese (`/zh`)
- **Database**: Drizzle ORM + PostgreSQL
- **UI**: shadcn/ui + Tailwind v4
- **Email**: Resend
- **Deploy**: Docker + GitHub Actions
- **Checks**: lint, types and tests on every pull request and on main (GitHub Actions)

---

## Finalize

```bash
rm -rf .git && git init
echo "https://myapp.example.com" > README.md
git add -A && git commit -m "Initial commit"
```
