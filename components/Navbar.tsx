"use client";

import Link from "next/link";
import { signIn, signOut, useSession } from "next-auth/react";

export default function Navbar() {
  const { data: session, status } = useSession();

  return (
    <header className="border-b border-black/10 bg-paper/95 backdrop-blur sticky top-0 z-20">
      <div className="mx-auto max-w-6xl px-4 py-3 flex items-center justify-between gap-4">
        <Link href="/" className="font-semibold text-lg tracking-tight">
          🎬 Movie Club
        </Link>

        <nav className="flex items-center gap-4 text-sm">
          <Link href="/" className="hover:text-accent transition-colors">
            Browse
          </Link>
          <Link href="/add" className="hover:text-accent transition-colors">
            Add a movie
          </Link>

          {status === "loading" ? null : session ? (
            <div className="flex items-center gap-3">
              <span className="text-black/60 hidden sm:inline">
                {session.user?.name?.split(" ")[0]}
              </span>
              <button
                onClick={() => signOut()}
                className="rounded-full border border-black/15 px-3 py-1 hover:bg-black/5 transition-colors"
              >
                Sign out
              </button>
            </div>
          ) : (
            <button
              onClick={() => signIn("google")}
              className="rounded-full bg-ink text-paper px-3 py-1 hover:opacity-90 transition-opacity"
            >
              Sign in
            </button>
          )}
        </nav>
      </div>
    </header>
  );
}
