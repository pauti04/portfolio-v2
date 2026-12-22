import { WRITING } from "@/lib/claims";
import { CARD_SIZE, postCard } from "@/lib/postCard";

const SLUG = "chaincheck-nli-prefilter";

// `output: "export"` requires the route to say so.
export const dynamic = "force-static";
export const alt = WRITING.find((w) => w.slug === SLUG)!.title;
export const size = CARD_SIZE;
export const contentType = "image/png";

export default function Image() {
  return postCard(SLUG);
}
