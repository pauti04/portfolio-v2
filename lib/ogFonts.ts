// ----------------------------------------------------------------------------
// The two faces for the social cards. The image renderer needs real font files,
// so they are fetched at build (an old Safari user agent makes Google Fonts
// answer with TrueType). If that fails, the card still builds in the renderer's
// own face.
// ----------------------------------------------------------------------------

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

/** Options for ImageResponse: "Wide" for names, "Gothic" for everything else. */
export async function ogFonts() {
  const [wide, bold] = await Promise.all([
    googleTtf("Special Gothic Expanded One", 400),
    googleTtf("Special Gothic", 700),
  ]);
  const fonts = [
    ...(wide ? [{ name: "Wide", data: wide, weight: 400 as const, style: "normal" as const }] : []),
    ...(bold ? [{ name: "Gothic", data: bold, weight: 700 as const, style: "normal" as const }] : []),
  ];
  return fonts.length ? { fonts } : {};
}
