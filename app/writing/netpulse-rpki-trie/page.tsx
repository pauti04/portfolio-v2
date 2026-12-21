// The NetPulse post used to live here, under a title that credited a patricia
// trie the project never had. The corrected post is at netpulse-rpki-lookup.
// This is a static export with no server to redirect, so the old address stays
// up and forwards, because it has been shared.

import type { Metadata } from "next";
import Link from "next/link";

const TARGET = "/writing/netpulse-rpki-lookup/";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const metadata: Metadata = {
  title: "This post has moved",
  description: "The NetPulse RPKI post was corrected and has a new address.",
  alternates: { canonical: TARGET },
  robots: { index: false, follow: true },
};

export default function Moved() {
  return (
    <main className="wrap py-24">
      <meta httpEquiv="refresh" content={`0;url=${BASE}${TARGET}`} />
      <h1 className="city-type text-[clamp(2rem,6vw,3rem)]">This post has moved</h1>
      <p className="mt-6 text-lg leading-relaxed text-ink-soft">
        It was corrected and renamed.{" "}
        <Link href={TARGET} className="quiet-link">
          Read the current version
        </Link>
        .
      </p>
    </main>
  );
}
