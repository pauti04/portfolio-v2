// ----------------------------------------------------------------------------
// Bake lib/receipts.json: for each project repo, how many commits it has, when
// the last one landed, and the latest release, read from the public GitHub and
// PyPI APIs. Runs before every build.
//
// It must never break a build. If either API can't be reached, or answers with
// something unexpected, the committed receipts.json stays as it is, together
// with the date it was fetched, and the page prints that date.
//
// GitHub allows 60 unauthenticated requests an hour. This uses three per repo.
// If GITHUB_TOKEN is set, it is sent to api.github.com and nowhere else.
// ----------------------------------------------------------------------------

import { writeFileSync } from "node:fs";

const OUT = new URL("../lib/receipts.json", import.meta.url);
const OWNER = "pauti04";
const REPOS = [
  { slug: "reflight", repo: "reflight" },
  { slug: "chaincheck", repo: "chaincheck", pypi: "chaincheck" },
  { slug: "chaincheck-action", repo: "chaincheck-action" },
  { slug: "bourse", repo: "bourse" },
  { slug: "netpulse", repo: "netpulse" },
  { slug: "costdna", repo: "CostDNA" },
  { slug: "dispatch", repo: "dispatch" },
  { slug: "rasoibot", repo: "RasoiBot-clean" },
];

async function get(url) {
  const headers = { "user-agent": "static-site-build" };
  if (process.env.GITHUB_TOKEN && url.startsWith("https://api.github.com/"))
    headers.authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  const res = await fetch(url, { headers, signal: AbortSignal.timeout(10_000) });
  if (!res.ok) throw new Error(`${res.status} from ${url}`);
  return { body: await res.json(), link: res.headers.get("link") ?? "" };
}

async function receipt({ slug, repo, pypi }) {
  const base = `https://api.github.com/repos/${OWNER}/${repo}`;
  const [commits, tags, pkg] = await Promise.all([
    get(`${base}/commits?per_page=1`),
    get(`${base}/tags?per_page=100`),
    pypi ? get(`https://pypi.org/pypi/${pypi}/json`) : null,
  ]);
  const last = commits.body[0];
  // one commit per page, so the number of the last page is the number of commits
  const count = Number(/[?&]page=(\d+)>; rel="last"/.exec(commits.link)?.[1] ?? commits.body.length);
  const version = pkg?.body.info.version;
  const tag = tags.body
    .map((t) => t.name)
    .filter((n) => /^v?\d+(\.\d+)*$/.test(n))
    .sort((a, b) => b.localeCompare(a, "en", { numeric: true }))[0];
  return {
    slug,
    commits: count,
    lastCommit: { sha: last.sha.slice(0, 7), date: last.commit.committer.date.slice(0, 10) },
    release: version
      ? {
          label: `PyPI ${version}`,
          href: `https://pypi.org/project/${pypi}/${version}/`,
          date: pkg.body.releases[version][0].upload_time.slice(0, 10),
        }
      : tag
        ? { label: tag, href: `https://github.com/${OWNER}/${repo}/tree/${tag}`, date: null }
        : null,
  };
}

try {
  const repos = await Promise.all(REPOS.map(receipt));
  const bad = repos.find((r) => !(r.commits > 0) || !/^\d{4}-\d\d-\d\d$/.test(r.lastCommit.date));
  if (bad) throw new Error(`unexpected data for ${bad.slug}`);
  writeFileSync(OUT, `${JSON.stringify({ fetchedAt: new Date().toISOString(), repos }, null, 2)}\n`);
  console.log(`receipts: ${repos.length} repos written to lib/receipts.json`);
} catch (err) {
  console.warn(`receipts: keeping the committed lib/receipts.json (${err.message})`);
}
