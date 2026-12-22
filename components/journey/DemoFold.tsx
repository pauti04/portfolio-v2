"use client";

// ----------------------------------------------------------------------------
// The body of a demo. On a phone the eight demos made the page 34 screens
// long, so there each one shows its top and a button for the rest. Pressing
// Run it, or moving into the demo by touch or keyboard, opens it too.
//
// The folding is CSS (.demo-fold in app/globals.css), on narrow screens with
// scripting on. Anywhere else nothing is ever cut off.
// ----------------------------------------------------------------------------

import { useId, useRef, type ReactNode } from "react";

export default function DemoFold({
  name,
  open,
  onOpen,
  children,
}: {
  name: string;
  open: boolean;
  onOpen: () => void;
  children: ReactNode;
}) {
  const id = useId();
  const body = useRef<HTMLDivElement>(null);
  return (
    <div className="demo-fold" data-open={open}>
      <div
        ref={body}
        id={id}
        className="demo-body overflow-x-auto border-t border-rule-soft"
        tabIndex={0}
        role="region"
        aria-label={`${name} demo`}
        onFocus={open ? undefined : onOpen}
      >
        {children}
      </div>
      {!open && (
        <div className="demo-more">
          <button
            type="button"
            className="btn-quiet"
            aria-controls={id}
            aria-expanded="false"
            // the button goes away, so focus moves to what it opened (which is what opens it)
            onClick={() => body.current?.focus({ preventScroll: true })}
          >
            Show the whole demo
          </button>
        </div>
      )}
    </div>
  );
}
