// ----------------------------------------------------------------------------
// /proof: every project number on the site, and the file or section it comes
// from. The rows are the evidence rows in lib/claims.ts, where a source is a
// required field. The section on what can't be linked is written from
// app/cv/resume.ts.
// ----------------------------------------------------------------------------

import type { Metadata } from "next";
import type { CSSProperties } from "react";

import PageFooter from "@/components/PageFooter";
import PageTransition from "@/components/PageTransition";
import { CLAIMS, CONTACT, type ProofKind } from "@/lib/claims";
import { projectAccent } from "@/lib/projectColors";
import verification from "@/lib/verification.json";

export const metadata: Metadata = {
  title: "Where the numbers come from",
  description:
    "Every project number on this site with a link to the file, benchmark or README it comes from, and a plain note on the ones that can't be checked from outside.",
};

const KINDS: Record<ProofKind, { label: string; means: string }> = {
  measured: {
    label: "measured",
    means: "The repo has the benchmark, script or result file behind it.",
  },
  code: { label: "in the code", means: "You can read it straight from the source." },
  stated: {
    label: "stated",
    means: "It's written in the repo, but the raw data isn't there. Take it as my word.",
  },
};

const rows = CLAIMS.flatMap((c) => c.evidence);
const count = (kind: ProofKind) => rows.filter((r) => r.kind === kind).length;
const checks = Object.keys(verification.results).length;

const PRIVATE = [
  {
    what: "CharmLab research",
    detail:
      "The statistics on what LLM judges miss come from a manuscript that isn't published yet.",
  },
  {
    what: "T-Infosystem internship",
    detail:
      "The 400+ client sites and the evaluation suite going from 64% to 87% are from a company system.",
  },
  {
    what: "Grades, awards, certifications and campus jobs",
    detail: "They're on my CV. The records behind them aren't public.",
  },
];

export default function ProofPage() {
  return (
    <PageTransition>
      <main className="wrap">
        <header className="pt-[var(--sect-gap-1)]">
          <h1 className="city-type max-w-[14ch] text-[clamp(2.5rem,8vw,7rem)]">
            Where the numbers come from
          </h1>
          <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
            The {rows.length} project numbers behind the homepage and the CV, each with a link to
            where it comes from and a label for how much that source proves. The posts link to their
            own sources.
          </p>
        </header>

        <dl className="mt-12 grid gap-x-12 gap-y-6 border-t-2 border-ink pt-6 sm:grid-cols-3">
          {(Object.keys(KINDS) as ProofKind[]).map((k) => (
            <div key={k}>
              <dt className="head-type text-2xl">
                {count(k)} {KINDS[k].label}
              </dt>
              <dd className="mt-2 max-w-[40ch] leading-relaxed text-ink-soft">{KINDS[k].means}</dd>
            </div>
          ))}
        </dl>

        {CLAIMS.map((c) => (
          <section
            key={c.slug}
            id={c.slug}
            aria-labelledby={`${c.slug}-title`}
            className="proof-card mt-6 scroll-mt-24 first-of-type:mt-14 sm:mt-8"
            style={{ "--proj": projectAccent(c.slug) } as CSSProperties}
          >
            <div className="on-plate proof-plate">
              <h2 id={`${c.slug}-title`} className="city-type text-[clamp(1.75rem,2.6vw,2.5rem)]">
                {c.name}
              </h2>
              <p className="mt-4 max-w-[52ch] leading-relaxed text-ink-soft">{c.methodology}</p>
            </div>
            <ul className="px-5 py-2 sm:px-10 sm:py-4">
              {c.evidence.map((r) => (
                <li
                  key={r.metric}
                  className="grid gap-x-8 gap-y-2 border-t border-rule-soft py-5 first:border-t-0 sm:grid-cols-[minmax(0,12rem)_minmax(0,1fr)]"
                >
                  <p className="head-type text-2xl tabular-nums">{r.value}</p>
                  <div className="min-w-0">
                    <p className="font-bold text-ink">{r.metric}</p>
                    <p className="mt-1 max-w-[60ch] leading-relaxed text-ink-soft">{r.note}</p>
                    <p className="mt-2 flex flex-wrap items-baseline gap-x-3 text-[0.9375rem]">
                      <span className="text-muted">{KINDS[r.kind].label}:</span>
                      <a href={r.source.href} className="quiet-link min-w-0 break-words">
                        {r.source.label}
                      </a>
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}

        <div className="mt-[var(--sect-gap-2)] grid gap-x-16 gap-y-14 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]">
          <section aria-labelledby="demos-title">
            <h2 id="demos-title" className="head-type text-3xl sm:text-4xl">
              The demos
            </h2>
            <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-ink-soft">
              The {checks} demos on the homepage are checked before every build, and the build stops
              if one fails. Those checks cover the demos only. They don&apos;t re-run the benchmarks
              above. The script is{" "}
              <a
                href="https://github.com/pauti04/portfolio-v2/blob/main/scripts/verify.mjs"
                className="quiet-link"
              >
                scripts/verify.mjs
              </a>
              .
            </p>
          </section>

          <section aria-labelledby="private-title">
            <h2 id="private-title" className="head-type text-3xl sm:text-4xl">
              What I can&apos;t link to
            </h2>
            <dl className="mt-5">
              {PRIVATE.map((p) => (
                <div
                  key={p.what}
                  className="grid gap-x-8 gap-y-1 border-t border-rule py-4 sm:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"
                >
                  <dt className="font-bold text-ink">{p.what}</dt>
                  <dd className="max-w-[56ch] leading-relaxed text-ink-soft">{p.detail}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-ink-soft">
              If one of these matters to you, or if you think a number above is wrong, email{" "}
              <a href={`mailto:${CONTACT.email}`} className="quiet-link">
                {CONTACT.email}
              </a>
              .
            </p>
          </section>
        </div>

        <PageFooter />
      </main>
    </PageTransition>
  );
}
