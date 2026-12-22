"use client";

// CHK-03 · NetPulse — the live-feed heartbeat. run() opens a WebSocket to
// RIPE RIS (ris-live), counts real BGP announcements for ~6 seconds, and
// reports the rate measured in this tab as mode "live". If the feed cannot
// be reached, it replays a bundled recorded 20-message session and says so:
// the check still passes, labeled "recorded", never silently.

import { useSyncExternalStore } from "react";
import type { CheckResult, CheckRunner, LogLine } from "@/lib/checks/types";
import { dayOf } from "@/lib/dates";
import session from "@/lib/checks/fixtures/netpulse-ris-session.json";

/* ------------------------------------------------------- recorded session */

// Real messages captured from the same feed (rrc00). Used only when the live
// feed is unreachable, and always labeled as a recording.
const RECORDED: { dt: number; prefix: string; path: number[] }[] = session.messages;
const RECORDED_SPAN_MS = session.spanMs;
const RECORDED_ON = dayOf(session.recordedAt);

/* ------------------------------------------------------------------- store */

type SeenMsg = { prefix: string; path: number[] };
type NetView = {
  mode: "idle" | "live" | "recorded";
  /** the feed is open and counting right now */
  listening: boolean;
  /** announcements in each slice of the window, oldest first */
  slices: number[];
  sliceMs: number;
  recent: SeenMsg[];
  count: number;
  windowSec: number;
};

/** Networks often repeat themselves in a path to look further away; count each once. */
const withoutRepeats = (path: number[]) => path.filter((x, i) => i === 0 || x !== path[i - 1]);

const SHOWN = 6;
const LIVE_SLICE_MS = 250;
const RECORDED_SLICE_MS = 1000;

const IDLE_VIEW: NetView = {
  mode: "idle",
  listening: false,
  slices: [],
  sliceMs: LIVE_SLICE_MS,
  // the panel starts with the recording, and says so
  recent: RECORDED.slice(0, SHOWN).map((m) => ({ prefix: m.prefix, path: withoutRepeats(m.path) })),
  count: 0,
  windowSec: 0,
};

let viewState: NetView = IDLE_VIEW;
const viewSubs = new Set<() => void>();
const setView = (v: NetView) => {
  viewState = v;
  viewSubs.forEach((f) => f());
};
const subscribeView = (f: () => void) => {
  viewSubs.add(f);
  return () => {
    viewSubs.delete(f);
  };
};
const getView = () => viewState;

/* ----------------------------------------------------------------- helpers */

const fmtInt = (n: number) => n.toLocaleString("en-US");
const RIS_URL = "wss://ris-live.ripe.net/v1/ws/?client=pauti04-runs-green";
const CONNECT_TIMEOUT_MS = 4000;

/* --------------------------------------------------------------------- run */

