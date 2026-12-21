// ----------------------------------------------------------------------------
// The posts, newest first, as on the homepage and /writing. Each row lights up
// in the colour of the project it is about, and the whole row opens the post.
// Everything printed comes from WRITING in lib/claims.ts.
// ----------------------------------------------------------------------------

import Link from "next/link";
import type { CSSProperties } from "react";

import { TitleMorph } from "@/components/PageTransition";
import { WRITING } from "@/lib/claims";
import { projectAccent } from "@/lib/projectColors";

export default function PostList({
  heading: Heading,
  className = "",
}: {
  heading: "h2" | "h3";
  className?: string;
}) {
  return (
    <ol className={className}>
      {WRITING.map((post) => (
        <li
          key={post.slug}
          className="post-row grid gap-x-12 gap-y-3 border-t-2 border-ink py-7 sm:py-9 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
          style={{ "--proj": projectAccent(post.project) } as CSSProperties}
        >
          <Heading className="head-type text-[clamp(1.5rem,3vw,2.375rem)]">
            <TitleMorph slug={post.slug}>
              <Link href={post.href} className="block">
                {post.title}
              </Link>
            </TitleMorph>
          </Heading>
          <div>
            <p className="max-w-[56ch] leading-relaxed text-ink-soft">{post.summary}</p>
            <p className="meta mt-3 text-[0.9375rem] text-ink-soft">
              <time dateTime={post.date}>{post.date}</time>, {post.minutes} min read
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}
