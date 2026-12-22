// ----------------------------------------------------------------------------
// CV — two renderings of one sheet.
//
// On screen it sits on the Blueprint ground under the same fixed nav as every
// other page, and its links are the site's quiet link. On paper it is black
// ink on white, A4, no chrome: the whole palette is a handful of custom
// properties that swap inside @media print, so there is exactly one markup
// tree and no duplicated layout.
//
// Every fact comes from app/cv/resume.ts. Copy is ported verbatim.
// ----------------------------------------------------------------------------
import Link from "next/link";
import type { ReactNode } from "react";
import { dayOf } from "@/lib/dates";
import { pageMetadata } from "@/lib/metadata";
import PdfButton from "./PdfButton";
import {
  AWARDS,
  CERTIFICATIONS,
  CONTACT,
  EDUCATION,
  EXPERIENCE,
  LOOKING_FOR,
  PROJECTS,
  SKILLS,
  SUMMARY,
} from "./resume";

export const metadata = pageMetadata(
  "CV, Parth Auti",
  "CV of Parth Auti. AI agent reliability & applied ML. CS new grad, December 2026. Reflight, ChainCheck (PyPI), CostDNA, Bourse.",
);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function fmtMonth(s: string) {
  if (!s || s.startsWith("Expected") || s === "Present") return s;
  const [y, m] = s.split("-");
  if (!y || !m) return s;
  const name = MONTHS[parseInt(m, 10) - 1];
  return name ? `${name} ${y}` : s;
}

