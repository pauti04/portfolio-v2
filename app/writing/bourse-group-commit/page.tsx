// Working notes · Bourse. Source of truth in the bourse repo: docs/log.md (424 ns),
// docs/posts/numbers-and-methodology.md (the disk table), crates/bourse-core/src/wal.rs,
// tests/replay.rs, tests/snapshot_recovery.rs and proptest-regressions/matcher.txt.
// The December rerun: benches/wal_commit.rs, --quick, Apple M4, 949.2 ms and 4.38 ms.

import type { Metadata } from "next";

import Post, { A, BarFigure, C, CodeFigure, DataTable, H2, K, N, P } from "@/components/writing/Post";
import { WRITING } from "@/lib/claims";

const SLUG = "bourse-group-commit";
const entry = WRITING.find((w) => w.slug === SLUG)!;
const REPO = "https://github.com/pauti04/bourse";

export const metadata: Metadata = { title: entry.title, description: entry.summary };

export default function Page() {
  return (
    <Post
      slug={SLUG}
      project="Bourse"
      standfirst="The matching is fast. Then I timed the part that writes to disk."
    >
      <P>
        Bourse is an order matching engine in Rust, the part of an exchange that pairs buyers with
        sellers. Sending in two orders and matching them takes about <N>424 nanoseconds</N> inside
        one process.
      </P>
      <P>
        All of that happens in memory. If the machine loses power, every open order is gone. The
        usual fix is a write-ahead log: write each order to a file before you confirm it, and read
        the file back after a crash.
      </P>
      <P>
        Writing to a file isn&apos;t enough, because the operating system may keep the data in
        memory for a while. You have to call <C>fsync</C>, which waits until the disk has it. On my
        Mac, one of those takes about <N>3.4 milliseconds</N>. That&apos;s 8,000 times longer than
        the match.
      </P>

      <H2>One sync for many orders</H2>
      <P>
        Most of an <C>fsync</C> is waiting, and it takes about as long for 256 small records as it
        does for one. So the log keeps the two steps apart. <C>append</C> puts a record in a
        buffer. <C>commit</C> writes the buffer out and syncs it.
      </P>
      <CodeFigure
        n={1}
        caption="All of commit()"
        source={{ href: `${REPO}/blob/main/crates/bourse-core/src/wal.rs`, label: "crates/bourse-core/src/wal.rs" }}
      >{`pub fn commit(&mut self) -> Result<(), WalError> {
    self.file.flush()?;
    self.file.get_ref().sync_all()?;
    Ok(())
}`}</CodeFigure>
      <P>
        You can commit after every order, or append a whole batch and commit once. The second is
        called group commit, and databases have done it for decades.
      </P>
      <BarFigure
        n={2}
        caption="Time to save 256 orders on macOS"
        source={{
          href: `${REPO}/blob/main/docs/posts/numbers-and-methodology.md`,
          label: "docs/posts/numbers-and-methodology.md",
        }}
        bars={[
          { label: "Sync after every order", value: 951, shown: "951 ms" },
          { label: "Sync once for all 256", value: 3.9, shown: "3.9 ms", mark: true },
        ]}
      />
      <P>
        That is <N>245 times</N> faster, and the number needs its batch size next to it:
      </P>
      <DataTable
        label="Time to save a batch, macOS"
        source="docs/posts/numbers-and-methodology.md"
        head={["orders", "sync each", "sync once"]}
        rows={[
          ["1", "3.4 ms", "3.5 ms"],
          ["8", "25.9 ms", "3.8 ms"],
          ["64", "203.7 ms", "3.6 ms"],
          ["256", "951.0 ms", "3.9 ms"],
        ]}
      />
      <P>
        With one order there is nothing to share, so the two are the same. The gap grows with the
        batch, and I could have printed a bigger number by picking a bigger batch. It also depends
        on the disk. On the Ubuntu test machine, where the temporary folder lives in memory, 256
        orders came out 187 times faster. A rerun on an M4 in December gave 216.
      </P>
      <P>
        Group commit isn&apos;t free. An order can&apos;t be confirmed until its whole batch is on
        disk, so the first one in has to wait for the rest.
      </P>

      <H2>Does the log work?</H2>
      <P>
        The log stores what came in, orders and cancels, and none of the trades that came out. That
        keeps it small, but it only works if the matcher gives exactly the same answer every time.
      </P>
      <P>
        So there&apos;s a test for it. It sends 10,000 random orders and cancels through a matcher
        and logs each one. Then it starts a new matcher, feeds it the log, and compares the two.
        The order book has to be equal, and so does every event, in the same order. A second test
        does the same thing starting from a snapshot halfway through.
      </P>
      <P>
        Another test makes up short sequences of orders and checks the rules after each one. It
        found two bugs in the matcher while I was still writing it. The smallest case it saved is
        two sell orders with the same ID. Bourse now turns the second one away.
      </P>

      <H2>What isn&apos;t done</H2>
      <P>
        <K>The server doesn&apos;t use the log yet.</K> The log, the snapshots and the recovery
        program are written and tested, but the server that takes orders over the network keeps its
        book in memory only. If it crashes, the book is lost.
      </P>
      <P>
        That matters for the speed figures too. Bourse&apos;s network round trips were measured
        with nothing being saved, so they don&apos;t include the milliseconds in this post. With
        the log connected, the time to confirm an order would mostly be the time to sync the disk,
        and the batch size would matter more than anything I did to the matcher.
      </P>
      <P>
        The code is at <A href={REPO}>github.com/pauti04/bourse</A>. To try it on your own disk, run{" "}
        <C>cargo bench --bench wal_commit</C>.
      </P>
    </Post>
  );
}
