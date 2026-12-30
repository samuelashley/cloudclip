"use client";

import { ViewTransition, startTransition, useState } from "react";
import { Composer } from "./composer";
import { Handoff } from "./handoff";
import { OpenForm } from "./open-form";
import { Ticket } from "./ticket";
import { useOpen } from "./use-open";
import { useSend } from "./use-send";

/** One centred composer, with a switch between sending and opening. */
export function HomeScreen() {
  const s = useSend();
  const o = useOpen();
  const [mode, setMode] = useState<"send" | "open">("send");
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pt-10 pb-14 sm:px-8 sm:pt-16">
      <h1 className="mx-auto max-w-[18ch] text-center text-4xl leading-[1.08] font-bold tracking-[-0.03em] sm:text-6xl">
        Share a secret, then let it disappear
      </h1>
      <div
        role="group"
        aria-label="What do you want to do?"
        className="relative mx-auto mt-8 grid grid-cols-2 rounded-full border border-line bg-surface p-1"
      >
        <span
          aria-hidden
          className={`absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-full bg-accent transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            mode === "open" ? "translate-x-full" : ""
          }`}
        />
        {(["send", "open"] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={mode === m}
            onClick={() => startTransition(() => setMode(m))}
            className="relative min-h-11 rounded-full px-6 font-semibold text-muted transition-colors duration-200 hover:text-ink aria-pressed:text-on"
          >
            {m === "send" ? "Send a clip" : "Open a clip"}
          </button>
        ))}
      </div>
      <ViewTransition default="card">
        <div className="relative z-10 mt-6">
          {mode === "open" ? <OpenForm o={o} /> : s.ticket ? <Ticket s={s} /> : <Composer s={s} />}
        </div>
      </ViewTransition>
      <ViewTransition default="move">
        <section aria-label="How a clip travels" className="mt-14">
          <Handoff />
        </section>
      </ViewTransition>
    </div>
  );
}
