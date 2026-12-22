// ----------------------------------------------------------------------------
// Titles, descriptions and share tags. Next replaces `openGraph` and `twitter`
// whole when a page sets them, and hands down the homepage's when it doesn't,
// so every page goes through here to be shared under its own name.
// ----------------------------------------------------------------------------

import type { Metadata } from "next";

import { CONTACT, WRITING } from "@/lib/claims";

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const FEED = { "application/rss+xml": [{ url: `${BASE}/feed.xml`, title: `${CONTACT.name}, writing` }] };

/** A page that shares the homepage's picture. */
export function pageMetadata(title: string, description: string): Metadata {
  const images = [{ url: `${BASE}/opengraph-image`, width: 1200, height: 630, alt: CONTACT.name }];
  return {
    title,
    description,
    alternates: { canonical: "./", types: FEED },
    openGraph: { url: "./", type: "website", locale: "en_US", siteName: CONTACT.name, title, description, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** A post. Its picture is the opengraph-image.tsx beside it. */
export function postMetadata(slug: string): Metadata {
  const { title, summary: description, date } = WRITING.find((w) => w.slug === slug)!;
  return {
    title,
    description,
    alternates: { canonical: "./", types: FEED },
    openGraph: {
      url: "./",
      type: "article",
      locale: "en_US",
      siteName: CONTACT.name,
      title,
      description,
      publishedTime: date,
      authors: [CONTACT.name],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