/** Section with a small-caps label rail on the left; stacks on narrow screens. */
function CvSection({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="cv-rule grid gap-x-8 gap-y-2 border-t pt-4 first:border-t-0 first:pt-0 sm:grid-cols-[7.5rem_minmax(0,1fr)] print:grid-cols-[7.5rem_minmax(0,1fr)]">
      <h2 className="smallcaps cv-mute">{label}</h2>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function CvPage() {
  const generated = dayOf(new Date().toISOString());

  return (
    <main className="cv-page">
      {/* On screen SiteNav's spacer already clears the fixed bar; on paper there is no bar. */}
      <div className="cv-sheet mx-auto w-full max-w-[56rem] px-5 py-8 sm:px-14 sm:py-14 print:max-w-none print:p-0">
        <div className="mb-8 flex justify-end print:hidden">
          <PdfButton />
        </div>

        {/* sheet header */}
        <header className="cv-hair mb-8 flex flex-col gap-4 border-b-2 pb-5 sm:flex-row sm:items-end sm:justify-between print:flex-row print:items-end print:justify-between">
          <div>
            <h1 className="city-type cv-ink text-[clamp(2.25rem,7vw,3.5rem)] print:text-3xl">{CONTACT.name}</h1>
            <p className="cv-dim mt-2 text-sm">{CONTACT.role}</p>
          </div>
          <ul className="meta cv-dim space-y-0.5 text-xs leading-relaxed sm:text-right print:text-right">
            <li>
              <a href={`mailto:${CONTACT.email}`} className="cv-link">
                {CONTACT.email}
              </a>
            </li>
            <li>
              <a href={CONTACT.github} className="cv-link">
                github.com/pauti04
              </a>
            </li>
            <li>
              <a href={`https://${CONTACT.linkedin}`} className="cv-link">
                {CONTACT.linkedin}
              </a>
            </li>
            <li>{CONTACT.location}</li>
          </ul>
        </header>

        <div className="space-y-7">
          <CvSection label="Summary">
            <p className="text-sm leading-relaxed">{SUMMARY}</p>
          </CvSection>

          <CvSection label="Education">
            <ul className="space-y-3.5">
              {EDUCATION.map((e) => (
                <li key={e.school}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 sm:flex-nowrap">
                    <p className="text-sm">
                      <strong className="font-semibold">{e.school}</strong>
                      <span className="cv-dim">, {e.degree}</span>
                    </p>
                    <span className="meta cv-mute shrink-0 text-[0.72rem] tabular-nums">
                      {fmtMonth(e.start)} – {fmtMonth(e.end)}
                    </span>
                  </div>
                  <p className="cv-dim mt-0.5 text-[0.8rem]">
                    {[e.location, e.gpa && `GPA ${e.gpa}`, e.honors].filter(Boolean).join(" · ")}
                  </p>
                  {e.coursework && (
                    <p className="cv-dim mt-0.5 text-[0.8rem]">
                      <span className="cv-ink font-medium">Coursework:</span>{" "}
                      {e.coursework.join(" · ")}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          </CvSection>

          <CvSection label="Experience">
            <ul className="space-y-4">
              {EXPERIENCE.map((x) => (
                <li key={x.company + x.role}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 sm:flex-nowrap">
                    <p className="text-sm">
                      <strong className="font-semibold">{x.company}</strong>
                      <span className="cv-dim">, {x.role}</span>
                    </p>
                    <span className="meta cv-mute shrink-0 text-[0.72rem] tabular-nums">
                      {fmtMonth(x.start)} – {fmtMonth(x.end)}
                    </span>
                  </div>
                  {x.location && <p className="cv-mute mt-0.5 text-[0.8rem]">{x.location}</p>}
                  <ul className="mt-1.5 space-y-1">
                    {x.bullets.map((b, i) => (
                      <li key={i} className="flex gap-2.5 text-[0.85rem] leading-relaxed">
                        <span aria-hidden="true" className="cv-mute select-none">
                          •
                        </span>
                        <span>{b}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </CvSection>

          <CvSection label="Selected projects">
            <ul className="space-y-3.5">
              {PROJECTS.map((p) => (
                <li key={p.name}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-6 sm:flex-nowrap">
                    <p className="text-sm">
                      <strong className="font-semibold">{p.name}</strong>
                      <span className="cv-dim">. {p.tagline}</span>
                    </p>
                    <span className="meta cv-mute shrink-0 text-[0.72rem] tabular-nums">
                      {p.year}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[0.85rem] leading-relaxed">{p.blurb}</p>
                  <p className="meta cv-mute mt-1 text-[0.7rem] leading-relaxed">
                    {p.stack} ·{" "}
                    <a href={p.repo} className="cv-link">
                      {p.repo.replace("https://", "")}
                    </a>
                    {p.demo && (
                      <>
                        {" · "}
                        <a href={p.demo} className="cv-link">
                          {p.demoLabel ?? "live"}
                        </a>
                      </>
                    )}
                  </p>
                </li>
              ))}
            </ul>
          </CvSection>

          <CvSection label="Skills">
            <dl className="space-y-1.5 text-[0.85rem] leading-relaxed">
              {SKILLS.map((s) => (
                <div
                  key={s.group}
                  className="sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-4 print:grid print:grid-cols-[7rem_minmax(0,1fr)] print:gap-x-4"
                >
                  <dt className="cv-dim font-medium capitalize">{s.group}</dt>
                  <dd>{s.items}</dd>
                </div>
              ))}
              <div className="sm:grid sm:grid-cols-[7rem_minmax(0,1fr)] sm:gap-x-4 print:grid print:grid-cols-[7rem_minmax(0,1fr)] print:gap-x-4">
                <dt className="cv-dim font-medium capitalize">languages</dt>
                <dd>{CONTACT.languages}</dd>
              </div>
            </dl>
          </CvSection>

          <CvSection label="Certifications">
            <ul className="grid grid-cols-1 gap-x-8 gap-y-1 text-[0.85rem] sm:grid-cols-2 print:grid-cols-2">
              {CERTIFICATIONS.map((c) => (
                <li key={c.issuer + c.name} className="flex items-baseline gap-2.5">
                  <span className="meta cv-mute w-[4.5rem] shrink-0 text-[0.7rem]">{c.issuer}</span>
                  <span>
                    <span className="font-medium">{c.name}</span>
                    {c.code && <span className="meta cv-mute text-[0.72rem]"> · {c.code}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </CvSection>

          <CvSection label="Awards & honors">
            <ul className="space-y-1 text-[0.85rem] leading-relaxed">
              {AWARDS.map((a) => (
                <li key={a.name} className="flex items-baseline gap-2.5">
                  <span className="meta cv-mute w-10 shrink-0 text-[0.72rem] tabular-nums">
                    {a.year}
                  </span>
                  <span>
                    <span className="font-medium">{a.name}</span>
                    {a.note && <span className="cv-dim">. {a.note}</span>}
                  </span>
                </li>
              ))}
            </ul>
          </CvSection>

          <CvSection label="Looking for">
            <ul className="space-y-1">
              {LOOKING_FOR.map((line) => (
                <li key={line} className="flex gap-2.5 text-[0.85rem] leading-relaxed">
                  <span aria-hidden="true" className="cv-mute select-none">
                    •
                  </span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </CvSection>

          <CvSection label="Contact">
            <p className="text-[0.85rem]">
              <a href={`mailto:${CONTACT.email}`} className="cv-link">
                {CONTACT.email}
              </a>{" "}
              ·{" "}
              <a href={CONTACT.github} className="cv-link">
                github.com/pauti04
              </a>
            </p>
          </CvSection>
        </div>

        <footer className="meta cv-rule cv-mute mt-10 flex flex-wrap items-baseline justify-between gap-2 border-t pt-3 text-[0.68rem]">
          <span>Sources for the project numbers: pauti.dev/proof.</span>
          <span>Generated {generated}</span>
        </footer>

        <p className="mt-8 print:hidden">
          <Link href="/" className="cv-link font-bold">
            Back to the work
          </Link>
        </p>
      </div>

      <style>{`
        /* One markup tree, two palettes. Screen: a light sheet on the sky.
           Print: black ink on white paper, and nothing else. */
        .cv-page { padding: 1rem var(--page-x) 6rem; }
        .cv-sheet {
          --cv-ink: var(--ink);
          --cv-dim: var(--ink-soft);
          --cv-mute: var(--muted);
          --cv-rule: var(--rule-soft);
          --cv-hair: var(--ink);
          border-radius: var(--radius);
          background: var(--panel);
          box-shadow: 0 40px 70px -48px rgb(11 21 51 / 0.7);
          color: var(--cv-ink);
        }
        /* the sheet is sized for paper; on a screen everything comes up a step */
        @media screen and (min-width: 640px) {
          .cv-sheet .text-sm,
          .cv-sheet [class*="text-[0.8"] { font-size: 1rem; }
          .cv-sheet .text-xs,
          .cv-sheet [class*="text-[0.7"],
          .cv-sheet [class*="text-[0.6"] { font-size: 0.875rem; }
          .cv-sheet section + section { margin-top: 2.25rem; padding-top: 1.5rem; }
        }
        .cv-ink { color: var(--cv-ink); }
        .cv-dim { color: var(--cv-dim); }
        .cv-mute { color: var(--cv-mute); }
        .cv-rule { border-color: var(--cv-rule); }
        .cv-hair { border-color: var(--cv-hair); }

        /* The site's link, on the sheet's own colours so it prints grey on white. */
        .cv-link {
          color: inherit;
          border-radius: 2px;
          text-decoration: underline;
          text-decoration-thickness: 1px;
          text-decoration-color: var(--cv-mute);
          text-underline-offset: 0.28em;
          transition: text-decoration-color 180ms ease, color 180ms ease;
        }
        .cv-link:hover,
        .cv-link:focus-visible {
          color: var(--cv-ink);
          text-decoration-color: var(--cv-dim);
        }

        @page { size: A4; margin: 13mm; }

        @media print {
          html, body { background: #fff !important; }
          .cv-page { padding: 0; }
          .cv-sheet {
            --cv-ink: #151515;
            --cv-dim: #464646;
            --cv-mute: #6c6c6c;
            --cv-rule: #d8d8d8;
            --cv-hair: #151515;
            border-radius: 0;
            box-shadow: none;
            background: #fff !important;
            color: #151515 !important;
            min-height: 0;
          }
          .cv-link { text-decoration-color: #bdbdbd; }
        }
      `}</style>
    </main>
  );
}
