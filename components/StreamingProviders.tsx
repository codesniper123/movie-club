import Image from "next/image";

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

function ProviderRow({ label, providers }: { label: string; providers: Provider[] }) {
  if (!providers.length) return null;
  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="text-xs font-medium text-black/50 w-14">{label}</span>
      {providers.map((p) => (
        <span
          key={p.name}
          className="flex items-center gap-1.5 rounded-full border border-black/10 bg-white pl-1 pr-2.5 py-1 text-xs"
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
        </span>
      ))}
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
