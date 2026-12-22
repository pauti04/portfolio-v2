// ----------------------------------------------------------------------------
// One result from the project, drawn, beside its name on the three wide plates.
// Every mark has its label and its number next to it in text. The figures are
// the ones in lib/claims.ts and in the project's own post.
// ----------------------------------------------------------------------------

import type { CSSProperties, ReactNode } from "react";
import type { CheckSlug } from "@/lib/claims";

/** Three batches of five runs; a filled dot is a run the check caught. */
function Runs({ label, caught }: { label: string; caught: [number, number, number] }) {
  const total = caught[0] + caught[1] + caught[2];
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span aria-hidden="true" className="run-batches">
          {caught.map((c, batch) => (
            <span key={batch}>
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={i < c ? "run-dot is-caught" : "run-dot"} />
              ))}
            </span>
          ))}
        </span>
        <b>{total} of 15</b>
      </dd>
    </div>
  );
}

/** One amount on a scale from zero. */
function Amount({ label, share, shown }: { label: string; share: number; shown: string }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>
        <span aria-hidden="true" className="amount" style={{ "--share": share } as CSSProperties} />
        <b>{shown}</b>
      </dd>
    </div>
  );
}

function Picture({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) {
  return (
    <figure className="plate-picture">
      <figcaption className="font-bold text-ink">{title}</figcaption>
      <dl>{children}</dl>
      <p className="mt-4 text-[0.9375rem] leading-snug text-ink-soft">{note}</p>
    </figure>
  );
}

const PICTURES: Partial<Record<CheckSlug, ReactNode>> = {
  reflight: (
    <Picture
      title="Fifteen runs booked the wrong day. What noticed?"
      note="Each dot is a run. The judge got the same mistake in every batch, and caught fewer each time."
    >
      <Runs label="Checks on each tool" caught={[0, 0, 0]} />
      <Runs label="An LLM judge" caught={[5, 3, 1]} />
      <Runs label="A 15-line test on the recordings" caught={[5, 5, 5]} />
    </Picture>
  ),
  bourse: (
    <Picture
      title="Matching an order, and saving one to disk"
      note="To scale, the first bar would be too thin to see, so it's drawn one pixel wide."
    >
      <Amount label="Match two orders" share={424 / 3_400_000} shown="424 ns" />
      <Amount label="Save one to disk" share={1} shown="3.4 ms" />
    </Picture>
  ),
  costdna: (
    <Picture
      title="My best score on Azure, before and after I found the leak"
      note="The model had been looking up the answer. I published both numbers."
    >
      <Amount label="With the leaked column" share={0.97} shown="97%" />
      <Amount label="Without it" share={0.069} shown="6.9%" />
      <Amount label="Guessing at random" share={0.01} shown="1%" />
    </Picture>
  ),
};

export const pictureFor = (slug: CheckSlug): ReactNode => PICTURES[slug] ?? null;
