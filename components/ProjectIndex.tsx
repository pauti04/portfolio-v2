// ----------------------------------------------------------------------------
// All eight projects at a glance, each a link down to its demo. Slugs and names
// come from lib/claims.ts, in page order.
// ----------------------------------------------------------------------------

import type { CSSProperties } from "react";

import { claimBySlug, type CheckSlug } from "@/lib/claims";
import { projectAccent } from "@/lib/projectColors";

/** One short line each. The plate below it says more. */
const WHAT: Record<CheckSlug, string> = {
  reflight: "Records an AI agent's run so you can replay it.",
  chaincheck: "Finds the made-up sentence in a model's answer.",
  "chaincheck-action": "Checks a pull request's description against its diff.",
  bourse: "Matches buy and sell orders, in Rust.",
  netpulse: "Watches internet routing for leaks and hijacks.",
  costdna: "Works out which team owns a cloud machine.",
  dispatch: "Writes a morning brief for developers.",
  rasoibot: "Finds a recipe for what's in your kitchen.",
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
              <span className="what">{WHAT[slug]}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