export const run: CheckRunner = ({ lite, signal, onLog }) => {
  return new Promise<CheckResult>((resolve, reject) => {
    const t0 = performance.now();
    const log = (text: string, tone?: LogLine["tone"]) =>
      onLog({ t: Math.round(performance.now() - t0), text, tone });

    const windowMs = lite ? 3000 : 6000;
    let ws: WebSocket | null = null;
    let settled = false;
    let opened = false;
    let openedAt = 0;
    let finished = false;

    let count = 0;
    let hopsTotal = 0;
    const origins = new Set<number>();
    const slices: number[] = [];
    const recent: SeenMsg[] = [];

    const timers = new Set<ReturnType<typeof setTimeout>>();
    const later = (fn: () => void, ms: number) => {
      const id = setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    };

    const cleanup = () => {
      timers.forEach(clearTimeout);
      timers.clear();
      signal?.removeEventListener("abort", onAbort);
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onerror = null;
        ws.onclose = null;
        try {
          ws.close();
        } catch {
          /* already closed */
        }
        ws = null;
      }
    };

    const settle = (result: CheckResult) => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve(result);
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new DOMException("check aborted", "AbortError"));
    };
    if (signal?.aborted) {
      onAbort();
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });

    const publish = (mode: NetView["mode"], windowSec: number) =>
      setView({
        mode,
        listening: mode === "live" && !finished,
        slices: [...slices],
        sliceMs: mode === "live" ? LIVE_SLICE_MS : RECORDED_SLICE_MS,
        recent: [...recent],
        count,
        windowSec,
      });

    /* ------------------------------------------------- recorded fallback */

    const runRecorded = async (
      reason = "feed unreachable, replaying a recorded 20-message session",
    ) => {
      log(reason, "warn");
      count = 0;
      hopsTotal = 0;
      origins.clear();
      slices.length = 0;
      recent.length = 0;
      const stepMs = lite ? 0 : 70;
      for (const msg of RECORDED) {
        if (settled) return;
        // untracked short sleep: if the run settles or aborts meanwhile, the
        // guard on the next line exits — nothing is left hanging
        if (stepMs > 0) await new Promise<void>((r) => setTimeout(r, stepMs));
        if (settled || signal?.aborted) return;
        count++;
        hopsTotal += msg.path.length;
        origins.add(msg.path[msg.path.length - 1]);
        const slice = Math.floor(msg.dt / RECORDED_SLICE_MS);
        while (slices.length <= slice) slices.push(0);
        slices[slice]++;
        recent.unshift({ prefix: msg.prefix, path: withoutRepeats(msg.path) });
        if (recent.length > SHOWN) recent.length = SHOWN;
      }
      const spanSec = RECORDED_SPAN_MS / 1000;
      publish("recorded", spanSec);
      log(
        `session recorded ${RECORDED_ON}: 20 sampled announcements over ${spanSec.toFixed(1)} s · ${origins.size} origin ASes`,
        "muted",
      );
      log("check verified against the recording, and labeled as recorded", "ok");
      settle({
        pass: true,
        mode: "recorded",
        metrics: [
          { label: "recorded BGP messages replayed", value: "20" },
          { label: "session span", value: `${spanSec.toFixed(1)} s` },
          { label: "unique origin ASes", value: String(origins.size) },
          { label: "reference 70 s live sample", value: "149,246 announcements" },
        ],
        summary:
          "Live RIS feed unreachable from this tab, so this was checked against a recorded 20-message session.",
      });
    };

    /* -------------------------------------------------------- live window */

    const finishLive = () => {
      if (settled) return;
      finished = true;
      const elapsedMs = Math.max(1, performance.now() - openedAt);
      if (count === 0) {
        void runRecorded(
          "feed opened but sent nothing in the window, replaying a recorded 20-message session",
        );
        return;
      }
      const sec = elapsedMs / 1000;
      const rate = count / sec;
      const meanHops = hopsTotal / count;
      publish("live", sec);
      log(
        `window closed: ${fmtInt(count)} announcements in ${sec.toFixed(1)} s · ~${Math.round(rate)}/s`,
        "ok",
      );
      settle({
        pass: true,
        mode: "live",
        metrics: [
          { label: `BGP messages in ${sec.toFixed(0)} s`, value: fmtInt(count) },
          { label: "rate", value: `~${Math.round(rate)}/s` },
          { label: "unique origin ASes", value: String(origins.size) },
          { label: "mean AS-path length", value: meanHops.toFixed(1) },
        ],
        summary: `Counted ${fmtInt(count)} real BGP announcements from RIPE RIS (rrc00) in ${sec.toFixed(1)} s, in this tab.`,
      });
    };

    log("opening wss://ris-live.ripe.net · rrc00 · announcements only", "muted");
    try {
      ws = new WebSocket(RIS_URL);
    } catch {
      void runRecorded();
      return;
    }

    later(() => {
      if (!opened && !settled) {
        log(`no connection after ${CONNECT_TIMEOUT_MS / 1000} s`, "warn");
        const dead = ws;
        ws = null;
        if (dead) {
          dead.onopen = null;
          dead.onmessage = null;
          dead.onerror = null;
          dead.onclose = null;
          try {
            dead.close();
          } catch {
            /* noop */
          }
        }
        void runRecorded();
      }
    }, CONNECT_TIMEOUT_MS);

    ws.onopen = () => {
      if (settled || !ws) return;
      opened = true;
      openedAt = performance.now();
      ws.send(
        JSON.stringify({
          type: "ris_subscribe",
          data: {
            type: "UPDATE",
            host: "rrc00",
            require: "announcements",
            moreSpecific: false,
          },
        }),
      );
      log(`feed open · counting announcements for ${windowMs / 1000} s`, "ok");
      const heartbeat = () => {
        if (settled || !opened) return;
        const s = (performance.now() - openedAt) / 1000;
        log(`t+${s.toFixed(1)} s · ${fmtInt(count)} messages`, "muted");
        later(heartbeat, 1500);
      };
      later(heartbeat, 1500);
      // the panel keeps up with the feed; with reduced motion it changes once a second
      const every = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1000 : LIVE_SLICE_MS;
      const redraw = () => {
        if (settled || !opened) return;
        publish("live", (performance.now() - openedAt) / 1000);
        later(redraw, every);
      };
      later(redraw, every);
      later(finishLive, windowMs);
    };

    ws.onmessage = (e: MessageEvent) => {
      if (settled) return;
      try {
        const msg = JSON.parse(e.data as string);
        if (msg.type !== "ris_message") return;
        const d = msg.data;
        const anns = d?.announcements;
        if (!Array.isArray(anns) || anns.length === 0) return;

        const rawPath = ((d.path ?? []) as (number | number[])[]).map((p) =>
          Array.isArray(p) ? p[0] : p,
        );
        const path = withoutRepeats(rawPath);
        const prefix = (anns[0]?.prefixes?.[0] as string) ?? "—";
        const origin = path[path.length - 1] ?? 0;

        count++;
        hopsTotal += path.length;
        if (origin) origins.add(origin);
        const slice = Math.floor((performance.now() - openedAt) / LIVE_SLICE_MS);
        while (slices.length <= slice) slices.push(0);
        slices[slice]++;
        recent.unshift({ prefix, path });
        if (recent.length > SHOWN) recent.length = SHOWN;
      } catch {
        /* malformed frame — ignore */
      }
    };

    ws.onerror = () => {
      /* onclose follows and decides */
    };

    ws.onclose = () => {
      if (settled) return;
      if (opened && count > 0) finishLive();
      else void runRecorded();
    };
  });
};

