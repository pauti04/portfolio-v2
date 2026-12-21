// ----------------------------------------------------------------------------
// All eight projects at a glance, each a link down to its demo. Names and
// one-liners come from lib/claims.ts through lib/journey.ts, in page order.
// ----------------------------------------------------------------------------

import type { CSSProperties } from "react";

import { claimBySlug, type CheckSlug } from "@/lib/claims";
import { taglineFor } from "@/lib/journey";
import { projectAccent } from "@/lib/projectColors";

// the claim for this one is a full sentence, too long for a list
const SHORT: Partial<Record<CheckSlug, string>> = {
  "chaincheck-action": "Checks a pull request's description against its diff.",
};

export default function ProjectIndex({ slugs }: { slugs: readonly CheckSlug[] }) {
  return (
    <nav aria-label="Projects" className="mt-10 sm:mt-14">
      <ul className="project-index">
        {slugs.map((slug) => (
          <li key={slug} style={{ "--proj": projectAccent(slug) } as CSSProperties}>
            <a href={`#stop-${slug}`}>
              <span aria-hidden="true" className="swatch" />
              <span className="font-bold text-ink">{claimBySlug(slug).name}</span>
              <span className="what">{SHORT[slug] ?? taglineFor(slug)}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
