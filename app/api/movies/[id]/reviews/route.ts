import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

// POST /api/movies/:id/reviews  { rating: 1-5, comment: string }
// Creates or updates the signed-in user's review for this movie.
export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getServerSession(authOptions);
  const userId = (session?.user as { id?: string } | undefined)?.id;
  if (!userId) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  const rating = Number(body?.rating);
  const comment = String(body?.comment ?? "").trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "rating must be an integer 1-5" }, { status: 400 });
  }
  if (!comment) {
    return NextResponse.json({ error: "comment is required" }, { status: 400 });
  }

  const movie = await prisma.movie.findUnique({ where: { id: params.id } });
  if (!movie) {
    return NextResponse.json({ error: "Movie not found" }, { status: 404 });
  }

  const review = await prisma.review.upsert({
    where: { movieId_userId: { movieId: movie.id, userId } },
    update: { rating, comment },
    create: { movieId: movie.id, userId, rating, comment },
    include: { user: { select: { name: true, image: true } } },
  });

  return NextResponse.json({ review });
}
