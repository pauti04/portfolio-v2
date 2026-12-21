// ----------------------------------------------------------------------------
// Wraps a page so moving between pages is a short cross-fade rather than a
// flash. The nav stays put (.page and site-nav in app/globals.css). Browsers
// without view transitions, and readers who ask for less motion, get the plain
// page change.
// ----------------------------------------------------------------------------

import { ViewTransition, type ReactNode } from "react";

export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}

/** A post's title, which grows from its row in a list into the page heading. */
export function TitleMorph({ slug, children }: { slug: string; children: ReactNode }) {
  return (
    <ViewTransition name={`post-${slug}`} share="title-morph" default="none">
      {children}
    </ViewTransition>
  );
}
