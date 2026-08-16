import Image from "next/image";
import { posterUrl } from "@/lib/tmdb";

interface CastMember {
  name: string;
  character: string;
  profilePath: string | null;
}

export function CastList({ castJson }: { castJson: string | null }) {
  if (!castJson) return null;
  let cast: CastMember[] = [];
  try {
    cast = JSON.parse(castJson);
  } catch {
    return null;
  }
  if (!cast.length) return null;

  return (
    <div className="flex gap-3 overflow-x-auto pb-2">
      {cast.map((c) => (
        <div key={c.name + c.character} className="flex-shrink-0 w-20 text-center">
          <div className="relative w-20 h-20 rounded-full overflow-hidden bg-black/5 mb-1.5">
            {c.profilePath ? (
              <Image src={posterUrl(c.profilePath, "w185") ?? ""} alt={c.name} fill className="object-cover" />
            ) : (
              <div className="flex h-full items-center justify-center text-lg text-black/30">?</div>
            )}
          </div>
          <p className="text-xs font-medium leading-tight line-clamp-1">{c.name}</p>
          <p className="text-[11px] text-black/50 leading-tight line-clamp-1">{c.character}</p>
        </div>
      ))}
    </div>
  );
}

export function Trailer({ trailerKey, title }: { trailerKey: string | null; title: string }) {
  if (!trailerKey) return <p className="text-sm text-black/50">No trailer found for this title.</p>;
  return (
    <div className="aspect-video w-full rounded-lg overflow-hidden bg-black">
      <iframe
        src={`https://www.youtube.com/embed/${trailerKey}`}
        title={`${title} trailer`}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="w-full h-full"
      />
    </div>
  );
}
