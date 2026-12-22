// ----------------------------------------------------------------------------
// All page content. Every number here was checked against its project's own
// repo on 2026-12-21. `source` is required on every row, so a number without a
// link to where it comes from doesn't compile. /proof prints all of them.
// ----------------------------------------------------------------------------

export const CHECK_SLUGS = [
  "reflight",
  "chaincheck",
  "chaincheck-action",
  "bourse",
  "netpulse",
  "costdna",
  "dispatch",
  "rasoibot",
] as const;

export type CheckSlug = (typeof CHECK_SLUGS)[number];

/**
 * What kind of evidence stands behind a number.
 *   measured  the repo has the benchmark, script or result file it came from
 *   code      a property you can read in the source
 *   stated    written in the repo, but without the raw data next to it
 */
export type ProofKind = "measured" | "code" | "stated";

export type EvidenceRow = {
  metric: string;
  value: string;
  note: string;
  kind: ProofKind;
  source: { label: string; href: string };
};

const gh = (repo: string, path: string, label: string) => ({
  label,
  href: `https://github.com/pauti04/${repo}${path}`,
});

export type Claim = {
  /** "CHK-01" … "CHK-07" */
  id: string;
  slug: CheckSlug;
  name: string;
  /** Card prominence — CHK-01 largest, CHK-07 smallest. */
  size: "xl" | "lg" | "md" | "sm";
  /** What it is for, in words that need no background in the field. */
  plain: string;
  /** The hosted app, only where one answers. `slow` is said next to the link. */
  live?: { label: string; href: string; slow?: string };
  evidence: EvidenceRow[];
  /** One dry line on how the reference numbers were measured. */
  methodology: string;
  /** Rendered italic after "Limits:". */
  limits: string;
  /** Footer of the VERIFY section: "your device: X · reference: Y". */
  reference: string;
  /** Figure-frame chrome. */
  figure: { n: number; caption: string };
  source: string;
  reproduce: string;
};

