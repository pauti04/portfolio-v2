import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { IBM_Plex_Mono, Special_Gothic, Special_Gothic_Expanded_One } from "next/font/google";

import SiteNav from "@/components/SiteNav";
import { CONTACT } from "@/lib/claims";
import "./globals.css";

// ---------------------------------------------------------------------------
// Type. All of it is downloaded at build and served from this site, each with a
// size-matched fallback so nothing jumps while it loads.
//
//   Special Gothic Expanded One   names, sections and big numbers
//   Special Gothic                everything you read (same family, normal width)
//   IBM Plex Mono                 code and data, inside the demos
//
// app/themes/livery.css maps them onto --font-display, --font-body, --font-mono.
// ---------------------------------------------------------------------------

const display = Special_Gothic_Expanded_One({
  variable: "--ff-display",
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

const gothic = Special_Gothic({
  variable: "--ff-gothic",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
  preload: true,
  fallback: ["ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "sans-serif"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--ff-plex-mono",
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
  preload: false,
  fallback: ["ui-monospace", "SFMono-Regular", "Menlo", "monospace"],
});

const FONT_VARS = `${display.variable} ${gothic.variable} ${plexMono.variable}`;

// The fixed site nav (components/SiteNav.tsx) is exactly this tall. It is
// published on <html> as --nav-h so any route can read it; the nav itself
// leaves a spacer of this height in the flow on every route except "/".
const NAV_H = "4.25rem";

// The site is served from a sub-path on GitHub Pages (see .github/workflows/
// pages.yml). Absolute metadata URLs have to know that, and Turbopack does not
// prefix the file-based icon routes with basePath, so the icons are named here
// by hand — they still point at the PNGs app/icon.tsx and app/apple-icon.tsx
// render into out/ at build.
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
// Canonical origin: the custom domain. GitHub redirects the old
// pauti04.github.io/portfolio-v2/ URL here once the CNAME is live.
const SITE_ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://pauti.dev";

const TITLE = "Parth Auti, software engineer, available now";
const DESCRIPTION =
  "Software engineer working on AI agent reliability and applied ML. Eight projects you can run on the page, from a flight recorder for agents to a matching engine. B.S. Computer Science, UNC Charlotte, December 2026.";

export const metadata: Metadata = {
  alternates: {
    canonical: "./",
    types: { "application/rss+xml": [{ url: `${BASE}/feed.xml`, title: `${CONTACT.name}, writing` }] },
  },
  metadataBase: new URL(`${BASE}/`, SITE_ORIGIN),
  title: TITLE,
  description: DESCRIPTION,
  // The social image is file-based: app/opengraph-image.tsx. Next resolves it
  // against metadataBase and attaches it to both og:image and twitter:image,
  // so neither block names it here.
  openGraph: {
    url: "./",
    type: "website",
    locale: "en_US",
    siteName: CONTACT.name,
    title: TITLE,
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
  icons: {
    icon: [
      { url: `${BASE}/icon`, type: "image/png", sizes: "32x32" },
      { url: `${BASE}/favicon.ico`, sizes: "any" },
    ],
    apple: [{ url: `${BASE}/apple-icon`, type: "image/png", sizes: "180x180" }],
  },
};

// Browser chrome in the colour at the top of the sky (app/themes/livery.css).
export const viewport: Viewport = {
  themeColor: "#A9C7F5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${FONT_VARS} h-full antialiased`}
      style={{ "--nav-h": NAV_H } as CSSProperties}
    >
      <body className="min-h-full flex flex-col">
        <SiteNav />
        {children}
      </body>
    </html>
  );
}
