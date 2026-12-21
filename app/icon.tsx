// The favicon: the stop from the route, in the site's accent.
// Colours from app/themes/livery.css; the image renderer can't read variables.

import { ImageResponse } from "next/og";

// `output: "export"` requires the route to say so.
export const dynamic = "force-static";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#2346e6",
          borderRadius: 8,
        }}
      >
        <div
          style={{
            width: 28,
            height: 28,
            borderRadius: 14,
            background: "#6fe7b8",
            border: "4px solid #ffffff",
          }}
        />
      </div>
    ),
    size,
  );
}
