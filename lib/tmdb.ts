// Thin wrapper around the TMDb API (https://developer.themoviedb.org).
// Data provided by TMDb; "where to stream" data is sourced from JustWatch
// via TMDb's watch/providers endpoint, so we surface a small attribution
// notice wherever we show it (see components/StreamingProviders.tsx).

const TMDB_BASE = "https://api.themoviedb.org/3";
const IMAGE_BASE = "https://image.tmdb.org/t/p";

function apiKey(): string {
  const key = process.env.TMDB_API_KEY;
  if (!key) {
    throw new Error(
      "TMDB_API_KEY is not set. Add it to your .env file (see .env.example)."
    );
  }
  return key;
}

async function tmdbFetch<T>(path: string, params: Record<string, string> = {}): Promise<T> {
  const url = new URL(`${TMDB_BASE}${path}`);
  url.searchParams.set("api_key", apiKey());
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);

  const res = await fetch(url.toString(), { next: { revalidate: 60 * 60 * 24 } });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`TMDb request failed (${res.status}): ${path} ${body}`);
  }
  return res.json() as Promise<T>;
}

export type TmdbMediaType = "movie" | "tv";

export interface TmdbSearchResult {
  id: number;
  mediaType: TmdbMediaType;
  title: string;
  releaseYear: number | null;
  posterPath: string | null;
  originalLanguage: string | null;
}

export function posterUrl(path: string | null | undefined, size: "w185" | "w342" | "w500" | "original" = "w342") {
  if (!path) return null;
  return `${IMAGE_BASE}/${size}${path}`;
}

export function backdropUrl(path: string | null | undefined, size: "w780" | "w1280" | "original" = "w1280") {
  if (!path) return null;
  return `${IMAGE_BASE}/${size}${path}`;
}

// Search both movies and TV shows and merge results, since the friend
// circle's list mixes both. `mediaTypeHint` narrows the search when known.
export async function searchTitles(
  query: string,
  mediaTypeHint?: TmdbMediaType | null
): Promise<TmdbSearchResult[]> {
  const types: TmdbMediaType[] = mediaTypeHint ? [mediaTypeHint] : ["movie", "tv"];

  const results = await Promise.all(
    types.map(async (type) => {
      const data = await tmdbFetch<{
        results: Array<{
          id: number;
          title?: string;
          name?: string;
          release_date?: string;
          first_air_date?: string;
          poster_path: string | null;
          original_language: string | null;
        }>;
      }>(`/search/${type}`, { query, include_adult: "false" });

      return data.results.map((r) => ({
        id: r.id,
        mediaType: type,
        title: (r.title ?? r.name ?? "").trim(),
        releaseYear: parseYear(r.release_date ?? r.first_air_date),
        posterPath: r.poster_path,
        originalLanguage: r.original_language,
      }));
    })
  );

  return results.flat();
}

function parseYear(date?: string): number | null {
  if (!date) return null;
  const year = Number(date.slice(0, 4));
  return Number.isFinite(year) ? year : null;
}

export interface TmdbCastMember {
  name: string;
  character: string;
  profilePath: string | null;
}

export interface TmdbStreaming {
  region: string;
  flatrate: { name: string; logoPath: string | null }[];
  rent: { name: string; logoPath: string | null }[];
  buy: { name: string; logoPath: string | null }[];
}

export interface TmdbFullDetails {
  id: number;
  mediaType: TmdbMediaType;
  title: string;
  overview: string | null;
  releaseYear: number | null;
  runtime: number | null;
  posterPath: string | null;
  backdropPath: string | null;
  originalLanguage: string | null;
  genres: string[];
  cast: TmdbCastMember[];
  trailerKey: string | null;
  streaming: TmdbStreaming | null;
}

export async function getFullDetails(
  tmdbId: number,
  mediaType: TmdbMediaType,
  watchRegion = process.env.TMDB_WATCH_REGION || "US"
): Promise<TmdbFullDetails> {
  const data = await tmdbFetch<any>(`/${mediaType}/${tmdbId}`, {
    append_to_response: "credits,videos,watch/providers",
  });

  const trailer = (data.videos?.results ?? []).find(
    (v: any) => v.site === "YouTube" && v.type === "Trailer"
  ) ?? (data.videos?.results ?? []).find((v: any) => v.site === "YouTube");

  const providersForRegion = data["watch/providers"]?.results?.[watchRegion];
  const mapProviders = (list?: any[]) =>
    (list ?? []).map((p) => ({ name: p.provider_name, logoPath: p.logo_path ?? null }));

  return {
    id: data.id,
    mediaType,
    title: data.title ?? data.name ?? "",
    overview: data.overview ?? null,
    releaseYear: parseYear(data.release_date ?? data.first_air_date),
    runtime: data.runtime ?? (Array.isArray(data.episode_run_time) ? data.episode_run_time[0] : null) ?? null,
    posterPath: data.poster_path ?? null,
    backdropPath: data.backdrop_path ?? null,
    originalLanguage: data.original_language ?? null,
    genres: (data.genres ?? []).map((g: any) => g.name),
    cast: (data.credits?.cast ?? []).slice(0, 10).map((c: any) => ({
      name: c.name,
      character: c.character,
      profilePath: c.profile_path,
    })),
    trailerKey: trailer?.key ?? null,
    streaming: providersForRegion
      ? {
          region: watchRegion,
          flatrate: mapProviders(providersForRegion.flatrate),
          rent: mapProviders(providersForRegion.rent),
          buy: mapProviders(providersForRegion.buy),
        }
      : null,
  };
}
