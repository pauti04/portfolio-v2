// ----------------------------------------------------------------------------
// The social card, 1200 × 630, drawn once at build. Same sky, same globe and
// the same words as the top of the homepage.
// ----------------------------------------------------------------------------

import { ImageResponse } from "next/og";

import { CONTACT } from "@/lib/claims";
import { R, SIZE, draw } from "@/lib/globe";
import { CHAPTERS, JOURNEY } from "@/lib/journey";

// `output: "export"` requires the route to say so.
export const dynamic = "force-static";

export const alt = `${CONTACT.name}. ${JOURNEY.spine}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// From app/themes/livery.css. The image renderer can't read CSS variables.
const SKY = "linear-gradient(to bottom, #a9c7f5, #c8daf6)";
const NAVY = "#0b1533";
const SEA = ["#2f8fe0", "#123f8f"];
const LAND = ["#a6f0cf", "#3fb58c"];

// The renderer needs real font files, so the two faces are fetched at build (an
// old Safari user agent makes Google Fonts answer with TrueType). If that
// fails, the card still builds in the renderer's own face.
const TTF_UA =
  "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1";

async function googleTtf(family: string, weight: number): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=${encodeURIComponent(family)}:wght@${weight}`,
      { headers: { "User-Agent": TTF_UA } },
    );
    if (!css.ok) return null;
    const m = (await css.text()).match(
      /src:\s*url\((https:[^)]+)\)\s*format\('(?:truetype|opentype)'\)/,
    );
    if (!m) return null;
    const ttf = await fetch(m[1]);
    return ttf.ok ? await ttf.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function OpenGraphImage() {
  const [wide, bold] = await Promise.all([
    googleTtf("Special Gothic Expanded One", 400),
    googleTtf("Special Gothic", 700),
  ]);
  const fonts = [
    ...(wide ? [{ name: "Wide", data: wide, weight: 400 as const, style: "normal" as const }] : []),
    ...(bold ? [{ name: "Gothic", data: bold, weight: 700 as const, style: "normal" as const }] : []),
  ];
  const globe = draw(
    { lon: -3, lat: 36 },
    CHAPTERS.map((c) => c.at),
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          backgroundImage: SKY,
          color: NAVY,
          fontFamily: "Gothic, sans-serif",
          fontWeight: 700,
        }}
      >
        <svg
          width={760}
          height={760}
          viewBox={`0 0 ${SIZE} ${SIZE}`}
          style={{ position: "absolute", left: 585, top: 20 }}
        >
          <defs>
            {[SEA, LAND].map(([lit, deep], i) => (
              <radialGradient
                key={deep}
                id={i ? "land" : "sea"}
                gradientUnits="userSpaceOnUse"
                cx={SIZE * 0.34}
                cy={SIZE * 0.28}
                r={R * 1.45}
              >
                <stop offset="0" stopColor={lit} />
                <stop offset="1" stopColor={deep} />
              </radialGradient>
            ))}
          </defs>
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R + 14} fill="#ffffff" fillOpacity={0.3} />
          <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="url(#sea)" />
          <path d={globe.land} fill="url(#land)" />
          <path d={globe.lakes} fill="url(#sea)" />
          <path d={globe.route} fill="none" stroke={NAVY} strokeWidth={11} strokeLinecap="round" />
          <path d={globe.route} fill="none" stroke="#ffffff" strokeWidth={6} strokeLinecap="round" />
          {globe.stops.map((s, i) => (
            <circle key={i} cx={s.x} cy={s.y} r={9} fill="#ffffff" stroke={NAVY} strokeWidth={3} />
          ))}
        </svg>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            width: 620,
            height: "100%",
            padding: "56px 0 52px 60px",
          }}
        >
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontFamily: "Wide, sans-serif",
              fontWeight: 400,
              fontSize: 150,
              lineHeight: 0.88,
              letterSpacing: -7,
            }}
          >
            {CONTACT.name.split(" ").map((w) => (
              <span key={w}>{w}</span>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: 38, lineHeight: 1.15, letterSpacing: -0.6 }}>
            Software engineer. Eight systems, each with a demo you can run.
          </div>
        </div>
      </div>
    ),
    { ...size, ...(fonts.length ? { fonts } : {}) },
  );
}
