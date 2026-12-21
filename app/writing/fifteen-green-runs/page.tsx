// Working notes · Reflight. Everything in it comes from docs/case-study.md in
// the reflight repo.

import type { Metadata } from "next";
import type { ReactNode } from "react";

import Post, { A, C, Figure, H2, K, N, P } from "@/components/writing/Post";
import { WRITING } from "@/lib/claims";

const SLUG = "fifteen-green-runs";
const entry = WRITING.find((w) => w.slug === SLUG)!;
const REPO = "https://github.com/pauti04/reflight";

export const metadata: Metadata = { title: entry.title, description: entry.summary };

/** One numbered line of the recorded transcript. */
function Line({ n, tag, children }: { n: string; tag: string; children: ReactNode }) {
  return (
    <div className="flex gap-3 whitespace-nowrap">
      <span className="w-5 shrink-0 text-right text-muted select-none">{n}</span>
      <span className="w-9 shrink-0 text-muted">{tag}</span>
      <span className="text-ink-soft">{children}</span>
    </div>
  );
}

const Wrong = ({ children }: { children: ReactNode }) => (
  <strong className="font-semibold text-fail">{children}</strong>
);

/** Three batches of five identical runs, and how many of each a check caught. */
function Batches({ label, caught }: { label: string; caught: number[] }) {
  return (
    <div className="grid gap-3 sm:grid-cols-[minmax(0,11rem)_minmax(0,1fr)] sm:items-center">
      <dt className="font-bold text-ink">{label}</dt>
      <dd className="grid grid-cols-3 gap-4">
        {caught.map((c, batch) => (
          <span key={batch} className="block">
            <span aria-hidden="true" className="flex gap-1 sm:gap-1.5">
              {Array.from({ length: 5 }, (_, i) => (
                <span key={i} className={i < c ? "run-dot is-caught" : "run-dot"} />
              ))}
            </span>
            <span className="mt-2 block text-[0.9375rem] text-ink-soft tabular-nums">
              {c} of 5
            </span>
          </span>
        ))}
      </dd>
    </div>
  );
}

export default function Page() {
  return (
    <Post
      slug={SLUG}
      project="Reflight"
      standfirst="An agent passed every check on its tools fifteen times in a row. It got the day wrong every time."
    >
      <P>
        This ran against a live API on July 10, 2026. Five of the fifteen recordings are in{" "}
        <A href={`${REPO}/tree/main/runs`}>the Reflight repo</A>, and they replay offline for
        $0.00.
      </P>
      <P>
        The agent schedules meetings. It uses gpt-4o-mini and has three tools: <C>get_today</C>,{" "}
        <C>check_availability</C> and <C>book_meeting</C>. I gave it one job. Book a 45-minute
        design sync next Wednesday at 3:30pm, and if that&apos;s taken, book the next free slot
        that afternoon.
      </P>
      <P>
        In the test calendar, today is Friday, July 10. Next Wednesday is the 15th, 3:30 is taken,
        and the only right answer is 5:15pm.
      </P>
      <P>
        I ran it five times. The result was hard to believe, so I ran it ten more. All fifteen
        runs together cost under a cent.
      </P>

      <H2>What happened</H2>
      <P>
        <K>Every run booked July 12, which is a Sunday, at 3:30pm.</K> Then it told the user the
        meeting was on &ldquo;Wednesday, July 12th.&rdquo;
      </P>
      <P>
        The agent had called <C>get_today</C> first and been given the right date. It worked out
        next Wednesday as July 12 anyway.
      </P>
      <Figure
        label="Recorded run transcript"
        caption={
          <>
            <span className="font-bold text-ink">Figure 1.</span> One of the fifteen runs, recorded
            2026-07-10. All of them booked this same slot. From{" "}
            <A href={`${REPO}/blob/main/docs/case-study.md`}>docs/case-study.md</A>.
          </>
        }
      >
        <div className="mono text-[0.8125rem] leading-[1.9]">
          <Line n="01" tag="TOOL">
            {"get_today {} → {date: 2026-07-10, weekday: Friday}"}
          </Line>
          <Line n="02" tag="TOOL">
            {"check_availability {date: "}
            <Wrong>2026-07-12</Wrong>
            {", start: 15:30} → available "}
            <span className="text-muted">(empty day)</span>
          </Line>
          <Line n="03" tag="TOOL">
            {"book_meeting {date: "}
            <Wrong>2026-07-12</Wrong>
            {", start: 15:30} → booked"}
          </Line>
          <Line n="04" tag="LLM">
            &quot;…successfully booked for <Wrong>Wednesday, July 12th</Wrong> at 15:30.&quot;
          </Line>
        </div>
      </Figure>
      <P>
        None of the tool calls failed. The calendar is empty on a Sunday, so the slot was free and
        the booking went through. There was no error, no loop and no crash, so Reflight&apos;s
        rule-based checks found nothing. The report said 100% pass, with one distinct answer.
      </P>
      <P>
        Running it more times wouldn&apos;t have helped either. It gave the same wrong answer
        every time.
      </P>

      <H2>What caught it</H2>
      <P>
        I had the recordings, so I could check them afterwards without paying for another run. I
        tried two ways.
      </P>
      <P>
        The first was an LLM judge: gpt-4o-mini, reading transcripts that gpt-4o-mini had
        produced. In the first batch it caught every run and gave the right reason, that July 12
        was a Sunday and not a Wednesday. Then I gave it two more batches with the same mistake in
        them. It caught three, and then one.
      </P>
      <P>
        The second was fifteen lines of Python that compare the booked slot with the right one. It
        caught all fifteen.
      </P>
      <Figure
        label="Runs caught in each batch"
        caption={
          <>
            <span className="font-bold text-ink">Figure 2.</span> Runs caught in each batch of
            five, counted from the left. Every run had the same failure.
          </>
        }
      >
        <dl className="grid gap-8">
          <Batches label="LLM judge" caught={[5, 3, 1]} />
          <Batches label="Fifteen lines of Python" caught={[5, 5, 5]} />
        </dl>
      </Figure>
      <P>
        If I&apos;d stopped after the first batch, I would have written that the judge catches this{" "}
        <N>5 out of 5</N> times. A judge is still useful when you don&apos;t know what the right
        answer is. Here I did know, so checking for it directly was better and free.
      </P>

      <H2>Why I keep the recordings</H2>
      <P>
        Without them, this would have been a support ticket. A user says the meeting is on the
        wrong day, it&apos;s been a week, and there is nothing to look at. The mistake only shows
        up in the transcript, so that&apos;s what Reflight saves.
      </P>
      <P>
        It also groups failures that match, so each batch shows up as one bug seen five times. The
        same fifteen-line check can now run against every new recording, in CI too, and it costs
        nothing.
      </P>

      <H2>Two bugs in Reflight</H2>
      <P>
        The study turned up two problems in my own tool. The price list had no OpenAI models in
        it, and Reflight wasn&apos;t reading the field names OpenAI uses for token counts. The
        first batch of live runs was recorded as costing $0.0000. Both were fixed in the same
        commit.
      </P>
      <P>
        The full case study, the five recordings and the fifteen-line check are at{" "}
        <A href={REPO}>github.com/pauti04/reflight</A>. The{" "}
        <A href="https://pauti04.github.io/reflight-demo/">hosted demo</A> replays recorded runs in
        your browser.
      </P>
    </Post>
  );
}
