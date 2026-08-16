import { Suspense } from "react";
import { prisma } from "@/lib/prisma";
import MovieCard from "@/components/MovieCard";
import Filters from "@/components/Filters";

export const dynamic = "force-dynamic";

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: { genre?: string; language?: string; q?: string };
}) {
  const { genre, language, q } = searchParams;

  const movies = await prisma.movie.findMany({
    where: {
      ...(language ? { originalLanguage: language } : {}),
      ...(genre ? { genres: { contains: genre } } : {}),
      ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
    },
    include: { reviews: { select: { rating: true } } },
    orderBy: { createdAt: "desc" },
  });

  const withStats = movies.map((m) => {
    const ratings = m.reviews.map((r) => r.rating);
    const avgRating = ratings.length ? ratings.reduce((a, b) => a + b, 0) / ratings.length : null;
    return { ...m, avgRating, reviewCount: ratings.length };
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Movies the group has reviewed</h1>
        <p className="text-black/55 text-sm mt-1">
          Only titles the friend circle has added and reviewed show up here.
        </p>
      </div>

      <Suspense>
        <Filters />
      </Suspense>

      {withStats.length === 0 ? (
        <div className="rounded-xl border border-dashed border-black/15 p-10 text-center text-black/50">
          <p>No movies match yet.</p>
          <p className="text-sm mt-1">Try clearing filters, or add one from the movie database.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {withStats.map((movie) => (
            <MovieCard key={movie.id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
}
