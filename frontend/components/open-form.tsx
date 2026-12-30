"use client";

import { Clock, Download, Flame, LockKeyholeOpen } from "lucide-react";
import { type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { normalizeKey, showKey, showPin } from "@/lib/crypto";
import { Button, CopyButton, ErrorNote, FIELD } from "./ui";
import { type Open, onlyDigits } from "./use-open";

const card = "overflow-hidden rounded-2xl border border-line bg-surface";

type FieldProps = {
  label: string;
  value: string;
  onValue: (v: string) => void;
  /** Drops everything but the characters that count. */
  clean: (v: string) => string;
  /** Adds the space or dash back for reading. */
  show: (v: string) => string;
  invalid: boolean;
  placeholder: string;
  inputRef: RefObject<HTMLInputElement | null>;
  numeric?: boolean;
};

function CodeField({ label, value, onValue, clean, show, invalid, placeholder, inputRef, numeric }: FieldProps) {
  // The separator is added as you type, which would throw the caret to the end when fixing a character mid-code.
  const caret = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (caret.current === null) return;
    const at = show(value.slice(0, caret.current)).length;
    inputRef.current?.setSelectionRange(at, at);
    caret.current = null;
  });
  return (
    <label className="block px-5 py-5 text-sm font-semibold sm:px-6">
      {label}
      <input
        ref={inputRef}
        className={`mt-2 block min-h-14 w-full px-4 font-mono text-2xl font-bold tracking-tight text-ink placeholder:font-normal lg:text-3xl ${FIELD}`}
        value={show(value)}
        onChange={(e) => {
          const end = e.target.selectionStart ?? e.target.value.length;
          caret.current = end < e.target.value.length ? clean(e.target.value.slice(0, end)).length : null;
          onValue(e.target.value);
        }}
        inputMode={numeric ? "numeric" : "text"}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        placeholder={placeholder}
        aria-invalid={invalid}
        aria-describedby="open-error"
      />
    </label>
  );
}

export function OpenForm({ o }: { o: Open }) {
  const pin = useRef<HTMLInputElement>(null);
  const key = useRef<HTMLInputElement>(null);
  const { error, errorField } = o;
  useEffect(() => {
    if (error && errorField) (errorField === "pin" ? pin : key).current?.focus();
  }, [error, errorField]);

  if (o.opened) return <OpenedClip o={o} />;
  return (
    <form
      className={card}
      onSubmit={(e) => {
        e.preventDefault();
        o.open();
      }}
    >
      <div className="grid divide-y divide-tintink/20 bg-tint text-tintink md:grid-cols-2 md:divide-x md:divide-y-0">
        <CodeField
          label="PIN"
          value={o.pin}
          onValue={o.setPin}
          clean={onlyDigits}
          show={showPin}
          invalid={errorField === "pin"}
          placeholder="000 000"
          inputRef={pin}
          numeric
        />
        <CodeField
          label="Key"
          value={o.key}
          onValue={o.setKey}
          clean={normalizeKey}
          show={showKey}
          invalid={errorField === "key"}
          placeholder="XXXX-XXXX"
          inputRef={key}
        />
      </div>
      <div className="p-5 sm:p-6">
        <ErrorNote id="open-error">{error}</ErrorNote>
        <div className="flex flex-col gap-4 md:flex-row-reverse md:items-center md:justify-between md:gap-8">
          <Button type="submit" busy={o.busy} disabled={o.busy} className="min-h-12 shrink-0 px-8">
            {!o.busy && <LockKeyholeOpen className="size-4" aria-hidden />}
            {o.busy ? "Opening" : "Open clip"}
          </Button>
          <p className="max-w-prose text-sm text-balance text-muted">
            {o.fromLink
              ? "Your link filled these in. If the sender chose one read, opening deletes the clip."
              : "Got a link, or the PIN and key in one message? Paste it into either box and both fill in."}
          </p>
        </div>
      </div>
    </form>
  );
}

function save(text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "clip.txt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function OpenedClip({ o }: { o: Open }) {
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    // The open button is gone, so keyboard focus would otherwise fall back to the top of the page.
    if (document.activeElement === document.body) box.current?.focus({ preventScroll: true });
  }, []);
  const c = o.opened!;
  const until = new Date(c.expiresAt).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  return (
    <section ref={box} tabIndex={-1} aria-label="Opened clip" className={`outline-none ${card}`}>
      <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-5 sm:pl-6">
        <p role="status" className="flex min-h-11 items-center gap-2 py-1.5 leading-tight font-semibold">
          {c.burned ? (
            <Flame className="size-5 shrink-0 text-warm" aria-hidden />
          ) : (
            <Clock className="size-5 shrink-0 text-muted" aria-hidden />
          )}
          <span>
            {c.burned ? "Deleted from the server" : `Available until ${until}`}
            {c.burned && (
              <span className="block text-sm font-normal text-muted">
                This is the only copy. Save it if you need it.
              </span>
            )}
          </span>
        </p>
        <Button kind="plain" className="shrink-0 whitespace-nowrap" onClick={o.reset}>
          Open another
        </Button>
      </div>
      <pre
        tabIndex={0}
        aria-label="Clip contents"
        className="max-h-[55dvh] min-h-44 overflow-auto border-y border-line bg-sunken px-5 py-4 font-mono text-[0.9375rem] leading-relaxed wrap-anywhere whitespace-pre-wrap outline-offset-[-2px] sm:px-6"
      >
        {c.text}
      </pre>
      <div className="flex flex-wrap items-center gap-2 p-5 sm:px-6">
        <CopyButton value={c.text} label="Copy text" className="min-h-12 max-sm:w-full sm:min-w-40" />
        <Button kind="soft" className="min-h-12 max-sm:w-full sm:min-w-40" onClick={() => save(c.text)}>
          <Download className="size-4" aria-hidden /> Save as file
        </Button>
      </div>
    </section>
  );
}
