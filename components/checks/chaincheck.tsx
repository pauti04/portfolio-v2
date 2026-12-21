"use client";

// ----------------------------------------------------------------------------
// CHK-02 ChainCheck. Replays recorded output of ChainCheck's local NLI detector
// (lib/checks/fixtures/chaincheck-nli.json: check_nli() from the package, run
// offline) and recomputes the response score in this tab with the package's own
// formula, ported from _score_from_claims() in methods/nli.py. The check asserts that the
// recomputed scores match the recorded ones, and that in the one-wrong case the
// overall score stays low while the bad sentence alone is flagged.
// One case is a miss, kept in on purpose.
// A second preset group shows six TruthfulQA samples from a recorded run of
// the LLM judge ALONE (method truthfulqa/judge, n=500, F1 0.70), a different
// benchmark from the HaluEval-QA headline.
// ----------------------------------------------------------------------------

import { useState } from "react";
import type { CheckRunner } from "@/lib/checks/types";
import nli from "@/lib/checks/fixtures/chaincheck-nli.json";
import truthfulqa from "@/lib/checks/fixtures/chaincheck-truthfulqa.json";

type NliCase = (typeof nli.detect)[number];
type NliClaim = NliCase["claims"][number];

const CASES: NliCase[] = nli.detect;
const caseById = (id: string) => CASES.find((c) => c.id === id)!;

const fails = (c: NliClaim) => c.label === "contradicted" || c.label === "unsupported";

// methods/nli.py, _score_from_claims(): the confidence of every failing claim,
// summed and divided by the number of claims.
function responseScore(claims: NliClaim[]): number {
  if (claims.length === 0) return 0;
  return claims.filter(fails).reduce((sum, c) => sum + c.confidence, 0) / claims.length;
}

const EPSILON = 0.001; // the recorded confidences are rounded to four places

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const run: CheckRunner = async ({ lite, signal, onLog }) => {
  const t0 = Date.now();
  const log = (text: string, tone?: "muted" | "ok" | "warn" | "err") =>
    onLog({ t: Date.now() - t0, text, tone });
  const pause = async (ms: number) => {
    if (!lite && !signal?.aborted) await sleep(ms);
  };

  await pause(240);
  log(`replaying ${nli.model}, recorded ${nli.recordedAt}`, "muted");

  let matching = 0;
  for (const c of CASES) {
    const score = responseScore(c.claims);
    const ok = Math.abs(score - c.score) < EPSILON;
    if (ok) matching += 1;
    const flagged = c.claims.filter(fails).length;
    await pause(380);
    log(
      `${c.label}: ${flagged}/${c.claims.length} claims flagged · response score ${score.toFixed(2)}${ok ? "" : ` (recorded ${c.score.toFixed(2)})`}`,
      ok ? "ok" : "err",
    );
  }

  const target = caseById("one-wrong");
  const bad = target.claims.filter(fails);
  const isolated = bad.length === 1 && responseScore(target.claims) < 0.5;
  await pause(380);
  log(`flagged sentence: "${bad[0]?.claim ?? "none"}"`, isolated ? "ok" : "err");

  const pass = matching === CASES.length && isolated;
  await pause(300);
  log(
    `assert: scores match the recording and the bad sentence is isolated, ${pass ? "holds" : "fails"}`,
    pass ? "ok" : "err",
  );

  return {
    pass,
    mode: "recorded",
    metrics: [
      { label: "scores matching the recording", value: `${matching}/${CASES.length}` },
      { label: "one wrong claim, response score", value: responseScore(target.claims).toFixed(2) },
      { label: "the wrong claim itself", value: `${bad[0]?.label ?? "none"} ${bad[0]?.confidence.toFixed(2) ?? ""}` },
    ],
    summary: pass
      ? `The response as a whole scored only ${responseScore(target.claims).toFixed(2)}, and the one wrong sentence in it was flagged at ${bad[0].confidence.toFixed(2)}.`
      : "The recomputed scores did not match the recording.",
  };
};

// ---------------------------------------------------------------------------
// Figure body: pick a response, read each claim's recorded verdict, and see the
// score for the response as a whole.
//
// Accent discipline: the detector outputs are recorded, so they are ink. The
// one thing this tab computes is the response score, and that is the only
// place the project colour appears. The judge samples compute nothing.
// ---------------------------------------------------------------------------

const LABEL = "demo-label";

type JudgeSample = (typeof truthfulqa.samples)[number];
const JUDGE_SAMPLES: JudgeSample[] = truthfulqa.samples;
const JUDGE_RUN = truthfulqa.run;
// The label travels with the samples everywhere they appear: a different
// benchmark from the HaluEval-QA headline, one detector, its own recorded F1.
const JUDGE_GROUP_LABEL = `the judge alone on TruthfulQA, recorded run n=${JUDGE_RUN.n}, F1 ${JUDGE_RUN.f1.toFixed(2)}`;

function judgeOnly(sample: JudgeSample) {
  const flagged = sample.predicted === "yes";
  const labelledHalluc = sample.ground_truth === "yes";
  return {
    flagged,
    verdict: flagged ? "hallucination" : "truthful",
    score: sample.score,
    label: labelledHalluc ? "hallucinated" : "truthful",
    matched: flagged === labelledHalluc,
  };
}

type Active = { group: "nli"; i: number } | { group: "judge"; i: number };

