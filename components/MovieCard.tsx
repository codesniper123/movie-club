import Image from "next/image";
import Link from "next/link";
import { posterUrl } from "@/lib/tmdb";
import { languageName } from "@/lib/languages";

export interface MovieCardData {
  id: string;
  title: string;
  posterPath: string | null;
  releaseYear: number | null;
  genres: string | null;
  originalLanguage: string | null;
  avgRating: number | null;
  reviewCount: number;
}

export default function MovieCard({ movie }: { movie: MovieCardData }) {
  const poster = posterUrl(movie.posterPath, "w342");

  return (
    <Link
      href={`/movie/${movie.id}`}
      className="group block rounded-xl overflow-hidden border border-black/10 bg-white hover:shadow-lg transition-shadow"
    >
      <div className="relative aspect-[2/3] bg-black/5">
        {poster ? (
          <Image
            src={poster}
            alt={movie.title}
            fill
            sizes="(max-width: 768px) 45vw, 200px"
            className="object-cover group-hover:scale-[1.02] transition-transform"
          />
        ) : (
          <div className="flex h-full items-center justify-center text-black/30 text-sm px-2 text-center">
            No poster available
          </div>
        )}
        {movie.avgRating != null && (
          <div className="absolute top-2 right-2 rounded-full bg-black/75 text-white text-xs font-medium px-2 py-1">
            ★ {movie.avgRating.toFixed(1)}
          </div>
        )}
      </div>
      <div className="p-3">
        <h3 className="font-medium leading-snug line-clamp-2">{movie.title}</h3>
        <p className="mt-1 text-xs text-black/55">
          {movie.releaseYear ?? "—"} · {languageName(movie.originalLanguage)}
        </p>
        {movie.genres && (
          <p className="mt-1 text-xs text-black/45 line-clamp-1">{movie.genres}</p>
        )}
        <p className="mt-1 text-xs text-black/45">
          {movie.reviewCount} {movie.reviewCount === 1 ? "review" : "reviews"}
        </p>
      </div>
    </Link>
  );
}
