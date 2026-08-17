import Image from "next/image";
import Link from "next/link";

interface Provider {
  name: string;
  logoPath: string | null;
}

interface Streaming {
  region: string;
  flatrate: Provider[];
  rent: Provider[];
  buy: Provider[];
}

// Map provider names to their streaming service URLs
const PROVIDER_URLS: Record<string, string> = {
  Netflix: "https://www.netflix.com/search",
  "Amazon Prime Video": "https://www.primevideo.com/search",
  "Amazon Video": "https://www.primevideo.com/search",
  "Apple TV": "https://tv.apple.com/search",
  "Apple TV Plus": "https://tv.apple.com/search",
  Hulu: "https://www.hulu.com/search",
  "Disney Plus": "https://www.disneyplus.com/search",
  "Disney+": "https://www.disneyplus.com/search",
  YouTube: "https://www.youtube.com",
  "YouTube Premium": "https://www.youtube.com",
  Plex: "https://www.plex.tv/browse",
  Spotify: "https://www.spotify.com",
};

function ProviderRow({ label, providers }: { label: string; providers: Provider[] }) {
  if (!providers.length) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs font-medium text-black/50 w-14">{label}</span>
      {providers.map((p) => {
        const url = PROVIDER_URLS[p.name] || `https://www.justwatch.com/search?query=${encodeURIComponent(p.name)}`;
        return (
          <a
            key={p.name}
            href={url}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white pl-1 pr-2.5 py-1 text-xs hover:bg-black/5 hover:border-black/20 transition-colors cursor-pointer"
            title={`Open ${p.name}`}
          >
            {p.logoPath && (
              <Image
                src={`https://image.tmdb.org/t/p/w45${p.logoPath}`}
                alt=""
                width={18}
                height={18}
                className="rounded"
              />
            )}
            {p.name}
          </a>
        );
      })}
    </div>
  );
}

export default function StreamingProviders({ streamingJson }: { streamingJson: string | null }) {
  if (!streamingJson) {
    return <p className="text-sm text-black/50">No streaming info found for this title yet.</p>;
  }

  let data: Streaming;
  try {
    data = JSON.parse(streamingJson);
  } catch {
    return null;
  }

  const hasAny = data.flatrate.length || data.rent.length || data.buy.length;
  if (!hasAny) {
    return <p className="text-sm text-black/50">No streaming info found for this title yet.</p>;
  }

  return (
    <div className="space-y-2">
      <ProviderRow label="Stream" providers={data.flatrate} />
      <ProviderRow label="Rent" providers={data.rent} />
      <ProviderRow label="Buy" providers={data.buy} />
      <p className="text-[11px] text-black/35">
        Streaming availability ({data.region}) from JustWatch, via TMDb.
      </p>
    </div>
  );
}
