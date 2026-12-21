// The same mark as app/icon.tsx at 180 px for the iOS home screen, square
// because iOS rounds the corners itself.

import { ImageResponse } from "next/og";

// `output: "export"` requires the route to say so.
export const dynamic = "force-static";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
        }}
      >
        <div
          style={{
            width: 104,
            height: 104,
            borderRadius: 52,
            background: "#6fe7b8",
            border: "20px solid #ffffff",
          }}
        />
      </div>
    ),
    size,
  );
}
