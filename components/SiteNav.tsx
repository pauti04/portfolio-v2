"use client";

// ---------------------------------------------------------------------------
// The site nav: one light bar, floating, the same on every page. It is light so
// it reads over the sky, the blue and the mint alike. The bar and the space
// above it are exactly --nav-h tall (app/layout.tsx); on every route but "/" a
// spacer of that height keeps the page clear of it. It never prints.
// ---------------------------------------------------------------------------

import Link from "next/link";
import { usePathname } from "next/navigation";

import { CONTACT } from "@/lib/claims";

const LINKS = [
  { href: "/#work", label: "Work", route: null, wide: false },
  { href: "/#journey", label: "Journey", route: null, wide: true },
  { href: "/writing", label: "Writing", route: "/writing", wide: false },
  // a phone has room for three links; the homepage links to the other two
  { href: "/proof", label: "Proof", route: "/proof", wide: true },
  { href: "/cv", label: "CV", route: "/cv", wide: false },
] as const;

/** "/cv/" and "/cv" are the same place; so are "/writing/foo" and "/writing". */
const normalise = (p: string | null) => (p ?? "/").replace(/\/+$/, "") || "/";

export default function SiteNav() {
  const pathname = normalise(usePathname());
  const isHome = pathname === "/";

  return (
    <>
      {!isHome && (
        <div aria-hidden="true" className="print:hidden" style={{ height: "var(--nav-h)" }} />
      )}

      <div
        className="pointer-events-none fixed inset-x-0 top-0 z-50 pt-3 print:hidden"
        style={{ height: "var(--nav-h)", viewTransitionName: "site-nav" }}
      >
        <div className="wrap h-full">
          <nav aria-label="Site" className="site-nav">
            <Link
              href="/"
              className="nav-link font-bold text-ink"
              aria-label="Parth Auti, home"
              aria-current={isHome ? "page" : undefined}
            >
              <span aria-hidden="true" className="nav-dot" />
              <span className="hidden md:inline">{CONTACT.name}</span>
            </Link>

            <ul className="flex h-full items-center">
              {LINKS.map((l) => {
                const current =
                  l.route !== null && (pathname === l.route || pathname.startsWith(`${l.route}/`));
                return (
                  <li key={l.href} className={l.wide ? "hidden h-full sm:flex" : "flex h-full"}>
                    <Link
                      href={l.href}
                      aria-current={current ? "page" : undefined}
                      className="nav-link"
                    >
                      {l.label}
                    </Link>
                  </li>
                );
              })}
            </ul>

            <a href={`mailto:${CONTACT.email}`} className="btn nav-cta">
              Email<span className="max-[374px]:hidden">&nbsp;me</span>
            </a>
          </nav>
        </div>
      </div>
    </>
  );
}
