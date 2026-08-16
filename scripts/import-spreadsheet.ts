/**
 * Bulk-imports the friend circle's existing movie list (exported from the
 * shared spreadsheet as data/movies-seed.json) into the database, enriching
 * each title with poster/cast/trailer/genre/streaming data from TMDb.
 *
 * Usage:
 *   npm run import:seed                # import everything
 *   npm run import:seed -- --limit=20  # test with the first 20 rows
 *   npm run import:seed -- --dry-run   # search/match only, write nothing
 *
 * Safe to re-run: rows whose TMDb match is already in the database are
 * skipped. Unmatched or ambiguous titles are written to
 * import-report.json so you can fix them up by hand afterwards.
 */
import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { getFullDetails, type TmdbMediaType } from "../lib/tmdb";

const prisma = new PrismaClient();

const TMDB_BASE = "https://api.themoviedb.org/3";
const API_KEY = process.env.TMDB_API_KEY;

interface SeedRow {
  title: string;
  languageRaw: string | null;
  languageCode: string | null;
  mediaTypeHint: TmdbMediaType | null;
  notes: Record<string, string> | null;
  sourceRow: number;
}

interface RawSearchHit {
  id: number;
  title?: string;
  name?: string;
  release_date?: string;
  first_air_date?: string;
  original_language?: string;
  popularity?: number;
  poster_path: string | null;
}

async function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function tmdbGet(pathName: string, params: Record<string, string>): Promise<any> {
  const url = new URL(`${TMDB_BASE}${pathName}`);
  url.searchParams.set("api_key", API_KEY!);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url.toString());
    if (res.status === 429) {
      await sleep(1500);
      continue;
    }
    if (!res.ok) throw new Error(`TMDb ${res.status} on ${pathName}`);
    return res.json();
  }
  throw new Error(`TMDb rate-limited repeatedly on ${pathName}`);
}

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

async function findBestMatch(row: SeedRow): Promise<{ id: number; mediaType: TmdbMediaType } | null> {
  const types: TmdbMediaType[] = row.mediaTypeHint ? [row.mediaTypeHint] : ["movie", "tv"];
  const candidates: Array<RawSearchHit & { mediaType: TmdbMediaType }> = [];

  for (const type of types) {
    const data = await tmdbGet(`/search/${type}`, { query: row.title, include_adult: "false" });
    for (const hit of data.results ?? []) candidates.push({ ...hit, mediaType: type });
  }

  if (!candidates.length) return null;

  const target = normalize(row.title);
  const scored = candidates.map((c) => {
    const name = normalize(c.title ?? c.name ?? "");
    let score = 0;
    if (name === target) score += 10;
    else if (name.startsWith(target) || target.startsWith(name)) score += 5;
    if (row.languageCode && c.original_language === row.languageCode) score += 4;
    if (c.poster_path) score += 1;
    score += Math.min(c.popularity ?? 0, 20) / 20; // small nudge toward well-known titles
    return { c, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const best = scored[0];
  // Require at least a loose title match so we don't attach wildly wrong movies.
  if (best.score < 4) return null;

  return { id: best.c.id, mediaType: best.c.mediaType };
}

async function main() {
  if (!API_KEY) {
    console.error("TMDB_API_KEY is not set. Add it to your .env file first.");
    process.exit(1);
  }

  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const limitArg = args.find((a) => a.startsWith("--limit="));
  const limit = limitArg ? Number(limitArg.split("=")[1]) : undefined;

  const seedPath = path.join(__dirname, "..", "data", "movies-seed.json");
  const rows: SeedRow[] = JSON.parse(fs.readFileSync(seedPath, "utf-8"));
  const toProcess = limit ? rows.slice(0, limit) : rows;

  console.log(`Importing ${toProcess.length} titles${dryRun ? " (dry run)" : ""}...`);

  const seenTmdbIds = new Set<number>();
  const unmatched: SeedRow[] = [];
  const skippedExisting: string[] = [];
  const skippedDuplicate: string[] = [];
  const imported: string[] = [];
  const failed: { title: string; error: string }[] = [];

  for (let i = 0; i < toProcess.length; i++) {
    const row = toProcess[i];
    process.stdout.write(`[${i + 1}/${toProcess.length}] ${row.title} ... `);

    try {
      const match = await findBestMatch(row);
      if (!match) {
        console.log("no confident match");
        unmatched.push(row);
        continue;
      }

      if (seenTmdbIds.has(match.id)) {
        console.log("duplicate of an already-processed row, skipping");
        skippedDuplicate.push(row.title);
        continue;
      }
      seenTmdbIds.add(match.id);

      const existing = await prisma.movie.findUnique({ where: { tmdbId: match.id } });
      if (existing) {
        console.log("already in database, skipping");
        skippedExisting.push(row.title);
        continue;
      }

      if (dryRun) {
        console.log(`match found (tmdbId=${match.id}, ${match.mediaType})`);
        imported.push(row.title);
        continue;
      }

      const details = await getFullDetails(match.id, match.mediaType);
      await prisma.movie.create({
        data: {
          tmdbId: details.id,
          mediaType: match.mediaType,
          title: details.title,
          posterPath: details.posterPath,
          backdropPath: details.backdropPath,
          overview: details.overview,
          releaseYear: details.releaseYear,
          runtime: details.runtime,
          originalLanguage: details.originalLanguage,
          genres: details.genres.join(", "),
          trailerKey: details.trailerKey,
          cast: JSON.stringify(details.cast),
          streamingJson: details.streaming ? JSON.stringify(details.streaming) : null,
          importNotesJson: row.notes ? JSON.stringify(row.notes) : null,
        },
      });
      console.log(`imported (tmdbId=${match.id})`);
      imported.push(row.title);
    } catch (err) {
      console.log("FAILED");
      failed.push({ title: row.title, error: err instanceof Error ? err.message : String(err) });
    }

    // Be polite to TMDb's rate limits.
    await sleep(150);
  }

  const report = {
    totalRows: toProcess.length,
    imported: imported.length,
    alreadyInDatabase: skippedExisting.length,
    duplicatesInSpreadsheet: skippedDuplicate.length,
    unmatched: unmatched.map((r) => ({ title: r.title, language: r.languageRaw, sourceRow: r.sourceRow })),
    failed,
  };
  fs.writeFileSync(path.join(__dirname, "..", "import-report.json"), JSON.stringify(report, null, 2));

  console.log("\nDone.");
  console.log(`  Imported:              ${report.imported}`);
  console.log(`  Already in database:   ${report.alreadyInDatabase}`);
  console.log(`  Duplicate in sheet:    ${report.duplicatesInSpreadsheet}`);
  console.log(`  Unmatched (need a look): ${report.unmatched.length}`);
  console.log(`  Failed:                ${report.failed.length}`);
  console.log(`\nFull details in import-report.json`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
