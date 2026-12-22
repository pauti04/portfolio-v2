// ----------------------------------------------------------------------------
// The homepage: who, where I've worked, the eight projects with their demos, the
// posts, the road from Pune to Charlotte, and how to get in touch.
//
// Every fact comes from lib/journey.ts (which reads app/cv/resume.ts),
// lib/claims.ts or lib/verification.json.
// ----------------------------------------------------------------------------

import Link from "next/link";
import type { ComponentType } from "react";

import Colophon from "@/components/Colophon";
import CopyEmail from "@/components/CopyEmail";
import Experience from "@/components/Experience";
import PageTransition from "@/components/PageTransition";
import PostList from "@/components/writing/PostList";
import ProjectIndex from "@/components/ProjectIndex";
import Receipts from "@/components/Receipts";
import RunAllProvider from "@/components/RunAllProvider";
import StatusStrip from "@/components/StatusStrip";
import Chapter from "@/components/journey/Chapter";
import DistanceMarker from "@/components/journey/DistanceMarker";
import Enter from "@/components/journey/Enter";
import ProjectStop from "@/components/journey/ProjectStop";
import JourneyGlobe from "@/components/journey/JourneyGlobe";
import RouteGlobe from "@/components/journey/RouteGlobe";
import RouteSpine from "@/components/journey/RouteSpine";
import RunAll from "@/components/journey/RunAll";

import ReflightCheck from "@/components/checks/reflight";
import BourseCheck from "@/components/checks/bourse";
import NetPulseCheck from "@/components/checks/netpulse";
import CostDNACheck from "@/components/checks/costdna";
import DispatchCheck from "@/components/checks/dispatch";
import ChainCheckCheck from "@/components/checks/chaincheck";
import ChainCheckActionCheck from "@/components/checks/chaincheck-action";
import RasoiBotCheck from "@/components/checks/rasoibot";

import { CONTACT, DOES_NOT_CLAIM, type CheckSlug } from "@/lib/claims";
import { JOURNEY, LEGS, chapterById } from "@/lib/journey";
import { CONTACT as CV_CONTACT, LOOKING_FOR } from "@/app/cv/resume";


const pune = chapterById("pune");
const manipal = chapterById("manipal");
const charlotte = chapterById("charlotte");

function Opening() {
  return (
    <header className="sky">
      <div className="wrap hero">
        <div className="min-w-0">
          <h1 className="city-type hero-name">{CONTACT.name}</h1>

          <p className="head-type mt-8 max-w-[24ch] text-[clamp(1.5rem,2.7vw,2.5rem)]">
            Software engineer. Eight systems, each with a demo you can run right here.
          </p>

          <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink-soft">
            Most of my work is AI agent reliability and applied ML. There is a flight recorder for
            agents here, a matching engine, and a detector on the live global BGP feed. Each runs
            live where it can and from a labelled recording where it can&apos;t.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <a className="btn" href="#work">
              See the work
            </a>
            <StatusStrip />
          </div>

          <p className="mt-10 max-w-[48ch] font-bold text-ink">{CONTACT.monoLine}</p>
          <nav
            aria-label="contact and elsewhere"
            className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2"
          >
            <a className="quiet-link" href={`mailto:${CONTACT.email}`}>
              {CONTACT.email}
            </a>
            <a className="quiet-link" href={CONTACT.github}>
              github.com/pauti04
            </a>
            <a className="quiet-link" href={`https://${CV_CONTACT.linkedin}`}>
              LinkedIn
            </a>
            <Link className="quiet-link" href="/cv">
              CV
            </Link>
          </nav>
        </div>

        <RouteGlobe className="hero-globe" />
      </div>
    </header>
  );
}

// ---------------------------------------------------------------------------
// The work, in page order: flagship first, each one running.
// ---------------------------------------------------------------------------

const DEMOS: { slug: CheckSlug; Demo: ComponentType; wide?: boolean; companion?: boolean }[] = [
  { slug: "reflight", Demo: ReflightCheck, wide: true },
  { slug: "chaincheck", Demo: ChainCheckCheck },
  { slug: "chaincheck-action", Demo: ChainCheckActionCheck, companion: true },
  { slug: "bourse", Demo: BourseCheck, wide: true },
  { slug: "netpulse", Demo: NetPulseCheck },
  { slug: "costdna", Demo: CostDNACheck, wide: true },
  { slug: "dispatch", Demo: DispatchCheck },
  { slug: "rasoibot", Demo: RasoiBotCheck },
];

function Work() {
  return (
    <section id="work" aria-labelledby="work-title" className="wrap scroll-mt-16 pt-24 sm:pt-36">
      <h2 id="work-title" className="city-type section-title">
        Eight systems
      </h2>
      <p className="mt-6 max-w-[56ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
        The headline numbers come from each project&apos;s own repo, and{" "}
        <Link className="quiet-link" href="/proof">
          every one links to its source
        </Link>
        . The demos were checked when the site was built. Press{" "}
        <span className="font-bold text-ink">Run it</span> to check one yourself.
      </p>

      <ProjectIndex slugs={DEMOS.map((d) => d.slug)} />

      {DEMOS.map(({ slug, Demo, ...layout }) => (
        <ProjectStop key={slug} slug={slug} {...layout}>
          <Demo />
        </ProjectStop>
      ))}

      <Receipts />
    </section>
  );
}