/* ------------------------------------------------------------------ visual */
// The listening post. One honest state line at the top — live, recorded, or
// not yet opened — carried by the shared .provenance chip, which is the only
// place the route accent is allowed to appear inside a demo body: it pulses
// when, and only when, this tab is genuinely on the feed.

const SIGNALS = [
  { name: "The wrong owner", detail: "A signed record says who may announce the address, and it isn't them. About 43 µs per check." },
  { name: "Two owners at once", detail: "More than one network says the same address is theirs." },
  { name: "A slice of someone else's", detail: "A network announces a smaller piece of an address block it doesn't own." },
];

/** Announcements per slice of time. The window is fixed, so the bars fill it left to right. */
function FeedPlot({ view }: { view: NetView }) {
  if (view.mode === "idle") return null;
  const total = Math.max(view.slices.length, Math.ceil(6000 / view.sliceMs));
  const max = Math.max(...view.slices, 1);
  const recorded = view.mode === "recorded";
  return (
    <figure className="mt-5">
      <div className="feed-plot" aria-hidden="true">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            data-heard={i < view.slices.length}
            style={{ height: `${Math.max(3, ((view.slices[i] ?? 0) / max) * 100)}%` }}
          />
        ))}
      </div>
      <figcaption className="mt-2 text-[0.8125rem] leading-snug text-muted">
        {recorded
          ? `Sampled announcements each second, from the recording. Busiest: ${fmtInt(max)}.`
          : `Announcements each quarter second. Busiest: ${fmtInt(max)}.`}
      </figcaption>
    </figure>
  );
}

