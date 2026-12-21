"use client";

// ----------------------------------------------------------------------------
// The route on a globe you can turn. The first frame is in the static page, so
// it is there without JavaScript. After that it only moves when somebody moves
// it: drag it, or pick a city. Nothing spins on its own.
//
// The drawing is decoration for assistive technology. The route and the
// distances are in the text beside it, and the city buttons are real buttons.
// ----------------------------------------------------------------------------

import { useEffect, useRef, useState, type PointerEvent } from "react";

import { R, SIZE, draw, type View } from "@/lib/globe";
import { CHAPTERS, JOURNEY, LEGS } from "@/lib/journey";
import GlobeArt, { STOPS } from "./GlobeArt";

const HOME: View = { lon: -3, lat: 36 }; // every stop in view at once
const FIRST = draw(HOME, STOPS);

const miles = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
const ROUTE_LINE = LEGS.map((l) => `${miles(l.miles)} mi`).join(" + ");

const clampLat = (lat: number) => Math.max(-70, Math.min(70, lat));

export default function RouteGlobe({ className = "" }: { className?: string }) {
  const [frame, setFrame] = useState(FIRST);
  const [picked, setPicked] = useState<number | null>(null);
  const view = useRef<View>(HOME);
  const raf = useRef(0);
  const drag = useRef<{ x: number; y: number; from: View; scale: number } | null>(null);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const show = (v: View) => {
    view.current = v;
    setFrame(draw(v, STOPS));
  };

  const turnTo = (to: View) => {
    cancelAnimationFrame(raf.current);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return show(to);
    const from = view.current;
    const dLon = ((((to.lon - from.lon + 180) % 360) + 360) % 360) - 180;
    let started = 0;
    const step = (now: number) => {
      started ||= now;
      const p = Math.min(1, (now - started) / 900);
      const e = 1 - Math.pow(1 - p, 4);
      show({ lon: from.lon + dLon * e, lat: from.lat + (to.lat - from.lat) * e });
      if (p < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
  };

  const pick = (i: number) => {
    if (picked === i) {
      setPicked(null);
      return turnTo(HOME);
    }
    setPicked(i);
    turnTo({ lon: STOPS[i][0], lat: clampLat(STOPS[i][1]) });
  };

  const down = (e: PointerEvent<SVGSVGElement>) => {
    cancelAnimationFrame(raf.current);
    const width = e.currentTarget.getBoundingClientRect().width;
    // degrees per pixel at the middle of the globe, so it follows the finger
    const scale = 180 / Math.PI / ((R / SIZE) * width);
    drag.current = { x: e.clientX, y: e.clientY, from: view.current, scale };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    const next = {
      lon: d.from.lon - (e.clientX - d.x) * d.scale,
      lat: clampLat(d.from.lat + (e.clientY - d.y) * d.scale),
    };
    cancelAnimationFrame(raf.current);
    raf.current = requestAnimationFrame(() => show(next));
    if (picked !== null) setPicked(null);
  };
  const up = () => {
    drag.current = null;
  };

  return (
    <div className={className}>
      <p className="sr-only">{JOURNEY.spine}</p>
      <GlobeArt
        frame={frame}
        className="is-draggable"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      />

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        {CHAPTERS.map((c, i) => (
          <button
            key={c.id}
            type="button"
            className="chip"
            aria-pressed={picked === i}
            onClick={() => pick(i)}
          >
            {c.city}
          </button>
        ))}
      </div>
      <p className="meta mt-3 text-center text-[0.875rem] text-ink-soft" aria-live="polite">
        {picked === null
          ? `${ROUTE_LINE}, as the crow flies. Drag to turn it.`
          : `${CHAPTERS[picked].city}, ${CHAPTERS[picked].region}. ${CHAPTERS[picked].dates}.`}
      </p>
    </div>
  );
}
