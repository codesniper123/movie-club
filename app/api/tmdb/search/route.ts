import { NextRequest, NextResponse } from "next/server";
import { searchTitles } from "@/lib/tmdb";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim();
  if (!q) return NextResponse.json({ results: [] });

  try {
    const results = await searchTitles(q);
    // Sort a bit: exact title matches first, then by presence of a poster.
    results.sort((a, b) => {
      const aExact = a.title.toLowerCase() === q.toLowerCase() ? 0 : 1;
      const bExact = b.title.toLowerCase() === q.toLowerCase() ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      return (a.posterPath ? 0 : 1) - (b.posterPath ? 0 : 1);
    });
    return NextResponse.json({ results: results.slice(0, 20) });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "TMDb search failed" }, { status: 502 });
  }
}
