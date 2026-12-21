"use client";

// ----------------------------------------------------------------------------
// The footer: when the page was built, how many checks pass in this tab, where
// the source is, and a list of whatever the visitor ran, with a plain-text copy.
// The dot only turns mint and pulses once something in this tab has actually
// run live.
// ----------------------------------------------------------------------------

import { useState } from "react";
import { useChecks } from "@/components/RunAllProvider";

const SOURCE = "https://github.com/pauti04/portfolio-v2";

export default function Colophon() {
  const { states, builtAt, passCount, total, observations, copySummary } = useChecks();
  const [copied, setCopied] = useState(false);
  const stamp = `${builtAt.replace("T", " ").slice(0, 16)} UTC`;

  // Live means live: something in this tab ran and came back mode "live".
  const live = Object.values(states).some((s) => s.ranByVisitor && s.result?.mode === "live");

  const copy = async () => {
    const ok = await copySummary();
    setCopied(ok);
    if (ok) setTimeout(() => setCopied(false), 2500);
  };

  return (
    <footer aria-label="colophon" className="demo-well">
      <div className="wrap meta py-12 text-[0.9375rem] leading-relaxed text-ink-soft sm:py-16">
        {/* what this visitor ran, once they have run something */}
        {observations.length > 0 && (
          <section aria-label="observations ledger" className="mb-10 border-b border-rule pb-10">
            <h2 className="eyebrow">What you ran</h2>
            <ol className="mono mt-4 space-y-1 text-[0.75rem]">
              {observations.map((o, i) => (
                <li key={i}>
                  <span className="text-muted">{o.time}</span> {o.chk} · {o.metric} ·{" "}
                  <span className="text-muted">{o.origin}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <div className="flex flex-wrap items-baseline justify-between gap-x-12 gap-y-4">
          <p>
            <span className="live-dot" data-mode={live ? "live" : "build"} aria-hidden="true" />
            Built <time dateTime={builtAt}>{stamp}</time>,{" "}
            <span className={`status-icon status-${passCount === total ? "pass" : "fail"}`}>
              {passCount}/{total} checks passing
            </span>
          </p>
          <p className="flex flex-wrap gap-x-8 gap-y-2">
            <a className="quiet-link" href={SOURCE}>
              Source for this site
            </a>
            <button type="button" onClick={copy} className="quiet-link cursor-pointer">
              {copied ? "Copied" : "Copy the check results"}
            </button>
          </p>
        </div>
      </div>
    </footer>
  );
}
