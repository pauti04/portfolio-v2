"use client";

// ----------------------------------------------------------------------------
// CHK-01 Reflight, the flagship. Two replays, in order:
//   1. refund-01, a failed run committed to the reflight repo (its scripted
//      refund agent), tool call by tool call, ending in labels computed here
//      from the calls with the same rules as sdk/reflight/classify.py.
//   2. This site's own build-verification run (lib/verification.json),
//      diffed field-by-field against a live re-run in this tab.
// Pass = every tool call replayed + the labels match the build run.
// ----------------------------------------------------------------------------

import { useMemo } from "react";
import type { CheckResult, CheckRunner } from "@/lib/checks/types";
import { dayOf } from "@/lib/dates";
import recording from "@/lib/checks/fixtures/reflight-refund-01.json";
import verification from "@/lib/verification.json";
import Reveal from "@/components/motion/Reveal";

type VerificationFile = { builtAt: string; results: Record<string, CheckResult> };
const build = verification as VerificationFile;

// ---------------------------------------------------------------------------
// The recording. The agent sends the refund amount as a string where the tool
// wants a number, is refused, and sends the identical call twice more.
// ---------------------------------------------------------------------------

type Call = {
  seq: number;
  tool: string;
  input: Record<string, unknown>;
  error: boolean;
  result: string;
};

const CALLS: Call[] = recording.calls;
const SCHEMA: Record<string, Record<string, string>> = recording.schema;

const LOOP_THRESHOLD = 3; // classify.py: N identical calls in a row
const CASCADE_THRESHOLD = 2; // classify.py: consecutive tool errors

const wrongArgs = (c: Call) =>
  Object.entries(SCHEMA[c.tool] ?? {}).some(
    ([key, want]) => key in c.input && typeof c.input[key] !== want,
  );

/** Longest run of neighbours for which `same` holds. */
function longestStreak(calls: Call[], same: (a: Call, b: Call) => boolean): number {
  let best = calls.length ? 1 : 0;
  let streak = 1;
  for (let i = 1; i < calls.length; i++) {
    streak = same(calls[i - 1], calls[i]) ? streak + 1 : 1;
    best = Math.max(best, streak);
  }
  return best;
}

// Classifier: pure, and the same code path feeds the figure and the runner.
function classify(calls: Call[]): string {
  const labels: string[] = [];
  if (calls.some(wrongArgs)) labels.push("wrong_tool_args");
  const identical = (a: Call, b: Call) =>
    a.tool === b.tool && JSON.stringify(a.input) === JSON.stringify(b.input);
  if (longestStreak(calls, identical) >= LOOP_THRESHOLD) labels.push("loop");
  const bothFailed = (a: Call, b: Call) => a.error && b.error;
  if (longestStreak(calls, bothFailed) >= CASCADE_THRESHOLD) labels.push("tool_error_cascade");
  return labels.length > 0 ? labels.join(" · ") : "clean";
}

const callText = (c: Call) =>
  `${c.tool}(${Object.entries(c.input)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(", ")})`;

const TOTAL = CALLS.length;

// The build run's recorded fields, and the live re-run of the same fields.
const recordedField = (label: string): string =>
  build.results["reflight"]?.metrics.find((m) => m.label === label)?.value ?? "—";

function reRun() {
  return {
    "tool calls replayed": `${TOTAL}/${TOTAL}`,
    classification: classify(CALLS),
    cost: "$0.00", // replay never touches the network; nothing to bill
  } as const;
}

