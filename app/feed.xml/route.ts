import { CONTACT, WRITING } from "@/lib/claims";

// Static export: emitted as out/feed.xml at build. RSS 2.0, newest first.
export const dynamic = "force-static";

const ORIGIN = process.env.NEXT_PUBLIC_SITE_ORIGIN ?? "https://pauti.dev";
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const HOME = `${ORIGIN}${BASE}`;

const xml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const items = WRITING.map(
    (w) => `    <item>
      <title>${xml(w.title)}</title>
      <link>${HOME}${w.href}/</link>
      <guid>${HOME}${w.href}/</guid>
      <pubDate>${new Date(`${w.date}T12:00:00Z`).toUTCString()}</pubDate>
      <description>${xml(w.summary)}</description>
    </item>`,
  ).join("\n");

  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${xml(CONTACT.name)}</title>
    <link>${HOME}/writing/</link>
    <atom:link href="${HOME}/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Things I built, and what I got wrong along the way.</description>
    <language>en-us</language>
${items}
  </channel>
</rss>
`,
    { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } },
  );
}
