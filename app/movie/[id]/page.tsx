import Image from "next/image";
import { notFound } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { backdropUrl, posterUrl } from "@/lib/tmdb";
import { languageName } from "@/lib/languages";
import { CastList, Trailer } from "@/components/CastAndTrailer";
import StreamingProviders from "@/components/StreamingProviders";
import ReviewForm from "@/components/ReviewForm";
import ReviewsList from "@/components/ReviewsList";

export const dynamic = "force-dynamic";

export default async function MoviePage({ params }: { params: { id: string } }) {
  const movie = await prisma.movie.findUnique({
    where: { id: params.id },
    include: {
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, image: true } } },
      },
    },
  });

  if (!movie) notFound();

  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  const myReview = userId ? movie.reviews.find((r) => r.userId === userId) : undefined;
  const otherReviews = movie.reviews.filter((r) => r.id !== myReview?.id);

  const backdrop = backdropUrl(movie.backdropPath);
  const poster = posterUrl(movie.posterPath, "w342");

  return (
    <div className="space-y-8 -mx-4 sm:mx-0">
      {backdrop && (
        <div className="relative h-52 sm:h-72 sm:rounded-xl overflow-hidden">
          <Image src={backdrop} alt="" fill className="object-cover" priority />
          <div className="absolute inset-0 bg-gradient-to-t from-paper via-paper/40 to-transparent" />
        </div>
      )}

      <div className="px-4 sm:px-0 grid sm:grid-cols-[200px_1fr] gap-6 -mt-16 sm:-mt-24 relative">
        <div className="w-36 sm:w-full rounded-lg overflow-hidden shadow-lg border border-black/10 bg-white">
          {poster ? (
            <Image src={poster} alt={movie.title} width={342} height={513} className="w-full h-auto" />
          ) : (
            <div className="aspect-[2/3] flex items-center justify-center text-black/30 text-sm">No poster</div>
          )}
        </div>

        <div className="pt-2 sm:pt-24">
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">{movie.title}</h1>
          <p className="text-black/55 text-sm mt-1">
            {movie.releaseYear ?? "—"} · {languageName(movie.originalLanguage)}
            {movie.runtime ? ` · ${movie.runtime} min` : ""} · {movie.mediaType === "tv" ? "Series" : "Movie"}
          </p>
          {movie.genres && <p className="text-sm text-black/55 mt-1">{movie.genres}</p>}
          {movie.overview && <p className="mt-3 text-sm leading-relaxed max-w-2xl">{movie.overview}</p>}
        </div>
      </div>

      <div className="px-4 sm:px-0 grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section>
            <h2 className="font-medium mb-2">Trailer</h2>
            <Trailer trailerKey={movie.trailerKey} title={movie.title} />
          </section>

          <section>
            <h2 className="font-medium mb-2">Cast</h2>
            <CastList castJson={movie.cast} />
          </section>

          <section>
            <h2 className="font-medium mb-2">Reviews from the group</h2>
            <div className="space-y-3">
              <ReviewForm movieId={movie.id} existing={myReview ? { rating: myReview.rating, comment: myReview.comment } : null} />
              <ReviewsList reviews={otherReviews} />
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="font-medium mb-2">Where to stream</h2>
            <StreamingProviders streamingJson={movie.streamingJson} />
          </section>
        </div>
      </div>
    </div>
  );
}
