// ----------------------------------------------------------------------------
// Commits, last commit and latest release for every project, as GitHub and PyPI
// reported them. scripts/receipts.mjs refreshes lib/receipts.json before each
// build, and the table prints when that was.
// ----------------------------------------------------------------------------

import type { CSSProperties } from "react";

import { claimBySlug, type CheckSlug } from "@/lib/claims";
import { projectAccent } from "@/lib/projectColors";
import receipts from "@/lib/receipts.json";
import { dayOf } from "@/lib/dates";

const rows = [...receipts.repos].sort((a, b) =>
  b.lastCommit.date.localeCompare(a.lastCommit.date),
);
const total = rows.reduce((sum, r) => sum + r.commits, 0);
const fetchedOn = dayOf(receipts.fetchedAt);

export default function Receipts() {
  return (
    <section
      id="receipts"
      aria-labelledby="receipts-title"
      className="mt-[var(--sect-gap-2)] grid scroll-mt-24 gap-x-14 gap-y-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)]"
    >
      <div>
        <h3 id="receipts-title" className="city-type text-[clamp(1.75rem,3.4vw,2.75rem)]">
          It&apos;s all on GitHub
        </h3>
        <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-ink-soft">
          {total} commits across {rows.length} public repos, most recent first.
        </p>
        <p className="meta mt-3 text-[0.875rem] text-muted">
          From the GitHub and PyPI APIs, <time dateTime={receipts.fetchedAt}>{fetchedOn}</time>
        </p>
      </div>

      <div className="receipts-panel warm-panel px-5 py-3 sm:px-8 sm:py-5">
        <table className="meta w-full border-collapse text-left text-[0.9375rem]">
          <thead>
            <tr className="text-[0.875rem] text-muted">
              <th scope="col" className="py-2.5 pr-3 font-medium">
                Project
              </th>
              <th scope="col" className="py-2.5 pr-3 font-medium">
                Last commit
              </th>
              <th scope="col" className="hidden py-2.5 pr-3 text-right font-medium sm:table-cell">
                Commits
              </th>
              <th scope="col" className="py-2.5 text-right font-medium">
                Release
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const slug = r.slug as CheckSlug;
              const project = claimBySlug(slug);
              return (
                <tr key={r.slug} className="border-t border-rule-soft">
                  <th scope="row" className="py-3 pr-3 align-top font-bold">
                    <span
                      aria-hidden="true"
                      className="swatch hidden sm:inline-block"
                      style={{ "--proj": projectAccent(slug) } as CSSProperties}
                    />
                    <a href={project.source} className="quiet-link">
                      {project.name}
                    </a>
                  </th>
                  <td className="py-3 pr-3 align-top whitespace-nowrap text-ink-soft">
                    {r.lastCommit.date}
                  </td>
                  <td className="hidden py-3 pr-3 text-right align-top text-ink-soft sm:table-cell">
                    {r.commits}
                  </td>
                  <td className="py-3 text-right align-top text-ink-soft">
                    {r.release ? (
                      <a href={r.release.href} className="quiet-link">
                        {r.release.label}
                      </a>
                    ) : (
                      <span className="text-muted">none yet</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
