// Working notes · CostDNA. Source of truth: docs/blog-post-audit.md,
// docs/paper/leakage.tex and docs/v2/azure-benchmark.md in the CostDNA repo.

import type { Metadata } from "next";

import Post, { A, BarFigure, C, CodeFigure, DataTable, H2, K, N, P } from "@/components/writing/Post";
import { WRITING } from "@/lib/claims";

const SLUG = "costdna-label-leakage";
const entry = WRITING.find((w) => w.slug === SLUG)!;
const REPO = "https://github.com/pauti04/CostDNA";

export const metadata: Metadata = { title: entry.title, description: entry.summary };

export default function Page() {
  return (
    <Post
      slug={SLUG}
      project="CostDNA"
      standfirst="My best score on Microsoft's Azure trace was 97%. One line of pandas showed that the model was looking up the answer."
    >
      <P>
        CostDNA tries to work out which team owns a cloud resource when nobody has tagged it. It
        builds a graph of resources, links the ones that share things like a role or a network,
        and lets a model spread known owners to unknown neighbours.
      </P>
      <P>
        It did well on test data I had made myself, which proves very little. So I moved to the{" "}
        <A href="https://github.com/Azure/AzurePublicDataset">Azure public dataset</A>: 2.6
        million virtual machines from Microsoft. The task was to say which of 100 subscriptions
        each machine belonged to. A random guess is right 1% of the time.
      </P>
      <P>
        Label propagation, one of the simplest methods I had, scored <N>97%</N>.
      </P>

      <H2>The check</H2>
      <P>
        That was too good for a method that only copies labels between neighbours. Something in
        the graph had to be handing it the answer. One kind of link joined machines from the same
        deployment, so I asked how many subscriptions each deployment ever appears in:
      </P>
      <CodeFigure
        n={1}
        caption="Share of deployments that belong to exactly one subscription"
        source={{ href: `${REPO}#the-pandas-one-liner`, label: "CostDNA README" }}
      >{`(df.groupby("deployment_id")["subscription_id"].nunique() == 1).mean()
# 1.0`}</CodeFigure>
      <P>
        All 33,205 deployments belong to exactly one subscription. If two machines share a
        deployment, they share an owner, with no exceptions. The model hadn&apos;t learned
        anything about how teams behave. It was doing a database join.
      </P>

      <H2>After removing it</H2>
      <BarFigure
        n={2}
        caption="Accuracy on Azure with 100 subscriptions. The first bar still has the leaking links"
        source={{ href: `${REPO}/blob/main/docs/paper/leakage.tex`, label: "docs/paper/leakage.tex" }}
        bars={[
          { label: "Label propagation, with the leak", value: 97, shown: "97%", mark: true },
          { label: "Label propagation", value: 1, shown: "1.0%" },
          { label: "Logistic regression", value: 3.4, shown: "3.4%" },
          { label: "k-nearest neighbours", value: 3.8, shown: "3.8%" },
          { label: "GraphSAGE", value: 6.9, shown: "6.9%" },
          { label: "Random guess", value: 1, shown: "1.0%" },
        ]}
      />
      <P>
        Label propagation fell all the way to chance. The best real result is GraphSAGE at{" "}
        <N>6.9%</N>, about seven times better than guessing. It&apos;s a real signal and a small
        one. This trace only has summary CPU figures for each machine, so there isn&apos;t much
        behaviour in it to learn from.
      </P>

      <H2>It wasn&apos;t only Azure</H2>
      <P>
        I ran the same line on two more public traces. In Microsoft&apos;s Philly trace, 95% of
        users only ever submit jobs to one cluster, so a link between jobs from the same user
        gives the cluster away. In Google&apos;s Borg trace, every job in a collection has the
        same priority, which was the thing I was predicting.
      </P>
      <DataTable
        label="Best score with the leak, and without it"
        source="docs/paper/leakage.tex"
        head={["trace", "leaking column", "with", "without", "chance"]}
        rows={[
          ["Azure", "deployment_id", "97%", "6.9%", "1%"],
          ["Philly", "user_id", "34%", "11%", "6.7%"],
          ["Borg", "collection_id", "83%", "28%", "20%"],
        ]}
      />
      <P>
        The Philly row is GraphSAGE both times. In the other two, the method that wins with the
        leak isn&apos;t the one that wins without it. On Philly the simpler methods actually beat
        GraphSAGE once the leak is gone, and on Borg what&apos;s left is no better than always
        guessing the most common class.
      </P>

      <H2>It caught me again</H2>
      <P>
        Later I re-ran Azure on a smaller sample with <C>deployment_id</C> already gone, and label
        propagation came back at 98%. This time I ran the audit before believing it. The network
        range column, <C>vpc_cidr</C>, also pointed to exactly one subscription every time. I had
        removed one leak and left a second one in the graph.
      </P>
      <P>
        My own synthetic data fails the check as well. There it&apos;s deliberate, because I gave
        each team its own network, as many companies do. The audit can&apos;t tell a shortcut in a
        benchmark from a real pattern in the world. It only tells you where to look.
      </P>

      <H2>What this doesn&apos;t show</H2>
      <P>
        Label leakage is a well-known problem and I didn&apos;t discover it. Low scores here also
        don&apos;t mean that ownership can&apos;t be inferred from behaviour. On a small AWS
        account I built and labeled, CostDNA got 13 of 15 resources right, though 15 is far too
        few to settle anything. What I can say is that these three traces, used in the obvious
        way, will hand you a high score that means nothing.
      </P>
      <P>
        <K>The habit is cheap.</K> Before trusting an accuracy number, group by every column that
        isn&apos;t the label and count how many labels each value sees. If the answer is always
        one, take the column out and run it again. I packaged the check as{" "}
        <A href={`${REPO}/tree/main/packages/leakaudit`}>leakaudit</A>, which can also fail a CI
        build when it finds one.
      </P>
      <P>
        The code, the tables and a longer write-up are at{" "}
        <A href={REPO}>github.com/pauti04/CostDNA</A>.
      </P>
    </Post>
  );
}