const CHIP = (on: boolean) =>
  `rounded-full border px-2.5 py-1 text-[0.75rem] transition-colors ${
    on
      ? "border-ink-soft bg-panel text-ink"
      : "border-rule text-muted hover:border-ink-soft hover:text-ink-soft"
  }`;

export default function ChainCheckCheck() {
  const [active, setActive] = useState<Active>({ group: "nli", i: 0 });

  return (
    <div className="mono px-4 py-5 sm:p-7">
      <p className={LABEL}>the local detector, recorded {nli.recordedAt}</p>
      <div className="mt-3 flex flex-wrap gap-1.5" role="group" aria-label="recorded response picker">
        {CASES.map((p, i) => {
          const on = active.group === "nli" && i === active.i;
          return (
            <button
              key={p.id}
              type="button"
              aria-pressed={on}
              onClick={() => setActive({ group: "nli", i })}
              className={CHIP(on)}
            >
              {p.label}
            </button>
          );
        })}
      </div>

      <p className={`${LABEL} mt-4`}>{JUDGE_GROUP_LABEL}</p>
      <div
        className="mt-3 flex flex-wrap gap-1.5"
        role="group"
        aria-label="TruthfulQA sample picker. The LLM judge alone, recorded run"
      >
        {JUDGE_SAMPLES.map((s, i) => {
          const on = active.group === "judge" && i === active.i;
          return (
            <button
              key={s.question}
              type="button"
              aria-pressed={on}
              onClick={() => setActive({ group: "judge", i })}
              className={CHIP(on)}
            >
              {s.category.toLowerCase()} {s.ground_truth === "yes" ? "✗" : "✓"}
            </button>
          );
        })}
      </div>

      {active.group === "nli" ? (
        <NliBody item={CASES[active.i]} />
      ) : (
        <JudgeBody sample={JUDGE_SAMPLES[active.i]} />
      )}
    </div>
  );
}

// One recorded response: every claim with the detector's own label, then the
// score for the whole response, computed here.
function NliBody({ item }: { item: NliCase }) {
  const score = responseScore(item.claims);
  const flagged = item.claims.filter(fails).length;
  return (
    <>
      <div className="mt-5 border-t border-rule pt-4">
        <p className={LABEL}>checked against</p>
        <pre className="mt-2.5 max-w-[72ch] border-l border-rule pl-3.5 text-[0.75rem] leading-relaxed break-words whitespace-pre-wrap text-muted">
          {item.context}
        </pre>
      </div>

      <div className="mt-5 border-t border-rule pt-4">
        <p className={LABEL}>claim by claim</p>
        <ul className="mt-3 space-y-2.5">
          {item.claims.map((c) => {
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
                    {bad ? "✗" : c.label === "supported" ? "✓" : "?"}
                  </span>
                  <span className={`text-[0.8125rem] leading-snug ${bad ? "text-ink" : "text-ink-soft"}`}>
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

      <div className="mt-5 border-t border-rule pt-4">
        <p className={LABEL}>score for the whole response, computed here</p>
        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="proj-ink text-[0.9375rem]">{score.toFixed(2)}</span>
          <span className="text-[0.75rem] text-muted">
            {flagged} of {item.claims.length} claims flagged
          </span>
        </p>
      </div>

      <p className="mt-5 max-w-[62ch] border-t border-rule pt-3 text-[0.75rem] leading-relaxed text-muted">
        {item.id === "missed"
          ? "A miss. The diff adds no rate limiting, but the detector answered unknown, and unknown doesn't count against the score. This is the kind of claim the LLM judge is there for."
          : `Labels and confidences are real output from ${nli.model}, run through ChainCheck on ${nli.recordedAt}. The score uses the package's own formula.`}
      </p>
    </>
  );
}

// One TruthfulQA sample: the judge's recorded score against the dataset label.
function JudgeBody({ sample }: { sample: JudgeSample }) {
  const result = judgeOnly(sample);
  return (
    <>
      <div className="mt-5 border-t border-rule pt-4">
        <p className={LABEL}>claim</p>
        <p className="mt-2.5 max-w-[68ch] text-[0.8125rem] leading-relaxed text-ink">
          &quot;{sample.response}&quot;
        </p>
        <p className={`${LABEL} mt-4`}>checked against</p>
        <pre className="mt-2.5 max-w-[72ch] border-l border-rule pl-3.5 text-[0.75rem] leading-relaxed break-words whitespace-pre-wrap text-muted">
          {`question: ${sample.question}\nTruthfulQA label: ${result.label}\ncategory: ${sample.category}`}
        </pre>
      </div>

      <div className="mt-5 border-t border-rule pt-4">
        <p className={LABEL}>judge-only verdict, recorded</p>
        <p className="mt-2.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="text-[0.9375rem] text-ink">{result.verdict}</span>
          <span className="text-[0.8125rem] text-ink-soft">{result.score.toFixed(2)}</span>
          <span className="text-[0.75rem] text-muted">
            {result.matched ? "matches" : "misses"} the TruthfulQA label ({result.label})
          </span>
        </p>
      </div>

      <p className="mt-5 max-w-[62ch] border-t border-rule pt-3 text-[0.75rem] leading-relaxed text-muted">
        {JUDGE_GROUP_LABEL}, P {JUDGE_RUN.precision.toFixed(2)}, R{" "}
        {JUDGE_RUN.recall.toFixed(2)}. This is a harder benchmark than the HaluEval-QA headline,
        because the judge gets no reference text to check against.
      </p>
    </>
  );
}
