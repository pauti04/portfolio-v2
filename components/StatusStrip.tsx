"use client";

// ----------------------------------------------------------------------------
// One line in the opening: how many of the demos passed their checks, and when.
// The count comes from the same state as the run buttons, so it moves if a
// visitor runs one. The glyph is drawn by .status-icon, so it isn't colour-only.
// ----------------------------------------------------------------------------

import { useChecks } from "@/components/RunAllProvider";
import { dayOf } from "@/lib/dates";

export default function StatusStrip({ className = "" }: { className?: string }) {
  const { builtAt, passCount, total, runningAll } = useChecks();
  const state = runningAll ? "running" : passCount === total ? "pass" : "fail";

  return (
    <p className={`meta text-[0.9375rem] text-ink-soft ${className}`}>
      <span className={`status-icon status-${state}`}>
        {passCount} of {total} demos passing
      </span>
      , checked <time dateTime={builtAt}>{dayOf(builtAt)}</time>
    </p>
  );
}