export const CLAIMS: Claim[] = [
  {
    id: "CHK-01",
    slug: "reflight",
    name: "Reflight",
    size: "xl",
    plain:
      "When an AI agent does something wrong, there's usually no record of how it got there. Reflight saves every step of a run, so you can play it back offline and turn the failure into a test.",
    live: { label: "Step through a real failure", href: "https://pauti04.github.io/reflight-demo/" },
    evidence: [
      { metric: "to replay a whole run", value: "~7 ms", note: "offline, byte for byte the same, for $0.00",
        kind: "stated", source: gh("reflight", "#what-you-get", "README, What you get") },
      { metric: "to record an agent", value: "3 lines", note: "wrap the client, wrap the tools, end the session",
        kind: "code", source: gh("reflight", "#instrument-your-own-agent--3-lines", "README, Instrument your own agent") },
      { metric: "to turn a failed run into a test", value: "1 command", note: "it writes a test file you can edit, and pytest runs it with the rest",
        kind: "code", source: gh("reflight", "#every-failure-becomes-a-regression-test", "README, Every failure becomes a regression test") },
      { metric: "case-study catch rate", value: "15/15", note: "one 15-line assertion over the recordings, every run",
        kind: "measured", source: gh("reflight", "/blob/main/docs/case-study.md#what-caught-it", "docs/case-study.md") },
      { metric: "what the LLM judge caught", value: "9/15", note: "5 of 5, then 3 of 5, then 1 of 5, on identical failures",
        kind: "measured", source: gh("reflight", "/blob/main/docs/case-study.md#what-caught-it", "docs/case-study.md") },
    ],
    methodology:
      "Replay timing is the repo's own figure. The case study is written up in docs/case-study.md, and five of its fifteen recordings are committed (sched-000 to sched-004).",
    limits:
      "Replay is deterministic for the recorded path. It is not time travel for arbitrary code changes.",
    reference: "The repo's own figure: a full-run replay takes ~7 ms and costs $0.00.",
    figure: {
      n: 1,
      caption:
        "A failed run from the repo, replayed call by call, followed by this site's own build-verification run.",
    },
    source: "https://github.com/pauti04/reflight",
    reproduce: "git clone https://github.com/pauti04/reflight && cd reflight && pytest",
  },
  {
    id: "CHK-02",
    slug: "chaincheck",
    name: "ChainCheck",
    size: "lg",
    plain:
      "A language model can put a true sentence and a made-up one in the same answer. ChainCheck splits the answer into claims, checks each one, and marks the ones that don't hold up.",
    evidence: [
      { metric: "flags that were right", value: "94%", note: "500 answers from HaluEval-QA, half of them made up. Precision 0.936, recall 0.644, F1 0.763",
        kind: "measured", source: gh("chaincheck", "/blob/main/judge_eval_results.json", "judge_eval_results.json") },
      { metric: "faster on clear-cut inputs", value: "~19×", note: "60 ms for the local NLI check against 1,113 ms for the judge. Precision on that path is 0.81, down from 0.94",
        kind: "measured", source: gh("chaincheck", "#benchmark-results", "README, Benchmark results") },
      { metric: "lines of your code to change", value: "0", note: "it runs as a drop-in OpenAI proxy, so you only swap the base URL",
        kind: "code", source: gh("chaincheck", "#openai-compatible-proxy", "README, OpenAI-compatible proxy") },
      { metric: "distribution", value: "PyPI", note: "pip install chaincheck. A GitHub Action wraps the same core",
        kind: "code", source: { label: "pypi.org/project/chaincheck", href: "https://pypi.org/project/chaincheck/" } },
    ],
    methodology:
      "HaluEval-QA restricted to n=500 with a balanced 50/50 split, judged by gpt-4o-mini. The eval harness and the four-method comparison are in the repo.",
    limits:
      "Recall is 64%, so roughly a third of hallucinations get through. The demo replays recorded detector output, because a browser tab can't run the models.",
    reference: "The repo's own figures: the local NLI check averages 60 ms, the LLM judge 1,113 ms.",
    figure: { n: 2, caption: "Real output from ChainCheck's local detector, claim by claim, including one it misses. Six recorded TruthfulQA samples from the LLM judge sit alongside." },
    source: "https://github.com/pauti04/chaincheck",
    reproduce: "pip install chaincheck",
  },
  {
    id: "CHK-03",
    slug: "chaincheck-action",
    name: "ChainCheck Action",
    size: "lg",
    plain:
      "A pull request can say one thing and do another. This reads the description next to the code changes and can stop the merge when they don't match.",
    evidence: [
      { metric: "default threshold", value: "0.70", note: "the step exits 1 when the description's overall score reaches it",
        kind: "code", source: gh("chaincheck-action", "/blob/main/action.yml", "action.yml") },
      { metric: "sample PR, every claim wrong", value: "exit 1", note: "scored 0.99, so it was blocked",
        kind: "measured", source: gh("chaincheck-action", "/blob/main/entrypoint.py", "entrypoint.py, and the demo above") },
      { metric: "sample PR, one claim in three wrong", value: "exit 0", note: "scored 0.33, under the default threshold, so it got through",
        kind: "measured", source: gh("chaincheck-action", "/blob/main/entrypoint.py", "entrypoint.py, and the demo above") },
    ],
    methodology:
      "Same detection core as ChainCheck, wired to a GitHub Actions step that reads the PR description and the diff. The score adds up the confidence of every failing claim and divides by the number of claims. The three PRs are samples, scored with the local detector.",
    limits:
      "The score is averaged over the whole description, so a single false claim among several true ones can pass at the default. A lower threshold catches it.",
    reference: "From action.yml: the default threshold is 0.7. Given the same scores, the gate always makes the same decision.",
    figure: { n: 3, caption: "The gate, run over three sample PRs. Move the threshold and watch the exit code." },
    source: "https://github.com/pauti04/chaincheck-action",
    reproduce: "uses: pauti04/chaincheck-action@v1",
  },
  {
    id: "CHK-04",
    slug: "bourse",
    name: "Bourse",
    size: "md",
    plain:
      "The part of an exchange that pairs buyers with sellers: best price first, then whoever got there first. I built it to learn how to make that fast without getting it wrong.",
    evidence: [
      { metric: "order in, answer out", value: "~225 ns", note: "in one process, for a market order into an empty book. ~424 ns when it trades",
        kind: "measured", source: gh("bourse", "#headline-numbers", "README, Headline numbers") },
      { metric: "saving 256 orders at once", value: "187–245×", note: "faster than syncing the write-ahead log after each one. The log replays byte for byte",
        kind: "measured", source: gh("bourse", "#headline-numbers", "README, Headline numbers") },
      { metric: "memory allocations while matching", value: "0", note: "over 1,000 pairs of orders at an existing price, counted by a custom allocator",
        kind: "measured", source: gh("bourse", "#what-this-demonstrates", "README, What this demonstrates") },
      { metric: "matcher walks 1000 price levels", value: "~94 µs", note: "~10M trades/sec on the matcher alone. TCP-bounded end-to-end, ~88k orders/sec",
        kind: "measured", source: gh("bourse", "#headline-numbers", "README, Headline numbers") },
      { metric: "TCP RTT loopback p50 / p99", value: "~78 µs / ~307 µs", note: "through the multi-client server, with nothing written to disk",
        kind: "measured", source: gh("bourse", "#headline-numbers", "README, Headline numbers") },
    ],
    methodology:
      "Release-build Rust on an Apple M-series laptop against the repo's own bench harness. The matcher rate and the TCP end-to-end rate are two different measurements and are not merged.",
    limits:
      "The write-ahead log is tested but not connected to the server yet, so the round-trip times don't include saving an order. The engine in this tab is a TypeScript port, not the Rust one.",
    reference: "The repo's own figures, M-series, release build: ~225 ns in-process, and a 1000-level walk in ~94 µs.",
    figure: { n: 4, caption: "A price-time-priority burst match, executed in this tab." },
    source: "https://github.com/pauti04/bourse",
    reproduce: "git clone https://github.com/pauti04/bourse && cd bourse && cargo bench",
  },
  {
    id: "CHK-05",
    slug: "netpulse",
    name: "NetPulse",
    size: "md",
    plain:
      "Networks tell each other which addresses they can reach, and mostly take each other's word for it. NetPulse listens to those announcements and flags the ones that look like a mistake or a hijack.",
    live: {
      label: "Open the live monitor",
      href: "https://netpulse-live.onrender.com",
      slow: "It sleeps when nobody is using it, and takes about 20 seconds to wake up.",
    },
    evidence: [
      { metric: "past incidents caught", value: "7 / 7", note: "every incident in the repo's benchmark. The bundled demo runs in ~1 s with no API keys",
        kind: "measured", source: gh("netpulse", "/blob/main/BENCHMARK.md#per-incident-outcomes", "BENCHMARK.md, Per-incident outcomes") },
      { metric: "to check one announcement", value: "~43 µs", note: "against 859,000 signed ownership records (RPKI), with a warm cache",
        kind: "measured", source: gh("netpulse", "/blob/main/BENCHMARK.md#performance", "BENCHMARK.md, Performance") },
      { metric: "speed-up over my first version", value: "500×", note: "~22 ms down to ~43 µs. A scan of every record became one dictionary lookup per prefix length",
        kind: "measured", source: gh("netpulse", "/commit/c4f9d0b", "commit c4f9d0b") },
      { metric: "announcements in a 70-second sample", value: "149,246", note: "live RIPE RIS global feed, ~1,800 updates/sec",
        kind: "stated", source: gh("netpulse", "#live-monitor", "README, Live monitor") },
    ],
    methodology:
      "Measured on one Apple M-series laptop against 859k real VRPs. The incident benchmark uses archived RIPE RIS data. Methodology in BENCHMARK.md and PERFORMANCE.md.",
    limits:
      "Seven incidents is a small benchmark, and I picked them from the historical record. The live check needs the RIPE RIS feed to be reachable. When it isn't, a labeled recording plays instead.",
    reference: "The repo's own figures: an RPKI validate takes ~43 µs, and the bundled demo runs in ~1 s.",
    figure: { n: 5, caption: "The live feed from RIPE RIS, a public project that records routing announcements from around the internet." },
    source: "https://github.com/pauti04/netpulse",
    reproduce: "git clone https://github.com/pauti04/netpulse  # methodology in BENCHMARK.md",
  },
  {
    id: "CHK-06",
    slug: "costdna",
    name: "CostDNA",
    size: "sm",
    plain:
      "A cloud bill lists every machine, and often nobody has written down which team owns it. CostDNA works out the likely owner from how each one is used, then writes the missing labels back.",
    live: { label: "Open the live app", href: "https://cost-dna.vercel.app" },
    evidence: [
      { metric: "AWS spend that's typically untagged", value: "40–60%", note: "the gap CostDNA closes",
        kind: "stated", source: gh("CostDNA", "#readme", "README") },
      { metric: "correct on a real AWS account", value: "13/15", note: "a small Terraform-built account with 15 labeled resources. 5-fold cross-validation gives 80% ± 27%",
        kind: "measured", source: gh("CostDNA", "#engineering-pipeline-validation--real-aws", "README, real AWS") },
      { metric: "raw cost report → per-team breakdown", value: "90 s", note: "end to end, and no data leaves the account",
        kind: "stated", source: gh("CostDNA", "#readme", "README") },
      { metric: "bill coverage, by design", value: "~95%", note: "what a FinOps tool can explain once the inferred tags are written back. This is coverage, not accuracy",
        kind: "stated", source: gh("CostDNA", "#what-costdna-is", "README, What CostDNA is") },
      { metric: "the leakage-audit correction", value: "97% → 6.9%", note: "my best score on 100 classes before and after the audit. Random is 1%, and both numbers are published",
        kind: "measured", source: gh("CostDNA", "#the-audit-that-turned-a-97-headline-into-a-69-honest-number", "README, the audit") },
      { metric: "the same audit on Microsoft's Philly trace", value: "34% → 11%", note: "GraphSAGE on 117K jobs and 15 clusters, before and after removing the user link",
        kind: "measured", source: gh("CostDNA", "/blob/main/docs/paper/leakage.tex", "docs/paper/leakage.tex") },
    ],
    methodology:
      "Behavioral accuracy is measured on the Azure Public Dataset (2.6M VMs) after a leakage audit removed the columns that gave the answer away.",
    limits:
      "The post-audit behavioral accuracy is 6.9%. The 97% was label propagation reading a leaked column, and that method fell to 1% once the column was gone.",
    reference: "The repo's own figure: 90 s from a raw cost report to a per-team breakdown.",
    figure: { n: 6, caption: "Attribution over two synthetic CloudTrail windows. The totals have to reconcile." },
    source: "https://github.com/pauti04/CostDNA",
    reproduce: "git clone https://github.com/pauti04/CostDNA",
  },
  {
    id: "CHK-07",
    slug: "dispatch",
    name: "Dispatch",
    size: "md",
    plain:
      "It collects tech stories from six sources, keeps the few that matter for the job you do, and says why each one made it in.",
    live: { label: "Read a sample edition", href: "https://dispatch-six-rho.vercel.app/demo" },
    evidence: [
      { metric: "stories read for the sample edition", value: "118", note: "from Hacker News, Show HN, GitHub, Lobsters, Reddit and arXiv. Grouped and cut to 30, and the model chose 4 of those",
        kind: "code", source: gh("dispatch", "/blob/main/client/public/sample-brief.json", "sample-brief.json") },
      { metric: "to the first headline", value: "~800 ms", note: "from submitting the form, with the brief streamed as it's written",
        kind: "stated", source: gh("dispatch", "#-streaming-sse-generation-not-a-10-second-wait", "README, Streaming SSE generation") },
      { metric: "tests in the server suite", value: "41", note: "vitest, reproduced locally 2026-09-13. The repo runs them in CI",
        kind: "measured", source: gh("dispatch", "/tree/main/server/tests", "server/tests") },
      { metric: "stories it kept", value: "4", note: "in three sections, each with a line on why it matters",
        kind: "code", source: gh("dispatch", "/blob/main/client/public/sample-brief.json", "sample-brief.json") },
      { metric: "Lighthouse Best Practices", value: "100", note: "on five key routes, with 0 accessibility violations in the repo's own audit",
        kind: "stated", source: gh("dispatch", "#quality-bar", "README, Quality bar") },
    ],
    methodology:
      "Solo-built end to end: React + Vite client, Express + Postgres (Neon) server, gpt-4o-mini generation, Resend for delivery, Sentry and PostHog for observability, Expo for the mobile shell. You pick a role first, and the brief streams in over Server-Sent Events, laid out like a newspaper. Every count above is read from the committed sample edition. The test count is the server's vitest suite, run here.",
    limits:
      "The panel replays a committed real edition at a simulated cadence. It does not generate one. The ~800 ms first-headline figure and the Lighthouse / a11y audits are the repo's own reports, and were not measured here.",
    reference: "The repo's own report: first headline in ~800 ms server-side, Lighthouse Best Practices 100, 0 a11y violations. Live at dispatch-six-rho.vercel.app/demo.",
    figure: { n: 7, caption: "A real edition, replayed as the server streams it: start, deltas, complete." },
    source: "https://github.com/pauti04/dispatch",
    reproduce: "git clone https://github.com/pauti04/dispatch && cd dispatch/server && npx vitest run",
  },
  {
    id: "CHK-08",
    slug: "rasoibot",
    name: "RasoiBot",
    size: "sm",
    plain:
      "Tell it what's in your kitchen. It finds an Indian dish you can cook, and lists what you'd still have to buy.",
    live: { label: "Open the live app", href: "https://rasoi-bot-clean.vercel.app" },
    evidence: [
      { metric: "recipes in this demo", value: "12", note: "from the app's own recipes.json, paneer butter masala to gobi manchurian",
        kind: "code", source: gh("RasoiBot-clean", "/blob/main/server/recipes.json", "server/recipes.json") },
      { metric: "API calls in this demo", value: "0", note: "the lookup is local. The full app asks an OpenAI model when nothing matches",
        kind: "code", source: gh("portfolio-v2", "/blob/main/components/checks/rasoibot.tsx", "components/checks/rasoibot.tsx") },
    ],
    methodology:
      "Set-intersection over a hand-curated recipe index. There is no benchmark to report.",
    limits:
      "This is the pantry lookup only. The app itself is React and Express, with a pantry, a shopping list and an AI fallback.",
    reference: "Reference: the lookup is O(recipes × ingredients) over an index of 12.",
    figure: { n: 8, caption: "A pantry-to-recipe lookup. The smallest thing on this page." },
    source: "https://github.com/pauti04/RasoiBot-clean",
    reproduce: "git clone https://github.com/pauti04/RasoiBot-clean && cd RasoiBot-clean/client && npm install && npm run dev",
  },
];

