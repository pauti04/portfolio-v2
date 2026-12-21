// Working notes · ChainCheck. Source of truth: nli_eval_results.json,
// judge_eval_results.json and cascade_analysis.json in the chaincheck repo.
// The counts (165 wrong, 1 escalated, 81 fixable) are computed from the first two.

import type { Metadata } from "next";

import Post, { A, BarFigure, C, CodeFigure, DataTable, H2, K, N, P } from "@/components/writing/Post";
import { WRITING } from "@/lib/claims";

const SLUG = "chaincheck-nli-prefilter";
const entry = WRITING.find((w) => w.slug === SLUG)!;
const REPO = "https://github.com/pauti04/chaincheck";

export const metadata: Metadata = { title: entry.title, description: entry.summary };

export default function Page() {
  return (
    <Post
      slug={SLUG}
      project="ChainCheck"
      standfirst="A 60 ms local model can answer before the LLM judge is called. I went through all 500 test answers to see what that speed costs."
    >
      <P>
        ChainCheck looks for hallucinations in LLM output. It splits a response into separate
        claims and checks each one against a source text. It has two main ways to do that.
      </P>
      <P>
        The first is a small model that runs locally and decides whether the source supports a
        claim, contradicts it, or neither. This task is called natural language inference, or
        NLI. The second is a judge: gpt-4o-mini, asked to grade each claim. On HaluEval-QA, a set
        of 500 answers where half are hallucinated, they compare like this:
      </P>
      <DataTable
        label="HaluEval-QA, 500 answers"
        source="chaincheck README"
        head={["method", "precision", "recall", "average time"]}
        rows={[
          ["local NLI", "0.810", "0.444", "60 ms"],
          ["LLM judge", "0.936", "0.644", "1,113 ms"],
        ]}
      />
      <P>
        The judge is better at everything except speed, where it&apos;s about 19 times slower. The
        obvious idea is to combine them.
      </P>

      <H2>The cascade</H2>
      <P>
        Run the local model first. It gives the response a score from 0 (fine) to 1
        (hallucinated). If the score is near either end, trust it and stop. If it lands in the
        middle, call the judge.
      </P>
      <CodeFigure
        n={1}
        caption="The cascade, trimmed"
        source={{ href: `${REPO}/blob/main/chaincheck/detect.py`, label: "chaincheck/detect.py, _cascade_detect()" }}
      >{`nli_result = await check_nli(claims, context)
nli_score = nli_result.raw_score

if 0.2 <= nli_score <= 0.8:
    judge_result = await check_judge(claims, context)
    method_results["judge"] = judge_result`}</CodeFigure>
      <P>
        On HaluEval, average time drops from about 1.1 seconds to about 70 ms. I had the saved
        scores from both methods, so I could work out what the cascade would have done on every
        answer without paying for new API calls.
      </P>

      <H2>Where the speed comes from</H2>
      <P>
        Out of 500 answers, <N>3</N> landed in the middle band. The other 497 scored almost
        exactly 0 or 1, so the judge was never asked about them. The cascade was fast because it
        had nearly turned the judge off, and its accuracy was the local model&apos;s accuracy:
        precision 0.810, recall 0.444.
      </P>
      <P>
        I had assumed that a middle score meant the model was unsure. It doesn&apos;t. The score
        is the confidence of the failed claims divided by the number of claims, so it lands in the
        middle when a response is <em>partly</em> wrong. HaluEval answers are short: 487 of these 500
        are one sentence, and the typical one is four words long. A single claim either passes or
        fails.
      </P>
      <P>
        The first answer in the set shows the problem. The question asks which magazine started
        first, and the answer, Arthur&apos;s Magazine, is correct. The local model scored it 1.0,
        certain that it was made up. A score of 1.0 is nowhere near the middle, so nobody checks
        it. The judge, run separately, got it right.
      </P>

      <H2>Counting what it misses</H2>
      <BarFigure
        n={2}
        caption="What happened to the answers the local model got wrong, out of 500"
        source={{ href: REPO, label: "Counted from nli_eval_results.json and judge_eval_results.json" }}
        bars={[
          { label: "Local model got it wrong", value: 165, shown: "165" },
          { label: "The judge would have got it right", value: 81, shown: "81" },
          { label: "Sent on to the judge", value: 1, shown: "1", mark: true },
        ]}
      />
      <P>
        <K>The cascade catches mixed answers, not mistaken ones.</K> When the local model is
        confidently wrong, nothing in its score says so.
      </P>

      <H2>When I would use it</H2>
      <P>
        It fits long responses with many claims, where some are right and some are wrong. Those do
        land in the middle, and the clear cases on either side cost 60 ms. It also fits when an
        LLM call on every response is out of the question and precision of about 0.81 is good
        enough.
      </P>
      <P>
        For short factual answers, I&apos;d run both methods every time. That&apos;s the default
        in ChainCheck, and the cascade stays off unless you pass <C>--cascade</C>.
      </P>
      <P>
        So when I say the pre-filter is 19 times faster, I mean on the cases it settles alone, and
        the rest of the sentence is that precision there is 0.81 and not 0.94. The saved results
        and the threshold sweep are in <A href={REPO}>the repo</A>.
      </P>
    </Post>
  );
}