function Writing() {
  return (
    <section aria-labelledby="writing-title" className="wrap pt-[var(--sect-gap-3)]">
      <h2 id="writing-title" className="city-type section-title">
        Writing
      </h2>
      <p className="mt-6 max-w-[52ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
        Things I built, and what I got wrong along the way.
      </p>
      <PostList className="mt-10 sm:mt-14" heading="h3" />
    </section>
  );
}

// ---------------------------------------------------------------------------
// The road here. The route line is drawn only inside this section.
// ---------------------------------------------------------------------------

function Journey() {
  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      className="on-cobalt mt-[var(--sect-gap-3)] scroll-mt-0"
    >
      <div className="wrap relative pt-24 pb-16 pl-[var(--content-x)] sm:pt-36 sm:pb-24">
        <RouteSpine />
        <h2 id="journey-title" className="city-type section-title">
          The road here
        </h2>
        <p className="mt-6 max-w-[44ch] text-lg leading-relaxed text-ink-soft sm:text-xl">
          Three cities and <span className="font-bold text-ink">9,083 miles</span>, in the order
          they happened.
        </p>

        <div className="gap-x-16 lg:grid lg:grid-cols-[minmax(0,13fr)_minmax(0,10fr)]">
          <div className="min-w-0">
            <Chapter chapter={pune} />
            <DistanceMarker leg={LEGS[0]} />
            <Chapter chapter={manipal} />
            <DistanceMarker leg={LEGS[1]} />
            <Chapter chapter={charlotte} />
          </div>
          <JourneyGlobe className="journey-globe" />
        </div>

        <p className="meta text-[0.9375rem] text-ink-soft">{JOURNEY.distanceNote}</p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------------------
// Arrival: what I'm after and how to reach me.
// ---------------------------------------------------------------------------

function Arrival() {
  return (
    <section id="arrival" aria-labelledby="arrival-title" className="on-accent scroll-mt-0">
      <div className="wrap py-24 sm:py-36">
        <Enter>
          <h2 id="arrival-title" className="city-type section-title">
            December 2026
          </h2>
          <p className="mt-6 max-w-[40ch] text-xl leading-snug text-ink sm:text-2xl">
            I graduated from UNC Charlotte, and I&apos;m looking for the next place to build things
            and measure them.
          </p>
          <p className="mt-10 sm:mt-14">
            <a className="mail-link city-type" href={`mailto:${CONTACT.email}`}>
              {CONTACT.email}
            </a>
          </p>
          <CopyEmail email={CONTACT.email} />
          <p className="mt-6 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-lg text-ink">
            <span>{CV_CONTACT.location}</span>
            <a className="quiet-link" href={CONTACT.github}>
              github.com/pauti04
            </a>
            <a className="quiet-link" href={`https://${CV_CONTACT.linkedin}`}>
              LinkedIn
            </a>
            <Link className="quiet-link" href="/cv">
              Full CV
            </Link>
          </p>
        </Enter>

        <div className="mt-20 grid gap-x-14 gap-y-12 border-t-2 border-ink pt-8 sm:mt-28 lg:grid-cols-3">
          <div>
            <h3 className="head-type text-2xl">Looking for</h3>
            <ul className="mt-4 space-y-3 leading-relaxed text-ink">
              {LOOKING_FOR.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="head-type text-2xl">Every demo above runs</h3>
            <p className="mt-4 mb-6 max-w-[46ch] leading-relaxed text-ink">
              All eight were checked when the site was built. Run them yourself and those results
              are replaced with ones from your own machine.
            </p>
            <RunAll />
          </div>
          <div>
            <h3 className="head-type text-2xl">What this page does not claim</h3>
            <p className="mt-4 max-w-[52ch] leading-relaxed text-ink">
              {DOES_NOT_CLAIM[0]} {DOES_NOT_CLAIM[1]} {DOES_NOT_CLAIM[3]}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

// For search engines: who this site is about, and the profiles that are the same person.
const PERSON = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: CONTACT.name,
  url: "https://pauti.dev/",
  jobTitle: "Software engineer",
  email: `mailto:${CONTACT.email}`,
  alumniOf: { "@type": "CollegeOrUniversity", name: "University of North Carolina at Charlotte" },
  knowsAbout: ["AI agent reliability", "LLM evaluation", "Applied machine learning", "Low-latency systems"],
  sameAs: [CONTACT.github, `https://www.${CV_CONTACT.linkedin}`],
};

export default function Home() {
  return (
    <RunAllProvider>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSON).replace(/</g, "\\u003c") }}
      />
      <PageTransition>
        <main>
          <Opening />
          <Experience />
          <Work />
          <Writing />
          <Journey />
          <Arrival />
        </main>
      </PageTransition>
      <Colophon />
    </RunAllProvider>
  );
}
