"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSession, signIn } from "next-auth/react";

export default function ReviewForm({
  movieId,
  existing,
}: {
  movieId: string;
  existing?: { rating: number; comment: string } | null;
}) {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [rating, setRating] = useState(existing?.rating ?? 5);
  const [comment, setComment] = useState(existing?.comment ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (status === "loading") return null;

  if (!session) {
    return (
      <div className="rounded-lg border border-black/10 bg-white p-4 text-sm">
        <p className="mb-2 text-black/60">Sign in to leave a review.</p>
        <button
          onClick={() => signIn("google")}
          className="rounded-full bg-ink text-paper px-4 py-1.5"
        >
          Sign in with Google
        </button>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/api/movies/${movieId}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Something went wrong");
      }
      setComment(comment); // keep value
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="rounded-lg border border-black/10 bg-white p-4 space-y-3">
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            onClick={() => setRating(n)}
            aria-label={`${n} star`}
            className={`text-2xl leading-none ${n <= rating ? "text-accent" : "text-black/20"}`}
          >
            ★
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        required
        rows={3}
        placeholder="What did you think?"
        className="w-full rounded-md border border-black/15 p-2 text-sm"
      />
      {error && <p className="text-sm text-accent">{error}</p>}
      <button
        type="submit"
        disabled={submitting}
        className="rounded-full bg-ink text-paper px-4 py-1.5 text-sm disabled:opacity-50"
      >
        {submitting ? "Saving..." : existing ? "Update review" : "Post review"}
      </button>
    </form>
  );
}