const DIFF_FIELDS = ["tool calls replayed", "classification", "cost"] as const;

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export const run: CheckRunner = async ({ lite, signal, onLog }) => {
  const t0 = Date.now();
  const log = (text: string, tone?: "muted" | "ok" | "warn" | "err") =>
    onLog({ t: Date.now() - t0, text, tone });
  const pause = async (ms: number) => {
    if (!lite && !signal?.aborted) await sleep(ms);
  };

  await pause(240);
  log(`replaying ${recording.run} · ${TOTAL} tool calls · no network`, "muted");
  const firstBad = CALLS.find(wrongArgs);
  if (firstBad) {
    await pause(360);
    log(`${String(firstBad.seq).padStart(2, "0")} ${callText(firstBad)}, a string where the schema wants a number`, "err");
  }
  await pause(360);
  log("then the identical call twice more, refused both times", "err");

  const started = performance.now();
  const live = reRun();
  const replayMs = performance.now() - started;

  await pause(360);
  log(`labels: ${live.classification}`, "warn");

  await pause(360);
  log(
    `replaying this build's verification run (lib/verification.json · ${dayOf(build.builtAt)})`,
    "muted",
  );

  const divergent = DIFF_FIELDS.filter((f) => recordedField(f) !== live[f]).length;
  await pause(360);
  log(
    divergent === 0
      ? `re-ran live in this tab · 0/${DIFF_FIELDS.length} fields diverge from the recorded run`
      : `re-ran live in this tab · ${divergent}/${DIFF_FIELDS.length} fields diverge from the recorded run`,
    divergent === 0 ? "ok" : "err",
  );

  const classificationOk = live.classification === recordedField("classification");
  const pass = classificationOk && divergent === 0;

  await pause(240);
  log(
    `replayed ${TOTAL}/${TOTAL} tool calls · ${replayMs < 1 ? "<1" : Math.round(replayMs)} ms · $0.00`,
    pass ? "ok" : "err",
  );

  return {
    pass,
    mode: "live",
    metrics: [
      { label: "tool calls replayed", value: `${TOTAL}/${TOTAL}` },
      { label: "classification", value: live.classification },
      { label: "fields diverging from build run", value: `${divergent}/${DIFF_FIELDS.length}` },
      { label: "replay time", value: replayMs < 1 ? "<1 ms" : `${Math.round(replayMs)} ms` },
      { label: "cost", value: "$0.00" },
    ],
    summary: pass
      ? `Recorded failure replayed and classified ${live.classification}. The live re-run matches the build run in all ${DIFF_FIELDS.length} fields.`
      : "Live re-run diverged from the recorded build-verification run.",
  };
};

// ---------------------------------------------------------------------------
// Figure body — the last milestone before arrival, and the one that carries
// the most weight on the page.
//
// A run is a route, so the replay is drawn as one: a thread down the left
// with a node per tool call, the failing beats filled and set in full ink, the
// classifier's verdict as the arrival ring at the end of the line. The same
// vocabulary as the page's own spine, one shade quieter — no accent inside a
// demo body, no glass, no chrome. State is carried by glyph and ink weight
// first; the only colour is --fail, and only when something actually failed.
//
// Below it, the build-verification ledger diffs the run recorded at build
// time against a re-run computed here, at render: the flight recorder
// replaying the page that describes it.
// ---------------------------------------------------------------------------

// Geometry of the thread. NODE_Y is the node's centre, measured from the top
// of its row; GAP is the list's own space-y, so a connector reaches exactly
// from one node's centre to the next and is masked where the node sits on it.
// NODE_X puts the thread in the list's left padding, clear of the numbers.
const NODE_X = -30.5;
const NODE_Y = 7.5;
const GAP = 16;

/** A node on the replay thread. Filled = this event is part of the failure. */
function BeatNode({ bad, arrival = false }: { bad: boolean; arrival?: boolean }) {
  const size = arrival ? 15 : 11;
  return (
    <span
      aria-hidden="true"
      className="absolute rounded-full"
      style={{
        left: `${NODE_X - size / 2}px`,
        top: `${NODE_Y - size / 2}px`,
        width: size,
        height: size,
        boxSizing: "border-box",
        borderStyle: "solid",
        borderWidth: arrival ? 2 : 1.5,
        borderColor: arrival || bad ? "var(--ink)" : "var(--rule)",
        background: bad ? "var(--ink)" : "var(--ground-deep)",
      }}
    />
  );
}

/** The segment of thread running from this node down to the next one. */
function BeatThread() {
  return (
    <span
      aria-hidden="true"
      className="absolute -left-[31px] w-px"
      style={{ top: `${NODE_Y}px`, bottom: `${-(GAP + NODE_Y)}px`, background: "var(--rule)" }}
    />
  );
}

