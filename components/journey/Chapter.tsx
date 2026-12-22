// ----------------------------------------------------------------------------
// A chapter opener: the city in display type, where and when, the distance
// marker, and the life that happened there — each milestone entering on the
// line as the reader reaches it. Projects built in this chapter are passed in
// as children so they sit inside the chapter, not beside it.
// ----------------------------------------------------------------------------

import type { ReactNode } from "react";
import Enter from "./Enter";
import Milestone from "./Milestone";
import type { Chapter as ChapterData } from "@/lib/journey";

export default function Chapter({
  chapter,
  children,
}: {
  chapter: ChapterData;
  children?: ReactNode;
}) {
  const titleId = `chapter-${chapter.id}-city`;

  return (
    <section
      id={`chapter-${chapter.id}`}
      aria-labelledby={titleId}
      className="scroll-mt-24 py-10 sm:py-20"
    >
      <Enter className="on-rail on-rail-city" style={{ "--node-top": "0.35em" }}>
        <p className="meta text-ink-soft">
          {chapter.dates}, {chapter.marker}
        </p>
        <h2 id={titleId} className="city-type mt-3 text-[clamp(2.5rem,12.8vw,6rem)] lg:text-[clamp(5.5rem,8.2vw,8rem)]">
          {chapter.city}
        </h2>
        <p className="mt-5 max-w-[42ch] text-xl leading-snug text-ink">
          {chapter.region}. {chapter.standfirst}
        </p>
      </Enter>

      <ul className="mt-9 grid max-w-[44rem] gap-y-6 sm:mt-14 sm:gap-y-9">
        {chapter.milestones.map((m, i) => (
          <Milestone key={m.id} item={m} delay={Math.min(i, 3) * 0.06} />
        ))}
      </ul>

      {children && (
        <div className="mt-16 space-y-16 sm:mt-20 sm:space-y-20">{children}</div>
      )}
    </section>
  );
}
