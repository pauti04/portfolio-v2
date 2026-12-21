"use client";

// ----------------------------------------------------------------------------
// The globe beside the road here, on wide screens. It follows the page: it sits
// over the city you are reading about, and the route draws itself while you
// scroll past each distance. Scroll back up and it goes back.
//
// Without JavaScript, or when a reader asks for less motion, it stays still and
// shows the whole route.
// ----------------------------------------------------------------------------

import { useEffect, useRef, useState } from "react";

import { between, draw, type View } from "@/lib/globe";
import { CHAPTERS, LEGS } from "@/lib/journey";
import GlobeArt, { STOPS } from "./GlobeArt";

const WHOLE = { frame: draw({ lon: -3, lat: 36 }, STOPS), reached: STOPS.length };

/** The part of the window you read at; things happen as they cross it. */
const EYE = 0.6;

export default function JourneyGlobe({ className = "" }: { className?: string }) {
  const [globe, setGlobe] = useState(WHOLE);
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const markers = LEGS.map((l) => document.getElementById(`leg-${l.id}`));
    const cities = CHAPTERS.slice(1).map((c) => document.getElementById(`chapter-${c.id}`));
    let raf = 0;
    let last = "";

    const paint = () => {
      raf = 0;
      if (!ref.current?.offsetParent) return; // not shown at this width
      const eye = window.innerHeight * EYE;
      const done = markers.map((m, i) => {
        const from = m?.getBoundingClientRect().top ?? 0;
        const to = cities[i]?.getBoundingClientRect().top ?? 1;
        return Math.max(0, Math.min(1, (eye - from) / (to - from)));
      });
      const key = done.map((d) => d.toFixed(3)).join();
      if (key === last) return;
      last = key;

      const leg = done[1] > 0 ? 1 : 0;
      const [lon, lat] = between(STOPS[leg], STOPS[leg + 1], done[leg]);
      // look from a little south, so the top of the long arc stays in view
      const view: View = { lon, lat: lat * 0.75 };
      setGlobe({
        frame: draw(view, STOPS, done),
        reached: 1 + done.filter((d) => d >= 1).length,
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      <GlobeArt frame={globe.frame} reached={globe.reached} />
    </div>
  );
}
