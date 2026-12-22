// ----------------------------------------------------------------------------
// The social card for a post, 1200 × 630: its title on its project's colour.
// Each post's opengraph-image.tsx is a few lines that call this.
// ----------------------------------------------------------------------------

import { ImageResponse } from "next/og";

import { CONTACT, WRITING, claimBySlug } from "@/lib/claims";
import { ogFonts } from "@/lib/ogFonts";
import { projectAccent } from "@/lib/projectColors";

export const CARD_SIZE = { width: 1200, height: 630 };
const NAVY = "#0b1533";

export async function postCard(slug: string) {
  const post = WRITING.find((w) => w.slug === slug)!;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "60px 64px 56px",
          background: projectAccent(post.project),
          color: NAVY,
          fontFamily: "Gothic, sans-serif",
          fontWeight: 700,
        }}
      >
        <div style={{ display: "flex", fontFamily: "Wide, sans-serif", fontWeight: 400, fontSize: 44, letterSpacing: -1 }}>
          {claimBySlug(post.project).name}
        </div>
        <div style={{ display: "flex", fontSize: 92, lineHeight: 1.02, letterSpacing: -3 }}>
          {post.title}
        </div>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: `4px solid ${NAVY}`,
            paddingTop: 24,
            fontSize: 32,
          }}
        >
          <span>{CONTACT.name}</span>
          <span>pauti.dev</span>
        </div>
      </div>
    ),
    { ...CARD_SIZE, ...(await ogFonts()) },
  );
}
