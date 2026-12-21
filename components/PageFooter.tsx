// The end of an inside page: the way back, and how to reach me.

import Link from "next/link";

import { CONTACT } from "@/lib/claims";

export default function PageFooter() {
  return (
    <footer className="mt-[var(--sect-gap-2)] flex flex-wrap items-baseline justify-between gap-x-8 gap-y-3 border-t-2 border-ink pt-6 pb-24">
      <Link href="/" className="quiet-link font-bold">
        Back to the work
      </Link>
      <span className="flex flex-wrap gap-x-8 gap-y-3">
        <a href={CONTACT.github} className="quiet-link">
          github.com/pauti04
        </a>
        <a href={`mailto:${CONTACT.email}`} className="quiet-link">
          {CONTACT.email}
        </a>
      </span>
    </footer>
  );
}
