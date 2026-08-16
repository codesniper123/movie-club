"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams, usePathname } from "next/navigation";
import { GENRE_NAMES } from "@/lib/genres";
import { LANGUAGES } from "@/lib/languages";

export default function Filters() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(searchParams.get("q") ?? "");
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString());
    if (value) params.set(key, value);
    else params.delete(key);
    router.push(`${pathname}?${params.toString()}`);
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => updateParam("q", value), 350);
  }

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  return (
    <div className="flex flex-wrap gap-3 items-center">
      <input
        type="search"
        placeholder="Search titles..."
        value={query}
        onChange={(e) => handleQueryChange(e.target.value)}
        className="rounded-full border border-black/15 px-4 py-1.5 text-sm w-56 bg-white"
      />

      <select
        defaultValue={searchParams.get("genre") ?? ""}
        onChange={(e) => updateParam("genre", e.target.value)}
        className="rounded-full border border-black/15 px-3 py-1.5 text-sm bg-white"
      >
        <option value="">All genres</option>
        {GENRE_NAMES.map((g) => (
          <option key={g} value={g}>
            {g}
          </option>
        ))}
      </select>

      <select
        defaultValue={searchParams.get("language") ?? ""}
        onChange={(e) => updateParam("language", e.target.value)}
        className="rounded-full border border-black/15 px-3 py-1.5 text-sm bg-white"
      >
        <option value="">All languages</option>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.name}
          </option>
        ))}
      </select>

      {(searchParams.get("q") || searchParams.get("genre") || searchParams.get("language")) && (
        <button
          onClick={() => {
            setQuery("");
            router.push(pathname);
          }}
          className="text-sm text-black/50 hover:text-accent underline"
        >
          Clear filters
        </button>
      )}
    </div>
  );
}
