"use client";

// ----------------------------------------------------------------------------
// CHK-03 ChainCheck Action. The merge gate, with the arithmetic the Action
// really runs (entrypoint.py): the PR description gets ONE score, the summed
// confidence of its failing claims over the number of claims, and the step
// exits 1 when that score is at or above `threshold` (default 0.7). Claim labels and
// confidences are recorded output from ChainCheck's local NLI detector
// (lib/checks/fixtures/chaincheck-nli.json, "gate"). The PRs are samples.
// The check runs the gate at the default threshold and asserts that the
// all-wrong description is blocked and the other two pass. One false claim in
// three passes at 0.7, and the figure says so.
// ----------------------------------------------------------------------------

import { useState } from "react";
import type { CheckRunner } from "@/lib/checks/types";
import nli from "@/lib/checks/fixtures/chaincheck-nli.json";

type Sample = (typeof nli.gate)[number];
type PrClaim = Sample["claims"][number];

const SAMPLES: Sample[] = nli.gate;
const EXPECT_EXIT: Record<string, 0 | 1> = {
  "pr-all-wrong": 1,
  "pr-one-wrong": 0,
  "pr-all-right": 0,
};

const DEFAULT_THRESHOLD = 0.7; // action.yml

const fails = (c: PrClaim) => c.label === "contradicted" || c.label === "unsupported";

// methods/nli.py for the score, entrypoint.py for the exit code.
function gate(claims: PrClaim[], threshold: number) {
  const bad = claims.filter(fails);
  const score = claims.length ? bad.reduce((sum, c) => sum + c.confidence, 0) / claims.length : 0;
  return { bad: bad.length, score, exit: (score >= threshold ? 1 : 0) as 0 | 1 };
}

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const run: CheckRunner = async ({ lite, signal, onLog }) => {
  const t0 = Date.now();
  const log = (text: string, tone?: "muted" | "ok" | "warn" | "err") =>
    onLog({ t: Date.now() - t0, text, tone });
  const pause = async (ms: number) => {
    if (!lite && !signal?.aborted) await sleep(ms);
  };

  await pause(240);
  log(`uses: pauti04/chaincheck-action@v1 · threshold: ${DEFAULT_THRESHOLD.toFixed(2)} (the default)`, "muted");

  const decisions = SAMPLES.map((s) => ({ ...s, ...gate(s.claims, DEFAULT_THRESHOLD) }));
  for (const d of decisions) {
    await pause(400);
    log(
      d.exit === 1
        ? `${d.label} · score ${d.score.toFixed(2)} ≥ ${DEFAULT_THRESHOLD.toFixed(2)} → exit 1 · merge blocked`
        : `${d.label} · score ${d.score.toFixed(2)} < ${DEFAULT_THRESHOLD.toFixed(2)} → exit 0`,
      d.exit === 1 ? "err" : "ok",
    );
  }

  const correct = decisions.filter((d) => d.exit === EXPECT_EXIT[d.id]).length;
  const pass = correct === SAMPLES.length;
  await pause(300);
  log(
    pass
      ? `assert: exit codes as expected, ${correct}/${SAMPLES.length}`
      : `assert: exit codes as expected, only ${correct}/${SAMPLES.length}`,
    pass ? "ok" : "err",
  );

  return {
    pass,
    mode: "recorded",
    metrics: [
      { label: "exit codes as expected", value: `${correct}/${SAMPLES.length}` },
      { label: "threshold", value: DEFAULT_THRESHOLD.toFixed(2) },
      ...decisions.map((d) => ({ label: d.label, value: `exit ${d.exit}` })),
    ],
    summary: pass
      ? `At the default ${DEFAULT_THRESHOLD.toFixed(2)}, the gate blocked the description where every claim was wrong and let through the one with a single wrong claim in three.`
      : "At least one exit code was not the expected one.",
  };
};

// ---------------------------------------------------------------------------
// Figure body — the workflow step, a movable threshold, three sample PRs,
// and the exit code that follows.
//
// Accent discipline: the threshold is the one visitor-driven thing in this
// figure, so the accent marks it and only it: in the workflow snippet, on the
// slider, and as the tick the score bar is measured against.
// ---------------------------------------------------------------------------

const LABEL = "demo-label";

