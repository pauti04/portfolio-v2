// ----------------------------------------------------------------------------
// One plate colour per project. It is used at full strength behind navy text
// (.on-plate) and as the live colour on the dark demo screens (.demo-well), so
// every value has to work with navy on it and on navy. Presentation only: no
// number or word on the site is read from here.
//
// ChainCheck and its Action share a colour because they share a core. Dispatch
// is newsprint because it is a newspaper.
// ----------------------------------------------------------------------------

import type { CheckSlug } from "@/lib/claims";

export const PROJECT_ACCENT: Record<CheckSlug, string> = {
  reflight: "#B7A6FF",
  chaincheck: "#FFD23F",
  "chaincheck-action": "#FFD23F",
  bourse: "#FF9FCD",
  netpulse: "#45DAC2",
  costdna: "#7ADF8D",
  dispatch: "#FFF0C4",
  rasoibot: "#CBEB55",
};

/** The colour for a project, as a CSS colour string. */
export function projectAccent(slug: CheckSlug): string {
  return PROJECT_ACCENT[slug];
}
