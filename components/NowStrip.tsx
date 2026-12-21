// ----------------------------------------------------------------------------
// What I'm working on, under the opening. The lines come from lib/now.ts,
// except the last one, which is whatever post is newest in WRITING.
// ----------------------------------------------------------------------------

import Link from "next/link";
import type { ReactNode } from "react";

import { WRITING } from "@/lib/claims";
import { NOW } from "@/lib/now";

export default function NowStrip() {
  const post = WRITING[0];

  const rows: { label: string; body: ReactNode }[] = [
    ...NOW.items.map((i) => ({ label: i.label, body: i.text })),
    {
      label: "Latest post",
      body: (
        <Link href={post.href} className="quiet-link">
          {post.title}
        </Link>
      ),
    },
  ];

  return (
    <section aria-labelledby="now-title" className="wrap pt-14 sm:pt-20">
      <div className="grid gap-x-12 gap-y-8 border-t-2 border-ink pt-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,4fr)]">
        <div>
          <h2 id="now-title" className="head-type text-2xl">
            Now
          </h2>
          <p className="meta mt-1 text-[0.875rem] text-muted">
            <time dateTime={NOW.updated}>{NOW.updated}</time>
          </p>
        </div>
        <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-3">
          {rows.map((r) => (
            <div key={r.label} className="min-w-0">
              <dt className="font-bold text-ink">{r.label}</dt>
              <dd className="mt-1 max-w-[44ch] leading-relaxed text-ink-soft">{r.body}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
