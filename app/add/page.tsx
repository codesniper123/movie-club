"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";
import { posterUrl } from "@/lib/tmdb";

interface SearchResult {
  id: number;
  mediaType: "movie" | "tv";
  title: string;
  releaseYear: number | null;
  posterPath: string | null;
  originalLanguage: string | null;
}

export default function AddMoviePage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [addingId, setAddingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setError(null);
    try {
      const res = await fetch(`/api/tmdb/search?q=${encodeURIComponent(query)}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed");
      setResults(data.results ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  }

  async function handleAdd(result: SearchResult) {
    setAddingId(result.id);
    setError(null);
    try {
      const res = await fetch("/api/movies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tmdbId: result.id, mediaType: result.mediaType }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not add movie");
      router.push(`/movie/${data.movie.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not add movie");
      setAddingId(null);
    }
  }

  if (status === "loading") return null;

  if (!session) {
    return (
      <div className="max-w-md mx-auto text-center py-16">
        <h1 className="text-xl font-semibold mb-2">Sign in to add a movie</h1>
        <p className="text-black/55 text-sm mb-4">Anyone in the group can add a title once signed in.</p>
        <button onClick={() => signIn("google")} className="rounded-full bg-ink text-paper px-4 py-2">
          Sign in with Google
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Add a movie</h1>
        <p className="text-black/55 text-sm mt-1">
          Search the movie database, pick the right title, and it'll be added to the group's library.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by title..."
          className="flex-1 rounded-full border border-black/15 px-4 py-2 text-sm bg-white"
        />
        <button type="submit" disabled={searching} className="rounded-full bg-ink text-paper px-4 py-2 text-sm disabled:opacity-50">
          {searching ? "Searching..." : "Search"}
        </button>
      </form>

      {error && <p className="text-sm text-accent">{error}</p>}

      <div className="space-y-2">
        {results.map((r) => {
          const poster = posterUrl(r.posterPath, "w185");
          return (
            <div key={`${r.mediaType}-${r.id}`} className="flex items-center gap-3 rounded-lg border border-black/10 bg-white p-2">
              <div className="relative w-12 h-16 rounded overflow-hidden bg-black/5 flex-shrink-0">
                {poster && <Image src={poster} alt={r.title} fill className="object-cover" />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-sm truncate">{r.title}</p>
                <p className="text-xs text-black/50">
                  {r.releaseYear ?? "—"} · {r.mediaType === "tv" ? "Series" : "Movie"}
                </p>
              </div>
              <button
                onClick={() => handleAdd(r)}
                disabled={addingId === r.id}
                className="rounded-full border border-black/15 px-3 py-1.5 text-sm hover:bg-black/5 disabled:opacity-50 flex-shrink-0"
              >
                {addingId === r.id ? "Adding..." : "Add"}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