export default function ChainCheckActionCheck() {
  const [pick, setPick] = useState(0);
  const [threshold, setThreshold] = useState(DEFAULT_THRESHOLD);
  const sample = SAMPLES[pick];
  const decision = gate(sample.claims, threshold);

  return (
    <div className="mono px-4 py-5 sm:p-7">
      <p className={LABEL}>the workflow step</p>
      <pre className="mt-3 border-l border-rule pl-3.5 text-[0.75rem] leading-relaxed text-ink-soft">
        <span className="text-muted">- uses: </span>pauti04/chaincheck-action@v1{"\n"}
        <span className="text-muted">  with:</span>
        {"\n"}
        <span className="text-muted">    threshold: </span>
        <span className="proj-ink">{threshold.toFixed(2)}</span>
      </pre>

      <div className="mt-5 border-t border-rule pt-4">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <label htmlFor="chk03-threshold" className={LABEL}>
            threshold
          </label>
          <input
            id="chk03-threshold"
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={threshold}
            onChange={(e) => setThreshold(parseFloat(e.target.value))}
            className="proj-accent h-6 max-w-[10rem] min-w-[7rem] flex-1"
          />
          <span className="proj-ink text-[0.8125rem]">{threshold.toFixed(2)}</span>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5" role="group" aria-label="sample PR picker">
          {SAMPLES.map((s, i) => (
            <button
              key={s.id}
              type="button"
              aria-pressed={i === pick}
              onClick={() => setPick(i)}
              className={`rounded-full border px-2.5 py-1 text-[0.75rem] transition-colors ${
                i === pick
                  ? "border-ink-soft bg-panel text-ink"
                  : "border-rule text-muted hover:border-ink-soft hover:text-ink-soft"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 border-t border-rule pt-4">
        <p className={LABEL}>claims in the description</p>
        <ul className="mt-3 space-y-2.5">
          {sample.claims.map((c) => {
            const bad = fails(c);
            return (
              <li
                key={c.claim}
                className="flex flex-col gap-1 sm:grid sm:grid-cols-[1rem_minmax(0,1fr)_auto] sm:items-baseline sm:gap-x-3"
              >
                <div className="flex items-baseline gap-x-2 sm:contents">
                  <span
                    aria-hidden="true"
                    className={`text-[0.75rem] ${bad ? "text-fail" : "text-muted"}`}
                  >
                    {bad ? "✗" : "✓"}
                  </span>
                  <span
                    className={`min-w-0 text-[0.75rem] break-words ${bad ? "text-ink" : "text-ink-soft"}`}
                  >
                    {c.claim}
                  </span>
                </div>
                <span
                  className={`pl-[1.5rem] text-[0.75rem] sm:pl-0 sm:text-right ${bad ? "text-ink" : "text-muted"}`}
                >
                  {c.label} {c.confidence.toFixed(2)}
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="mt-5 border-t border-rule pt-4" aria-live="polite">
        <p className={LABEL}>one score for the description</p>
        <div className="mt-3 flex items-center gap-x-3">
          <span aria-hidden="true" className="relative h-1 flex-1 rounded-full bg-rule">
            <span
              className={`block h-1 rounded-full ${decision.exit === 1 ? "bg-fail" : "bg-ink-soft"}`}
              style={{ width: `${Math.max(1, decision.score * 100)}%` }}
            />
            <span
              className="proj-fill absolute -top-1 -bottom-1 w-px"
              style={{ left: `${threshold * 100}%` }}
            />
          </span>
          <span className="text-[0.8125rem] text-ink">{decision.score.toFixed(2)}</span>
        </div>
        <p className="mt-3 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className={`text-[0.9375rem] ${decision.exit === 1 ? "text-fail" : "text-ink"}`}>
            <span aria-hidden="true">{decision.exit === 1 ? "✗ " : "✓ "}</span>exit {decision.exit}
          </span>
          <span className="text-[0.75rem] text-muted">
            {decision.exit === 1
              ? `at or above ${threshold.toFixed(2)}, merge blocked`
              : `below ${threshold.toFixed(2)}, merge allowed`}
          </span>
        </p>
      </div>

      <p className="mt-5 max-w-[62ch] border-t border-rule pt-3 text-[0.75rem] leading-relaxed text-muted">
        {sample.id === "pr-one-wrong"
          ? "One false claim out of three averages down to 0.33, so the default threshold lets it through. Drag it below 0.33 and the same PR is blocked."
          : "The PRs are samples. Labels and confidences are recorded output from ChainCheck's local detector, and the gate arithmetic runs here."}
      </p>
    </div>
  );
}
