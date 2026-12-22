"use client";

// ----------------------------------------------------------------------------
// One project: a plate in the project's colour with what it is and its numbers,
// joined to a dark screen where the demo runs. On a wide screen
// they sit side by side, or with `wide` the plate runs across the top. On a
// phone everything stacks.
//
// Every number and sentence is read from lib/claims.ts through lib/journey.ts.
// The colour comes from lib/projectColors.ts as --proj, and never says anything
// on its own: every coloured value has its label next to it.
// ----------------------------------------------------------------------------

import Link from "next/link";
import { useState, type ReactNode } from "react";
import CheckLog from "@/components/CheckLog";
import { RUN_CONTROL_CLASS, useChecks } from "@/components/RunAllProvider";
import { WRITING, claimBySlug, type CheckSlug } from "@/lib/claims";
import { headlineEvidence } from "@/lib/journey";
import { projectAccent } from "@/lib/projectColors";
import DemoFold from "./DemoFold";
import { enterStyle, useEnterRef } from "./Enter";
import { pictureFor } from "./PlatePicture";

/** verification.json seeds these, so the label is honest before anyone clicks. */
function provenanceOf(mode: "live" | "recorded" | "build" | undefined) {
  if (mode === "live") return { key: "live", label: "live in this tab" };
  if (mode === "recorded") return { key: "recorded", label: "recorded replay" };
  return { key: "build-verified", label: "verified at build" };
}

const STATUS = { idle: "Not run yet", running: "Running", pass: "Passing", fail: "Failing" };

/** The wide display face draws × with holes in it, so that one sign is set in the text face. */
function withTimes(value: string): ReactNode {
  const [before, after] = value.split("×");
  if (after === undefined) return value;
  return (
    <>
      {before}
      <span className="font-sans font-bold">×</span>
      {after}
    </>
  );
}

export default function ProjectStop({
  slug,
  children,
  companion = false,
  wide = false,
}: {
  slug: CheckSlug;
  /** the demo */
  children: ReactNode;
  /** shares its core with the project above, so it sits closer and quieter */
  companion?: boolean;
  /** plate across the full width with the demo under it, for the wider demos */
  wide?: boolean;
}) {
  const claim = claimBySlug(slug);
  const { states, runCheck } = useChecks();
  const state = states[slug];
  const ref = useEnterRef<HTMLElement>();
  const [open, setOpen] = useState(false);

  const picture = wide ? pictureFor(slug) : null;
  const flagship = claim.size === "xl";
  const evidence = headlineEvidence(slug, companion ? 2 : 3);
  const provenance = provenanceOf(state.result?.mode);
  const running = state.status === "running";

  const statusLabel =
    state.status === "running"
      ? "running"
      : state.status === "fail"
        ? "fail"
        : state.status === "pass"
          ? state.ranByVisitor
            ? state.result?.mode === "recorded"
              ? "pass, replayed in your browser"
              : "pass, in your browser"
            : `pass, ${provenance.label}`
          : "not run yet";

  const post = WRITING.find((w) => w.project === slug);
  const headingId = `stop-${slug}-name`;

  return (
    <article
      ref={ref}
      id={`stop-${slug}`}
      aria-labelledby={headingId}
      className={`project-card scroll-mt-24 ${wide ? "is-wide" : ""} ${flagship ? "is-flagship" : ""} ${
        companion ? "mt-4 sm:mt-6" : "mt-10 sm:mt-16"
      }`}
      style={enterStyle(0, { "--proj": projectAccent(slug) })}
    >
      <div className="on-plate plate">
        <div className="plate-stick">
          <div className={picture ? "plate-head" : undefined}>
            <div className="min-w-0">
              {companion && <p className="mb-3 font-bold">Same core, as a GitHub Action</p>}
              <h3 id={headingId} className="city-type plate-name">
                {claim.name}
              </h3>
              <p
                className={`mt-5 max-w-[46ch] leading-snug text-pretty text-ink ${
                  wide ? "text-xl sm:text-2xl" : "text-lg sm:text-xl"
                }`}
              >
                {claim.plain}
              </p>
            </div>
            {picture}
          </div>

          <dl className="plate-numbers">
            {evidence.map((row) => (
              <div key={row.metric} className="min-w-0">
                <dt className="leading-snug font-bold text-ink">{row.metric}</dt>
                <dd className="numeral plate-value">{withTimes(row.value)}</dd>
                <dd className="mt-2 max-w-[44ch] text-[0.9375rem] leading-snug text-ink-soft">
                  {row.note}
                </dd>
              </div>
            ))}
          </dl>

          <p className="mt-8 max-w-[62ch] text-[0.9375rem] leading-relaxed text-ink-soft">
            <span className="font-bold text-ink">Limits.</span> {claim.limits}
          </p>
          <p className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {claim.live && (
              <a className="btn" href={claim.live.href}>
                {claim.live.label}
              </a>
            )}
            <a className={claim.live ? "btn-quiet" : "btn"} href={claim.source}>
              {claim.live ? "Code" : "Code on GitHub"}
            </a>
            {post && !companion && (
              <Link className="quiet-link font-medium" href={post.href}>
                Read the write-up
              </Link>
            )}
            <Link className="quiet-link font-medium" href={`/proof#${slug}`}>
              Where the numbers come from
            </Link>
          </p>
          {claim.live?.slow && (
            <p className="mt-4 text-[0.9375rem] leading-snug text-ink-soft">{claim.live.slow}</p>
          )}
        </div>
      </div>

      <div className="demo-well screen">
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 pt-5 pb-4 sm:px-7 sm:pt-7">
          <p className="flex min-w-0 flex-col gap-x-5 gap-y-1 sm:flex-row sm:items-baseline">
            <span
              className={`status-icon status-${state.status} text-[0.9375rem] font-bold`}
              aria-hidden="true"
            >
              {STATUS[state.status]}
            </span>
            {/* where the last result came from; a run in progress has none yet */}
            <span className={`provenance ${running ? "invisible" : ""}`} data-mode={provenance.key}>
              {provenance.label}
            </span>
          </p>
          <button
            type="button"
            className={RUN_CONTROL_CLASS}
            onClick={() => {
              setOpen(true);
              runCheck(slug);
            }}
            disabled={running}
            aria-label={`Run the ${claim.name} check, currently ${statusLabel}`}
          >
            {running ? "Running…" : state.ranByVisitor ? "Run again" : "Run it"}
          </button>
        </div>

        <p className="max-w-[68ch] px-4 pb-5 text-[0.9375rem] leading-relaxed text-ink-soft sm:px-7">
          {claim.figure.caption}
        </p>

        <DemoFold name={claim.name} open={open} onOpen={() => setOpen(true)}>
          {children}
        </DemoFold>

        <CheckLog logs={state.logs} />

        <p className="mono mt-auto border-t border-rule-soft px-4 py-4 text-[0.75rem] leading-relaxed text-muted sm:px-7">
          {claim.reference}
        </p>
      </div>
    </article>
  );
}
