"use client";

import { Eraser, Flame, LockKeyhole } from "lucide-react";
import { Select } from "./select";
import { Button, ErrorNote, FIELD } from "./ui";
import { MAX_BYTES, type Send } from "./use-send";

const EXPIRY_OPTIONS = [
  { value: 600, label: "Expires in 10 minutes" },
  { value: 3600, label: "Expires in 1 hour" },
  { value: 86400, label: "Expires in 24 hours" },
];

/** The form for sending a clip. */
export function Composer({ s }: { s: Send }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-3 sm:p-4">
      {/* Equal outer columns keep the label centred when Clear and the size appear. */}
      <div className="grid min-h-11 grid-cols-[1fr_auto_1fr] items-center gap-1">
        <span>
          {s.text && (
            <Button kind="plain" className="px-3 text-sm transition-[background-color,color,opacity] starting:opacity-0" onClick={() => s.setText("")}>
              <Eraser className="size-4" aria-hidden /> <span className="max-sm:sr-only">Clear</span>
            </Button>
          )}
        </span>
        <label htmlFor="clip-text" className="text-center text-lg font-semibold">
          Text or code to send
        </label>
        <span className="pr-1 text-right leading-tight">
          <SizeNote text={s.text} />
        </span>
      </div>
      <Editor s={s} />
      <ErrorNote id="send-error">{s.error}</ErrorNote>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <BurnSwitch s={s} />
        <Select label="Expires after" value={s.ttl} options={EXPIRY_OPTIONS} onChange={s.setTtl} />
        <Button busy={s.busy} disabled={s.busy} onClick={s.send} className="min-h-12 px-6 max-sm:w-full sm:ml-auto">
          {!s.busy && <LockKeyhole className="size-4" aria-hidden />}
          {s.busy ? "Encrypting" : "Encrypt and get PIN"}
        </Button>
      </div>
    </div>
  );
}

function Editor({ s }: { s: Send }) {
  return (
    <textarea
      id="clip-text"
      aria-invalid={!!s.error}
      aria-describedby="send-error"
      value={s.text}
      onChange={(e) => s.setText(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) s.send();
      }}
      placeholder="Paste a token, config or code snippet"
      spellCheck={false}
      autoCapitalize="off"
      autoComplete="off"
      className={`my-3 block min-h-52 w-full resize-none ${FIELD} px-4 py-3 font-mono text-base leading-relaxed md:text-[0.9375rem]`}
    />
  );
}

function SizeNote({ text }: { text: string }) {
  const bytes = new Blob([text]).size;
  if (!bytes) return null;
  const size = bytes < 1024 ? `${bytes} bytes` : `${(bytes / 1024).toFixed(1)} KB`;
  return (
    <span className={`text-sm tabular-nums ${bytes > MAX_BYTES ? "font-semibold text-danger" : "text-muted"}`}>
      {size}{bytes > MAX_BYTES && " of 256 KB"}
    </span>
  );
}

function BurnSwitch({ s }: { s: Send }) {
  return (
    <label className="flex min-h-11 items-center gap-3">
      <input
        type="checkbox"
        role="switch"
        checked={s.burn}
        onChange={(e) => s.setBurn(e.target.checked)}
        className="relative h-6 w-10 shrink-0 appearance-none rounded-full bg-muted transition-colors duration-150 before:absolute before:top-1 before:left-1 before:size-4 before:rounded-full before:bg-surface before:transition-transform before:duration-150 checked:bg-accent checked:before:translate-x-4"
      />
      <span className="flex items-center gap-1.5 text-sm font-semibold">
        <Flame className="size-4 text-warm" aria-hidden /> Delete after one read
      </span>
    </label>
  );
}
