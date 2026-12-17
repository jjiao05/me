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
| `.github/workflows/deploy.yml` | Uncomment the `push` trigger when ready; `APP_PORT` if 3013 is taken on the server |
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

The Deploy workflow builds the app image and the migrator image (rebuilt only when its inputs change), then over SSH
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