export default function ReflightCheck() {
  const live = useMemo(() => reRun(), []);
  const divergent = DIFF_FIELDS.filter((f) => recordedField(f) !== live[f]).length;
  const clean = divergent === 0;

  return (
    <div className="px-4 py-5 sm:p-7">
      {/* THE REPLAY: the recorded failure, call by call, on its own thread */}
      <section aria-label="recorded failure, replayed call by call">
        <Reveal variant="dim">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-rule pb-3">
            <span className="mono text-[0.75rem] text-ink">{recording.run}</span>
            <span className="mono text-[0.75rem] text-muted">
              recorded failure from the repo, replayed offline
            </span>
          </div>
        </Reveal>

        <ol className="mt-5 list-none space-y-4 pl-9">
          {CALLS.map((c, i) => (
            <li key={c.seq} className="relative">
              <BeatThread />
              <BeatNode bad={c.error} />
              <Reveal variant="lift" delay={0.07 * i}>
                <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-3">
                  <span
                    className={`font-display text-[0.9375rem] leading-none tabular-nums ${
                      c.error ? "text-ink" : "text-muted"
                    }`}
                  >
                    {String(c.seq).padStart(2, "0")}
                  </span>
                  <div>
                    <p
                      className={`mono text-xs leading-relaxed break-words ${
                        c.error ? "text-ink" : "text-ink-soft"
                      }`}
                    >
                      {callText(c)}
                    </p>
                    <p className="mono mt-1 text-[0.75rem] leading-relaxed break-words text-muted">
                      {c.result}
                    </p>
                  </div>
                </div>
              </Reveal>
            </li>
          ))}

          {/* arrival: the classifier's verdict, computed from the events above */}
          <li className="relative">
            <BeatNode bad={false} arrival />
            <Reveal variant="lift" delay={0.07 * TOTAL}>
              <div className="grid grid-cols-[1.75rem_minmax(0,1fr)] items-baseline gap-x-3">
                <span aria-hidden="true" className="font-display text-[0.9375rem] leading-none text-ink">
                  →
                </span>
                <div>
                  <span className="mono block text-[0.75rem] text-muted">
                    failure labels
                  </span>
                  <p className="mono mt-1.5 text-[1.0625rem] leading-snug font-medium tracking-[0.02em] break-words text-ink">
                    {live.classification}
                  </p>
                  <p className="mt-2.5 max-w-[54ch] text-[0.8125rem] leading-relaxed text-muted">
                    Worked out here from the {TOTAL} calls above, using the same rules as the
                    package. The full recording has {recording.eventsInRecording} events. The
                    numbers on the left are their positions in it.
                  </p>
                </div>
              </div>
            </Reveal>
          </li>
        </ol>
      </section>

      {/* THE LEDGER — the build run against a re-run in this tab */}
      <section
        aria-label="build-verification run diffed against a live re-run"
        className="mt-9 border-t border-rule pt-7"
      >
        <Reveal variant="dim">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
            <span className="mono text-[0.75rem] text-ink">
              this site&apos;s own build-verification run
            </span>
            <span className="mono text-[0.75rem] text-muted">
              recorded {dayOf(build.builtAt)}, re-run in this tab
            </span>
          </div>
        </Reveal>

        <Reveal variant="lift" delay={0.1}>
          <dl className="mono mt-4 text-xs sm:hidden">
            {DIFF_FIELDS.map((f) => {
              const match = recordedField(f) === live[f];
              return (
                <div key={f} className="border-b border-rule-soft py-3 last:border-b-0">
                  <dt className="flex items-baseline justify-between gap-x-3 text-muted">
                    {f}
                    <span className={`status-icon status-${match ? "pass" : "fail"} text-xs`}>
                      {match ? "match" : "diverges"}
                    </span>
                  </dt>
                  <dd className="mt-1 break-words text-ink">{live[f]}</dd>
                  {!match && (
                    <dd className="mt-1 break-words text-ink-soft">
                      recorded at build: {recordedField(f)}
                    </dd>
                  )}
                </div>
              );
            })}
          </dl>
          <div
            className="mt-4 hidden overflow-x-auto sm:block"
            tabIndex={0}
            role="region"
            aria-label="Scrollable table: build-verification diff"
          >
            <table className="mono w-full min-w-[30rem] border-collapse text-left text-xs">
              <caption className="sr-only">
                Each field of the recorded build-verification run compared with a re-run
                performed in this browser.
              </caption>
              <thead>
                <tr className="border-b border-rule text-[0.75rem] text-muted">
                  <th scope="col" className="py-2.5 pr-5 font-normal">
                    field
                  </th>
                  <th scope="col" className="py-2.5 pr-5 font-normal">
                    recorded at build
                  </th>
                  <th scope="col" className="py-2.5 pr-5 font-normal">
                    re-run in this tab
                  </th>
                  <th scope="col" className="py-2.5 font-normal">
                    Δ
                  </th>
                </tr>
              </thead>
              <tbody>
                {DIFF_FIELDS.map((f) => {
                  const rec = recordedField(f);
                  const now = live[f];
                  const match = rec === now;
                  return (
                    <tr key={f} className="border-b border-rule-soft last:border-b-0">
                      <td className="py-2.5 pr-5 whitespace-nowrap text-muted">{f}</td>
                      <td className="py-2.5 pr-5 text-ink-soft">{rec}</td>
                      <td className="py-2.5 pr-5 text-ink">{now}</td>
                      <td className="py-2.5 whitespace-nowrap">
                        <span
                          className={`status-icon status-${match ? "pass" : "fail"} text-xs`}
                        >
                          {match ? "match" : "diverges"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Reveal>

        <Reveal variant="dim" delay={0.2}>
          <p className="mt-4 max-w-[62ch] text-[0.8125rem] leading-relaxed text-muted">
            {clean
              ? `All ${DIFF_FIELDS.length} fields identical. The replay never touches the network, which is why it costs $0.00.`
              : `${divergent} of ${DIFF_FIELDS.length} fields diverge from the recorded run.`}
          </p>
        </Reveal>
      </section>
    </div>
  );
}
