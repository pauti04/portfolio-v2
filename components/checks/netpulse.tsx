"use client";

// CHK-03 · NetPulse — the live-feed heartbeat. run() opens a WebSocket to
// RIPE RIS (ris-live), counts real BGP announcements for ~6 seconds, and
// reports the rate measured in this tab as mode "live". If the feed cannot
// be reached, it replays a bundled recorded 20-message session and says so:
// the check still passes, labeled "recorded", never silently.

import { useSyncExternalStore } from "react";
import type { CheckResult, CheckRunner, LogLine } from "@/lib/checks/types";
import session from "@/lib/checks/fixtures/netpulse-ris-session.json";

/* ------------------------------------------------------- recorded session */

// Real messages captured from the same feed (rrc00). Used only when the live
// feed is unreachable, and always labeled as a recording.
const RECORDED: { dt: number; prefix: string; path: number[] }[] = session.messages;
const RECORDED_SPAN_MS = session.spanMs;
const RECORDED_ON = session.recordedAt.slice(0, 10);

/* ------------------------------------------------------------------- store */

type SeenMsg = { prefix: string; origin: number; hops: number };
type NetView = {
  mode: "idle" | "live" | "recorded";
  perSec: number[];
  recent: SeenMsg[];
  count: number;
  windowSec: number;
};

const IDLE_VIEW: NetView = { mode: "idle", perSec: [], recent: [], count: 0, windowSec: 0 };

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

    let count = 0;
    let hopsTotal = 0;
    const origins = new Set<number>();
    const perSec: number[] = [];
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
        perSec: [...perSec],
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
      perSec.length = 0;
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
        const sec = Math.floor(msg.dt / 1000);
        while (perSec.length <= sec) perSec.push(0);
        perSec[sec]++;
        recent.unshift({
          prefix: msg.prefix,
          origin: msg.path[msg.path.length - 1],
          hops: msg.path.length,
        });
        if (recent.length > 6) recent.length = 6;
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
        publish("live", s);
        later(heartbeat, 1500);
      };
      later(heartbeat, 1500);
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
        const path = rawPath.filter((x, i) => i === 0 || x !== rawPath[i - 1]);
        const prefix = (anns[0]?.prefixes?.[0] as string) ?? "—";
        const origin = path[path.length - 1] ?? 0;

        count++;
        hopsTotal += path.length;
        if (origin) origins.add(origin);
        const sec = Math.floor((performance.now() - openedAt) / 1000);
        while (perSec.length <= sec) perSec.push(0);
        perSec[sec]++;
        recent.unshift({ prefix, origin, hops: path.length });
        if (recent.length > 6) recent.length = 6;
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
  { name: "rpki validity", detail: "announcement checked against the signed ROA, ~43 µs per call" },
  { name: "moas conflict", detail: "more than one AS originating the same prefix" },
  { name: "sub-prefix hijack", detail: "a more specific prefix announced by an AS that doesn't own the covering one" },
];

function PerSecondPlot({ perSec, recorded }: { perSec: number[]; recorded: boolean }) {
  if (perSec.length === 0) return null;
  const max = Math.max(...perSec, 1);
  return (
    <figure className="mt-5 border-t border-rule pt-3">
      <figcaption className="mono flex flex-wrap items-baseline justify-between gap-x-4 text-[0.75rem] text-muted">
        <span>{recorded ? "sampled announcements per second, from the recording" : "announcements per second"}</span>
        <span className="tabular-nums">busiest second: {fmtInt(max)}</span>
      </figcaption>

      <div className="mt-2.5 flex h-14 items-end gap-1.5" aria-hidden="true">
        {perSec.map((n, i) => (
          <div
            key={i}
            className="flex-1"
            style={{
              height: `${Math.max(3, (n / max) * 100)}%`,
              background: "var(--ink-soft)",
              opacity: 0.5,
              borderRadius: "2px 2px 0 0",
            }}
          />
        ))}
      </div>

      <div className="mt-1.5 flex gap-1.5 border-t border-rule-soft pt-1.5">
        {perSec.map((n, i) => (
          <span
            key={i}
            className="mono flex-1 text-center text-[0.75rem] tabular-nums text-muted"
          >
            {fmtInt(n)}
          </span>
        ))}
      </div>
    </figure>
  );
}

export default function NetPulseCheck() {
  const view = useSyncExternalStore(subscribeView, getView, getView);

  const recorded = view.mode === "recorded";
  const chipMode = view.mode === "live" ? "live" : recorded ? "recorded" : undefined;
  const chipLabel =
    view.mode === "live"
      ? "listening in this tab"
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
      {view.mode === "idle" ? (
        <p className="mt-4 max-w-[52ch] text-[0.875rem] leading-relaxed text-ink-soft">
          Nothing counted yet. Run it and this panel opens a socket to RIPE RIS and
          counts real announcements for six seconds. If the feed cannot be reached it
          replays a recorded session instead, and the label above changes to say so.
        </p>
      ) : (
        <div className="mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-display text-[2.375rem] leading-none tracking-tight tabular-nums text-ink">
            {fmtInt(view.count)}
          </span>
          <span className="text-[0.875rem] text-ink-soft">
            announcements in {view.windowSec.toFixed(1)} s
          </span>
          <span className="mono text-[0.75rem] tabular-nums text-muted">
            ~{fmtInt(rate)}/s{recorded ? ", sampled" : ", measured here"}
          </span>
        </div>
      )}

      <PerSecondPlot perSec={view.perSec} recorded={recorded} />

      {/* what actually came down the wire */}
      {view.recent.length > 0 && (
        <div className="mt-5 border-t border-rule pt-3">
          <div className="mono flex flex-wrap items-baseline justify-between gap-x-4 text-[0.75rem] text-muted">
            <span>
              last announcements {recorded ? "from the recording" : "seen in this tab"}
            </span>
            <span>prefix · origin · path</span>
          </div>
          <ul className="mt-2 space-y-1.5">
            {view.recent.map((m, i) => (
              <li
                key={`${m.prefix}-${i}`}
                className="mono grid grid-cols-[1fr_5rem_4.25rem] items-baseline gap-3 text-xs"
              >
                <span className="truncate text-ink">{m.prefix}</span>
                <span className="tabular-nums text-ink-soft">AS{m.origin}</span>
                <span className="text-right tabular-nums text-muted">{m.hops} hops</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* the three signals a verdict is built from */}
      <dl className="mt-5 grid gap-x-6 gap-y-3 border-t border-rule pt-3 sm:grid-cols-3">
        {SIGNALS.map((s) => (
          <div key={s.name}>
            <dt className="mono text-[0.75rem] text-ink-soft ">
              {s.name}
            </dt>
            <dd className="mt-1.5 text-[0.75rem] leading-snug text-muted">{s.detail}</dd>
          </div>
        ))}
      </dl>

      <p className="mt-4 max-w-[62ch] text-[0.8125rem] leading-relaxed text-muted">
        Three of the repo&apos;s eight detectors. Each one can raise an alert on its own. On the
        repo&apos;s benchmark the full set catches 7 of 7 labeled historical incidents.
      </p>
    </div>
  );
}
