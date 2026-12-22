import type { MetadataRoute } from "next";

import { WRITING } from "@/lib/claims";

// Static export: emitted as out/sitemap.xml at build. Every public route,
// with trailing slashes to match next.config's trailingSlash.
export const dynamic = "force-static";

const ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://pauti.dev";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

const ROUTES: { path: string; priority: number; lastModified?: string }[] = [
  { path: "/", priority: 1 },
  { path: "/cv/", priority: 0.8 },
  { path: "/writing/", priority: 0.6 },
  { path: "/proof/", priority: 0.6 },
  ...WRITING.map((w) => ({ path: `${w.href}/`, priority: 0.7, lastModified: w.date })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  return ROUTES.map(({ path, priority, lastModified }) => ({
    url: `${ORIGIN}${BASE}${path}`,
    changeFrequency: "monthly",
    ...(lastModified ? { lastModified } : {}),
    priority,
  }));
}
