"use client";

// Copies the address, for anyone whose browser has no mail app set up. The
// button says what happened, and says so to a screen reader too.

import { useEffect, useState } from "react";

const LABEL = { ready: "Copy the address", copied: "Copied", failed: "Couldn't copy, sorry" };

export default function CopyEmail({ email }: { email: string }) {
  const [state, setState] = useState<keyof typeof LABEL>("ready");

  useEffect(() => {
    if (state === "ready") return;
    const id = setTimeout(() => setState("ready"), 2500);
    return () => clearTimeout(id);
  }, [state]);

  return (
    <p className="mt-6">
      <button
        type="button"
        className="btn min-w-[12.5rem]"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(email);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
      >
        {LABEL[state]}
      </button>
      <span role="status" className="sr-only">
        {state === "ready" ? "" : LABEL[state]}
      </span>
    </p>
  );
}
