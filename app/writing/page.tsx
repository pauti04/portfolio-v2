// ----------------------------------------------------------------------------
// /writing. Titles, dates and summaries come from WRITING in lib/claims.ts.
// ----------------------------------------------------------------------------

import type { Metadata } from "next";

import PageFooter from "@/components/PageFooter";
import PageTransition from "@/components/PageTransition";
import PostList from "@/components/writing/PostList";

export const metadata: Metadata = {
  title: "Writing, Parth Auti",
  description:
    "Working notes from Parth Auti on AI reliability, applied ML and networking, with links to the code and data behind each number.",
};

export default function WritingIndex() {
  return (
    <PageTransition>
      <main className="wrap">
        <header className="pt-[var(--sect-gap-1)]">
          <h1 className="city-type section-title">Writing</h1>
          <p className="mt-6 max-w-[54ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
            Short write-ups on things I built and what I got wrong along the way. The numbers come
            from the repos, and each post links to where.
          </p>
        </header>
        <PostList className="mt-[var(--sect-gap-1)]" heading="h2" />
        <PageFooter />
      </main>
    </PageTransition>
  );
}
