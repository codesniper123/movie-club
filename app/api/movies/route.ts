import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getFullDetails, type TmdbMediaType } from "@/lib/tmdb";

// GET /api/movies?genre=Comedy&language=en&q=foo
export async function GET(req: NextRequest) {
  const genre = req.nextUrl.searchParams.get("genre");
  const language = req.nextUrl.searchParams.get("language");
  const q = req.nextUrl.searchParams.get("q")?.trim();

  const movies = await prisma.movie.findMany({
    where: {
      ...(language ? { originalLanguage: language } : {}),
      ...(genre ? { genres: { contains: genre } } : {}),
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    },
    include: {
      reviews: { select: { rating: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const withStats = movies.map((m) => {
    const ratings = m.reviews.map((r) => r.rating);
    const avgRating = ratings.length
      ? ratings.reduce((a, b) => a + b, 0) / ratings.length
      : null;
    const { reviews, ...rest } = m;
    return { ...rest, avgRating, reviewCount: ratings.length };
  });

  return NextResponse.json({ movies: withStats });
}

// POST /api/movies  { tmdbId, mediaType }
// Adds a movie/show from TMDb into the shared library. Requires sign-in.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const tmdbId = Number(body?.tmdbId);
  const mediaType: TmdbMediaType = body?.mediaType === "tv" ? "tv" : "movie";

  if (!tmdbId || Number.isNaN(tmdbId)) {
    return NextResponse.json({ error: "tmdbId is required" }, { status: 400 });
  }

  const existing = await prisma.movie.findUnique({ where: { tmdbId } });
  if (existing) {
    return NextResponse.json({ movie: existing, alreadyExisted: true });
  }

  try {
    const details = await getFullDetails(tmdbId, mediaType);

    const movie = await prisma.movie.create({
      data: {
        tmdbId: details.id,
        mediaType,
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
        addedById: userId,
      },
    });

    return NextResponse.json({ movie }, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch movie details from TMDb" }, { status: 502 });
  }
}
