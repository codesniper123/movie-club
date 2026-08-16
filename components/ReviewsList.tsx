interface ReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string | Date;
  user: { name: string | null; image: string | null };
}

export default function ReviewsList({ reviews }: { reviews: ReviewItem[] }) {
  if (!reviews.length) {
    return <p className="text-sm text-black/50">No reviews yet — be the first from the group.</p>;
  }

  return (
    <div className="space-y-3">
      {reviews.map((r) => (
        <div key={r.id} className="rounded-lg border border-black/10 bg-white p-4">
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm">{r.user.name ?? "Friend"}</span>
            <span className="text-accent text-sm">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
          </div>
          <p className="mt-1 text-sm text-black/75">{r.comment}</p>
        </div>
      ))}
    </div>
  );
}
