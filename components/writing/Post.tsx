// ----------------------------------------------------------------------------
// The shell every post shares: a title block in the colour of the project the
// post is about, the reading-progress line, the footer, and the small set of
// pieces a post is written with, so a new post is only its own words.
//
// Title, date, length and colour come from WRITING in lib/claims.ts.
// ----------------------------------------------------------------------------

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";

import PageTransition, { TitleMorph } from "@/components/PageTransition";
import ReadingProgress from "@/components/motion/ReadingProgress";
import { CONTACT, WRITING } from "@/lib/claims";
import { projectAccent } from "@/lib/projectColors";

/** Inline code. */
export function C({ children }: { children: ReactNode }) {
  return <code className="mono text-[0.85em] break-words text-ink">{children}</code>;
}

/** Key phrase. */
export function K({ children }: { children: ReactNode }) {
  return <strong className="font-bold text-ink">{children}</strong>;
}

/** An inline figure. */
export function N({ children }: { children: ReactNode }) {
  return <span className="font-bold text-ink tabular-nums">{children}</span>;
}

export function P({ children }: { children: ReactNode }) {
  return <p className="mt-6 text-lg leading-[1.7] text-ink-soft">{children}</p>;
}

export function H2({ children }: { children: ReactNode }) {
  return <h2 className="head-type mt-14 text-[clamp(1.625rem,3.4vw,2.25rem)]">{children}</h2>;
}

export function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} className="quiet-link">
      {children}
    </a>
  );
}

/** A figure on the dark screen, with its caption and where it comes from. */
export function Figure({
  label,
  caption,
  children,
}: {
  /** names the scrolling region for assistive technology */
  label: string;
  caption: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure className="figure-wide my-10">
      <div className="demo-well overflow-hidden rounded-[var(--radius)]">
        <div
          className="overflow-x-auto px-5 py-6 sm:px-8 sm:py-7"
          tabIndex={0}
          role="region"
          aria-label={label}
        >
          {children}
        </div>
      </div>
      <figcaption className="mt-4 text-[0.9375rem] leading-relaxed text-ink-soft">
        {caption}
      </figcaption>
    </figure>
  );
}

/** Code excerpt, and where the code really lives. */
export function CodeFigure({
  n,
  caption,
  source,
  children,
}: {
  n: number;
  caption: string;
  source: { href: string; label: string };
  children: string;
}) {
  return (
    <Figure
      label={caption}
      caption={
        <>
          <span className="font-bold text-ink">Figure {n}.</span> {caption}{" "}
          <a href={source.href} className="quiet-link break-words">
            {source.label}
          </a>
        </>
      }
    >
      <pre className="mono text-[0.8125rem] leading-[1.75] text-ink">{children}</pre>
    </Figure>
  );
}

/**
 * A few amounts to compare, on one scale from zero. Every bar has its label and
 * its number beside it in text, so the picture never has to be read off.
 * `mark` picks out the bar the paragraph is about.
 */
export function BarFigure({
  n,
  caption,
  source,
  bars,
}: {
  n: number;
  caption: string;
  source?: { href: string; label: string };
  bars: { label: string; value: number; shown: string; mark?: boolean }[];
}) {
  const max = Math.max(...bars.map((b) => b.value));
  return (
    <Figure
      label={caption}
      caption={
        <>
          <span className="font-bold text-ink">Figure {n}.</span> {caption}.{" "}
          {source && (
            <a href={source.href} className="quiet-link break-words">
              {source.label}
            </a>
          )}
        </>
      }
    >
      <dl className="bars">
        {bars.map((b) => (
          <div key={b.label} className="bar-row">
            <dt>{b.label}</dt>
            <dd>
              <span
                aria-hidden="true"
                className={b.mark ? "bar is-marked" : "bar"}
                style={{ "--share": b.value / max } as CSSProperties}
              />
              <span className="font-bold text-ink tabular-nums">{b.shown}</span>
            </dd>
          </div>
        ))}
      </dl>
    </Figure>
  );
}

/** A small results table with its provenance. The first column is the row header. */
export function DataTable({
  label,
  source,
  head,
  rows,
}: {
  label: string;
  source: string;
  head: string[];
  rows: string[][];
}) {
  return (
    <div className="figure-wide warm-panel my-10 px-5 py-5 sm:px-8 sm:py-7">
      <p className="mb-4 min-w-0 leading-snug">
        <span className="font-bold text-ink">{label}</span>{" "}
        <span className="text-[0.9375rem] break-words text-muted">from {source}</span>
      </p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={label}>
        <table className="meta w-full border-collapse text-left text-[0.9375rem]">
          <thead>
            <tr className="text-muted">
              {head.map((h) => (
                <th key={h} scope="col" className="py-1.5 pr-2.5 align-bottom font-medium last:pr-0 sm:pr-4">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r[0]} className="border-t border-rule-soft">
                {r.map((cell, i) =>
                  i === 0 ? (
                    <th key={i} scope="row" className="py-2 pr-2.5 align-top font-bold text-ink sm:pr-4">
                      {cell}
                    </th>
                  ) : (
                    <td key={i} className="py-2 pr-2.5 align-top text-ink-soft tabular-nums last:pr-0 sm:pr-4">
                      {cell}
                    </td>
                  ),
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function Post({
  slug,
  project,
  standfirst,
  note,
  children,
}: {
  slug: string;
  project: string;
  standfirst: ReactNode;
  /** a dated correction, shown above the article */
  note?: ReactNode;
  children: ReactNode;
}) {
  const index = WRITING.findIndex((w) => w.slug === slug);
  const entry = WRITING[index];
  // newest first, and round again at the end, so there is always a next one
  const next = WRITING[(index + 1) % WRITING.length];

  return (
    <PageTransition>
      <main style={{ "--proj": projectAccent(entry.project) } as CSSProperties}>
        <ReadingProgress />

        <div className="wrap">
          <header className="on-plate post-plate">
            <p className="meta">
              {project}, <time dateTime={entry.date}>{entry.date}</time>, {entry.minutes} min read
            </p>
            <h1 className="head-type post-title">
              <TitleMorph slug={slug}>
                <span className="block">{entry.title}</span>
              </TitleMorph>
            </h1>
            <p className="mt-6 max-w-[58ch] text-lg leading-relaxed text-pretty text-ink sm:text-xl">
              {standfirst}
            </p>
          </header>
        </div>

        <article className="mx-auto max-w-[46rem] px-[var(--page-x)] pt-8 sm:pt-12">
          {note && (
            <p role="note" className="warm-panel mt-6 px-5 py-4 leading-relaxed text-ink-soft">
              {note}
            </p>
          )}
          {children}
        </article>

        <footer className="wrap mt-[var(--sect-gap-2)] pb-24">
          <Link
            href={next.href}
            className="on-plate next-post"
            style={{ "--proj": projectAccent(next.project) } as CSSProperties}
          >
            <span className="font-bold">Next post</span>
            <span className="head-type mt-3 block max-w-[24ch] text-[clamp(1.5rem,3.4vw,2.75rem)]">
              {next.title}
            </span>
          </Link>
          <div className="mt-8 flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3">
            <Link href="/writing" className="quiet-link font-bold">
              All writing
            </Link>
            <a href={`mailto:${CONTACT.email}`} className="quiet-link">
              {CONTACT.email}
            </a>
          </div>
        </footer>
      </main>
    </PageTransition>
  );
}
