/** The day a timestamp fell on in Charlotte, as YYYY-MM-DD. The builds run on UTC. */
export const dayOf = (iso: string): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York", dateStyle: "short" }).format(new Date(iso));