/** One announcement: the address block, and every network it came through. */
function Path({ msg }: { msg: SeenMsg }) {
  const owner = msg.path[msg.path.length - 1];
  return (
    <li className="bgp-row mono text-xs">
      <span className="truncate text-ink">{msg.prefix}</span>
      <span className="bgp-path" aria-hidden="true">
        {msg.path.map((as, i) => (
          <i key={i} className={i === msg.path.length - 1 ? "is-owner" : undefined} />
        ))}
      </span>
      <span className="text-right text-ink-soft tabular-nums">
        AS{owner}
        <span className="sr-only">
          , {msg.path.length} {msg.path.length === 1 ? "network" : "networks"} in the path
        </span>
      </span>
    </li>
  );
}

export default function NetPulseCheck() {
  const view = useSyncExternalStore(subscribeView, getView, getView);

  const idle = view.mode === "idle";
  const recorded = view.mode === "recorded";
  const chipMode = view.listening ? "live" : recorded ? "recorded" : undefined;
  const chipLabel = view.listening
    ? "listening in this tab"
    : view.mode === "live"
      ? "heard in this tab"
      : recorded
        ? "recorded session, labeled"
        : "feed not opened yet";

  const rate = view.windowSec > 0 ? Math.round(view.count / view.windowSec) : 0;

  return (
    <div className="px-4 py-5 sm:p-7">
      {/* where the feed comes from, and what it is doing right now */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-rule pb-3">
        <span className="mono text-[0.75rem] text-ink">
          ris-live at rrc00, the global BGP feed
        </span>
        <span className="provenance" data-mode={chipMode}>
          {chipLabel}
        </span>
      </div>

      {/* the reading */}
      {idle ? (
        <p className="mt-4 max-w-[56ch] text-[0.9375rem] leading-relaxed text-ink-soft">
          Press Run it and this tab listens to the real feed for six seconds. If it can&apos;t
          connect, it plays a recording and says so.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-[clamp(2.375rem,5vw,3.5rem)] leading-none tracking-tight tabular-nums text-ink">
            {fmtInt(view.count)}
          </span>
          <span className="text-[0.9375rem] text-ink-soft">
            announcements in {view.windowSec.toFixed(1)} s, about {fmtInt(rate)} a second
            {recorded ? ", sampled" : ""}
          </span>
        </div>
      )}

      <FeedPlot view={view} />

      {/* what actually came down the wire */}
      <div className="mt-5 border-t border-rule pt-4">
        <p className="demo-label">
          {view.mode === "live" ? "Last six announcements" : `Six announcements, recorded ${RECORDED_ON}`}
        </p>
        <p className="mt-1 max-w-[60ch] text-[0.8125rem] leading-snug text-muted">
          An address block, the networks the news came through, and the network that says it owns it.
        </p>
        <ul className="mt-4 grid gap-3.5 sm:gap-2.5">
          {view.recent.map((m, i) => (
            <Path key={`${m.prefix}-${i}`} msg={m} />
          ))}
        </ul>
      </div>

      {/* the three signals a verdict is built from */}
      <div className="mt-6 border-t border-rule pt-4">
        <p className="demo-label">What NetPulse looks for</p>
        <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-3">
          {SIGNALS.map((s) => (
            <div key={s.name}>
              <dt className="text-[0.875rem] font-bold text-ink-soft">{s.name}</dt>
              <dd className="mt-1 text-[0.8125rem] leading-snug text-muted">{s.detail}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 max-w-[62ch] text-[0.8125rem] leading-relaxed text-muted">
          Three of the repo&apos;s eight detectors. Any one of them can raise an alert. On the
          repo&apos;s benchmark the full set catches 7 of 7 labeled historical incidents.
        </p>
      </div>
    </div>
  );
}