export const claimBySlug = (slug: CheckSlug): Claim =>
  CLAIMS.find((c) => c.slug === slug)!;

// ----------------------------------------------------------------------------
// Writing, newest first. Each slug has a page in app/writing/<slug>. The post
// shell, the index, the sitemap and the homepage all read from here.
// ----------------------------------------------------------------------------

export type WritingEntry = {
  slug: string;
  /** the project it is about */
  project: CheckSlug;
  href: string;
  title: string;
  summary: string;
  date: string;
  minutes: number;
};

export const WRITING: WritingEntry[] = [
  {
    slug: "bourse-group-commit",
    project: "bourse",
    href: "/writing/bourse-group-commit",
    title: "Saving an order takes 8,000 times longer than matching it",
    summary:
      "My matching engine pairs two orders in 424 nanoseconds. Getting one safely onto disk takes 3.4 milliseconds. What sharing that wait does, and what the server still doesn't do.",
    date: "2026-12-21",
    minutes: 4,
  },
  {
    slug: "costdna-label-leakage",
    project: "costdna",
    href: "/writing/costdna-label-leakage",
    title: "One line of pandas took my accuracy from 97% to 6.9%",
    summary:
      "A model that guesses who owns a cloud machine scored 97% on Microsoft's Azure trace. It was looking up the answer. How I found the leak, and the same problem in two more public datasets.",
    date: "2026-12-21",
    minutes: 4,
  },
  {
    slug: "chaincheck-nli-prefilter",
    project: "chaincheck",
    href: "/writing/chaincheck-nli-prefilter",
    title: "What a 19× faster hallucination check misses",
    summary:
      "ChainCheck can answer in 60 ms and skip the LLM judge. On 500 test answers, the fast check was wrong 165 times and asked for a second opinion on one of them.",
    date: "2026-12-21",
    minutes: 4,
  },
  {
    slug: "fifteen-green-runs",
    project: "reflight",
    href: "/writing/fifteen-green-runs",
    title: "Fifteen green runs booked a meeting on a Sunday",
    summary:
      "A scheduling agent passed every check on its tools fifteen times in a row and got the day wrong every time. An LLM judge caught nine of the fifteen. Fifteen lines of Python caught them all.",
    date: "2026-08-11",
    minutes: 3,
  },
  {
    slug: "netpulse-rpki-lookup",
    project: "netpulse",
    href: "/writing/netpulse-rpki-lookup",
    title: "How 33 dictionary lookups made RPKI validation 500× faster",
    summary:
      "NetPulse checks live Internet routes against 859,000 signed records. The first version looked at every one of them, every time. The fix was one lookup per prefix length.",
    date: "2026-05-12",
    minutes: 5,
  },
];

// ----------------------------------------------------------------------------
// Footer
// ----------------------------------------------------------------------------

export const DOES_NOT_CLAIM = [
  "No production traffic at scale. Nothing here has been hardened by strangers' load.",
  "Every benchmark is a single-machine measurement, documented and reproducible. None of it is a distributed-systems claim.",
  "The hallucination detector is a heuristic ensemble. It misses things, and the recall number says how often.",
  "Numbers measured in your browser vary by device, load, and thermals. That is why every figure is labeled with where it came from.",
];

export const CONTACT = {
  name: "Parth Auti",
  monoLine: "B.S. in Computer Science from UNC Charlotte, December 2026. Available now, remote or anywhere in the US.",
  github: "https://github.com/pauti04",
  email: "parth.auti@gmail.com",
  resumeHref: "/cv",
};
