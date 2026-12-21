// The 404 page. On a static export this is written out as out/404.html, which
// GitHub Pages serves for every address that doesn't exist.

import Link from "next/link";

import { JOURNEY } from "@/lib/journey";

export default function NotFound() {
  return (
    <main className="wrap flex flex-1 flex-col justify-center py-20">
      <h1 className="city-type section-title">Not a stop</h1>
      <p className="mt-6 max-w-[44ch] text-xl leading-snug text-ink-soft">
        404. The line runs <span aria-hidden="true">{JOURNEY.route}</span>
        <span className="sr-only">{JOURNEY.routeSpoken}</span>, and this address isn&apos;t on it.
      </p>
      <nav aria-label="ways back" className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
        <Link href="/" className="btn">
          Go to the homepage
        </Link>
        <Link href="/writing" className="quiet-link">
          Writing
        </Link>
        <Link href="/cv" className="quiet-link">
          CV
        </Link>
      </nav>
    </main>
  );
}
