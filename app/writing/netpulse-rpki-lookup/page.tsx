// Working notes · NetPulse. Source of truth: src/netpulse/detectors/rpki.py,
// commit c4f9d0b, and the Performance section of BENCHMARK.md.

import type { Metadata } from "next";

import Post, { A, BarFigure, C, CodeFigure, H2, K, N, P } from "@/components/writing/Post";
import { WRITING } from "@/lib/claims";

const SLUG = "netpulse-rpki-lookup";
const entry = WRITING.find((w) => w.slug === SLUG)!;
const REPO = "https://github.com/pauti04/netpulse";

export const metadata: Metadata = { title: entry.title, description: entry.summary };

export default function Page() {
  return (
    <Post
      slug={SLUG}
      project="NetPulse"
      standfirst="My validator kept its records in a dictionary and then looped over every one of them. The fix was to use the dictionary."
      note={
        <>
          Corrected 2026-12-21. An earlier version of this post credited a patricia trie and a
          Rust extension. NetPulse has neither. The speedup and the final 43 µs were right. The
          explanation and the starting time were not, and both are fixed below.
        </>
      }
    >
      <P>
        RPKI is the closest thing the Internet has to a record of who may announce which
        addresses. Network owners publish signed statements called ROAs. Each one says that a
        given network may announce a given prefix, down to a certain length. If a route shows up
        with an origin no covering ROA allows, it is <K>RPKI invalid</K>, and that is a strong
        hint that someone is announcing addresses they don&apos;t own.
      </P>
      <P>
        NetPulse checks routes from RIPE&apos;s public feed against that list, and the list has
        about 859,000 entries. The global feed carries roughly 1,800 updates a second, so the
        check has to be quick.
      </P>

      <H2>The slow version</H2>
      <P>My first validator was correct, and it passed its tests. It looked like this:</P>
      <CodeFigure
        n={1}
        caption="The first version, trimmed to the IPv4 branch"
        source={{ href: `${REPO}/commit/c4f9d0b`, label: "netpulse, commit c4f9d0b (the removed lines)" }}
      >{`for v4_net, roas4 in self.by_prefix_v4.items():
    if v4_net.prefixlen > target.prefixlen:
        continue
    if not v4_net.supernet_of(target):
        continue
    any_covering = True
    for r in roas4:
        if r.asn != asn:
            continue
        if v4_net.prefixlen <= target.prefixlen <= r.max_length:
            return "valid"`}</CodeFigure>
      <P>
        One call took <N>22.4 ms</N>. At 1,800 updates a second, that&apos;s about 40 seconds of
        work for every second of feed.
      </P>
      <P>
        Look at the first line again. <C>by_prefix_v4</C> is a dictionary keyed by network. I had
        built an index and then walked every entry in it.
      </P>

      <H2>What the question really is</H2>
      <P>
        For a route like <C>203.0.113.0/24</C>, only a handful of networks can cover it: the /24
        itself, the /23 that contains it, the /22 that contains that, and so on up to /0. An IPv4
        prefix has at most 33 of these. For IPv6 it&apos;s 129. I don&apos;t need to search for
        them, because I can work each one out by masking off bits, and then ask the dictionary
        whether it exists.
      </P>
      <CodeFigure
        n={2}
        caption="The current version, IPv4 branch, with the error handling left out"
        source={{ href: `${REPO}/blob/main/src/netpulse/detectors/rpki.py`, label: "src/netpulse/detectors/rpki.py" }}
      >{`for plen in range(target_plen, -1, -1):
    shift = 32 - plen
    net_int = (target_int >> shift) << shift
    supernet_v4 = ipaddress.IPv4Network((net_int, plen))
    roas = self.v4.get(supernet_v4)
    if not roas:
        continue
    any_covering = True
    for r in roas:
        if r.asn == asn and plen <= target_plen <= r.max_length:
            return "valid"`}</CodeFigure>

      <H2>The numbers</H2>
      <BarFigure
        n={3}
        caption="Time for one validate() call against 859,000 records"
        source={{ href: `${REPO}/commit/c4f9d0b`, label: "netpulse, commit c4f9d0b" }}
        bars={[
          { label: "Loop over every network", value: 22372, shown: "22,372 µs" },
          { label: "One lookup per prefix length", value: 43, shown: "43 µs", mark: true },
        ]}
      />
      <P>
        That is about 45 calls a second before and 23,000 after. It works out to 520 times faster, and I round it down to 500. Both versions pass the same
        tests for the matching rules in RFC 6811. The cost now depends on the length of the prefix
        and not on how many ROAs exist, so it won&apos;t slow down as more networks publish them.
      </P>

      <H2>What about a trie?</H2>
      <P>
        Routers answer this question with a trie, which finds every covering prefix in a single
        walk. It&apos;s the textbook structure, and in C it would be the right one. In Python,
        each step of that walk is interpreted code, while a dictionary lookup mostly isn&apos;t.
        I haven&apos;t benchmarked a trie here, so I can&apos;t say which would win. At 43 µs
        there was no reason to find out.
      </P>

      <H2>What I took from it</H2>
      <P>
        A faster language would have made each step of that loop cheaper, and it would still have
        been a loop over every network in the table. The better question was why I was looking at
        hundreds of thousands of records to answer something that involves 33.
      </P>
      <P>
        The code is at <A href={REPO}>github.com/pauti04/netpulse</A>, and the measurements are in{" "}
        <A href={`${REPO}/blob/main/BENCHMARK.md#performance`}>BENCHMARK.md</A>.
      </P>
    </Post>
  );
}
