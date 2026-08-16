# Movie Club

A small site for tracking movies your friend circle has actually watched and
reviewed — poster, cast, trailer, and where to stream, pulled automatically
from [TMDb](https://www.themoviedb.org/). Anyone can browse; signing in with
Google lets a friend add a title or leave a review.

## What's inside

- **Next.js 14** (App Router) + TypeScript + Tailwind
- **Prisma** + Postgres for the database
- **NextAuth** with Google sign-in
- **TMDb API** for movie data, cast, trailers, genres, and streaming
  availability (streaming data is sourced from JustWatch via TMDb)
- A one-time importer that seeds the database from your existing spreadsheet
  (`data/movies-seed.json`, already extracted from `SAST Movies.xlsx` — 872
  titles with language, ready to enrich from TMDb)

## 1. Get your accounts and keys (~10 minutes, all free)

1. **Database** — create a free Postgres database at
   [neon.tech](https://neon.tech) (or Vercel Postgres / Supabase). Copy the
   connection string.
2. **TMDb API key** — sign up at [themoviedb.org](https://www.themoviedb.org/signup),
   then generate a key at **Settings → API**. Use the "API Key (v3 auth)" value.
3. **Google sign-in** — in the
   [Google Cloud Console](https://console.cloud.google.com/apis/credentials),
   create an **OAuth client ID** (type: Web application). Add these
   authorized redirect URIs:
   - `http://localhost:3000/api/auth/callback/google` (for local dev)
   - `https://<your-deployed-domain>/api/auth/callback/google` (once deployed)

## 2. Local setup

```bash
npm install
cp .env.example .env
# now fill in .env with the values from step 1
```

Generate a `NEXTAUTH_SECRET`:

```bash
openssl rand -base64 32
```

Push the schema to your database:

```bash
npm run db:push
```

Run it:

```bash
npm run dev
```

Open http://localhost:3000 — you should be able to browse (empty for now),
sign in with Google, and add a movie.

## 3. Import your existing spreadsheet (~872 titles)

The spreadsheet you shared has been cleaned up and saved as
`data/movies-seed.json` (title + language for every row; genre/cast/streaming
are re-fetched fresh from TMDb rather than trusted from the sheet, since
those columns were mostly empty or informal notes).

Try a small batch first to make sure your TMDb key and matching look right:

```bash
npm run import:seed -- --limit=20 --dry-run
```

Then run the real import (takes a while — it's polite to TMDb's rate limits):

```bash
npm run import:seed
```

It's safe to re-run; already-imported titles are skipped. When it finishes,
check `import-report.json` for any titles it couldn't confidently match
(usually because of a typo, a very generic title, or a title TMDb doesn't
carry) — you can add those by hand from the "Add a movie" page.

## 4. Deploy

The easiest path is [Vercel](https://vercel.com):

1. Push this project to a GitHub repo.
2. Import it in Vercel.
3. Add the same environment variables from your `.env` file in the Vercel
   project settings (**Settings → Environment Variables**). Set
   `NEXTAUTH_URL` to your production URL.
4. Add the production callback URL to your Google OAuth client:
   `https://<your-domain>/api/auth/callback/google`.
5. Deploy. Run `npm run db:push` once (locally, pointed at the same
   production `DATABASE_URL`) to create the tables if you haven't already.

## How it works

- **Browsing** (`/`) is public. Genre and language filters, plus a search
  box, narrow the grid — only titles the group has actually added show up.
- **Adding a movie** (`/add`) requires sign-in. It searches TMDb, and on
  pick, fetches full details (poster, cast, trailer, genres, streaming
  providers) and saves them locally so the site doesn't re-hit TMDb on every
  page view.
- **Reviewing** happens on a movie's page and requires sign-in. Each person
  gets one review per title (posting again updates it).
- **Genres** use TMDb's standard fixed list (`lib/genres.ts`). **Languages**
  use a starter list of the languages seen in your spreadsheet plus common
  others (`lib/languages.ts`) — add more codes there any time.

## Notes and limitations

- Streaming availability is regional. It defaults to `US` — change
  `TMDB_WATCH_REGION` in `.env` if your group is elsewhere.
- The genre dropdown uses TMDb's *movie* genre names. TV shows use a
  slightly different genre taxonomy (e.g. "Action & Adventure" instead of
  "Action"), so a handful of series may not show up under every genre
  filter. Only ~15 of the 872 spreadsheet rows were marked as series, so
  this affects very few titles.
- This was built and reviewed by hand in an environment without npm
  registry access, so it hasn't been through an automated `npm run build`
  yet. Run `npm run build` yourself before deploying, and let me know if
  anything doesn't compile — happy to fix it.
