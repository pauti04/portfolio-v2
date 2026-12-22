// ----------------------------------------------------------------------------
// Jobs, research and degree, right under the opening. The words and numbers
// come from lib/experience.ts. The longer version is the journey, further down.
// ----------------------------------------------------------------------------

import Link from "next/link";

import { EXPERIENCE_ITEMS } from "@/lib/experience";

export default function Experience() {
  return (
    <section aria-labelledby="experience-title" className="wrap pt-10 sm:pt-14">
      <div className="warm-panel experience">
        <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-2">
          <h2 id="experience-title" className="head-type text-2xl sm:text-3xl">
            Experience
          </h2>
          <Link className="quiet-link font-medium" href="/cv">
            Full CV
          </Link>
        </div>

        <ul className="experience-list">
          {EXPERIENCE_ITEMS.map((x) => (
            <li key={x.role} className="min-w-0">
              <h3 className="text-lg leading-snug font-bold text-ink">{x.place}</h3>
              <p className="leading-snug text-ink-soft">{x.role}</p>
              <p className="meta mt-1 text-[0.9375rem] text-muted">{x.when}</p>
              <p className="mt-6">
                <span className="numeral block text-[clamp(1.875rem,2.6vw,2.375rem)]">{x.value}</span>
                <span className="mt-2 block max-w-[34ch] leading-snug font-bold text-ink">
                  {x.unit}
                </span>
              </p>
              <p className="mt-4 max-w-[46ch] leading-relaxed text-ink-soft">{x.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
