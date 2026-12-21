// ----------------------------------------------------------------------------
// The globe as a drawing: sea, land, the route and the three stops. RouteGlobe
// (the opening) and JourneyGlobe (the road here) both turn it.
// ----------------------------------------------------------------------------

import { useId, type ComponentPropsWithoutRef } from "react";

import { R, SIZE, type Drawing, type LonLat } from "@/lib/globe";
import { CHAPTERS } from "@/lib/journey";

export const STOPS: LonLat[] = CHAPTERS.map((c) => c.at);

/** Pune and Manipal are 362 miles apart, so their labels go above and below. */
const LABEL_DY = [-10, 28, 32];

export default function GlobeArt({
  frame,
  reached = STOPS.length,
  className = "",
  ...rest
}: {
  frame: Drawing;
  /** how many of the stops to show */
  reached?: number;
} & ComponentPropsWithoutRef<"svg">) {
  const id = useId();
  // light falls from the top left on everything
  const lit = { gradientUnits: "userSpaceOnUse", cx: SIZE * 0.34, cy: SIZE * 0.28 } as const;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={`globe ${className}`}
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      width={SIZE}
      height={SIZE}
      {...rest}
    >
      <defs>
        <radialGradient id={`${id}air`} gradientUnits="userSpaceOnUse" cx={SIZE / 2} cy={SIZE / 2} r={R + 26}>
          <stop offset={R / (R + 26)} className="globe-air-near" />
          <stop offset="1" className="globe-air-far" />
        </radialGradient>
        <radialGradient id={`${id}sea`} {...lit} r={R * 1.45}>
          <stop offset="0" className="globe-sea-lit" />
          <stop offset="1" className="globe-sea-deep" />
        </radialGradient>
        <radialGradient id={`${id}land`} {...lit} r={R * 1.45}>
          <stop offset="0" className="globe-land-lit" />
          <stop offset="1" className="globe-land-deep" />
        </radialGradient>
      </defs>
      <circle fill={`url(#${id}air)`} cx={SIZE / 2} cy={SIZE / 2} r={R + 26} />
      <circle fill={`url(#${id}sea)`} cx={SIZE / 2} cy={SIZE / 2} r={R} />
      <path fill={`url(#${id}land)`} d={frame.land} />
      <path fill={`url(#${id}sea)`} d={frame.lakes} />
      <path className="globe-grid" d={frame.grid} />
      <path className="globe-route-under" d={frame.route} />
      <path className="globe-route" d={frame.route} />
      {frame.stops.slice(0, reached).map((s, i) => {
        if (!s.visible) return null;
        // near the right-hand edge the label goes on the inside
        const inside = s.x > SIZE * 0.66;
        return (
          <g key={CHAPTERS[i].id}>
            <circle className="globe-stop" cx={s.x} cy={s.y} r={9} />
            <text
              x={s.x + (inside ? -18 : i === 2 ? -10 : 18)}
              y={s.y + (inside && i === 0 ? 4 : LABEL_DY[i])}
              textAnchor={inside ? "end" : "start"}
              className="globe-label"
            >
              {CHAPTERS[i].city}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
