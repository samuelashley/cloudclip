"use client";

import { Check, Copy, LoaderCircle } from "lucide-react";
import QRCode from "qrcode";
import { type ComponentProps, useEffect, useState } from "react";
import { Collapse } from "./collapse";

type ButtonProps = ComponentProps<"button"> & { kind?: "primary" | "soft" | "plain"; busy?: boolean };
const kinds = {
  primary: "bg-accent text-on hover:brightness-110 active:brightness-95",
  soft: "bg-tint text-tintink hover:brightness-95",
  plain: "text-muted hover:bg-sunken hover:text-ink",
};
export function Button({ kind = "primary", busy, className = "", children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      aria-busy={busy}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-semibold transition-[background-color,filter,color] duration-150 disabled:opacity-60 ${kinds[kind]} ${className}`}
      {...rest}
    >
      {busy && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

const FADE_IN = "transition-opacity duration-200 starting:opacity-0";

export function CopyButton({ value, label, ...rest }: { value: string; label: string } & Omit<ButtonProps, "value">) {
  const [state, setState] = useState<"idle" | "done" | "failed">("idle");
  useEffect(() => {
    if (state === "idle") return;
    const t = setTimeout(() => setState("idle"), 2000);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <Button
      {...rest}
      onClick={() => navigator.clipboard.writeText(value).then(() => setState("done"), () => setState("failed"))}
    >
      <span key={state} className={`inline-flex ${FADE_IN}`}>
        {state === "done" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      </span>
      <span aria-live="polite">
        <span key={state} className={FADE_IN}>
          {state === "done" ? "Copied" : state === "failed" ? "Copy blocked" : label}
        </span>
      </span>
    </Button>
  );
}

/** Every box you type in has this edge. */
export const FIELD =
  "rounded-lg border border-tintink/45 bg-surface transition-colors duration-150 hover:border-tintink/75 aria-invalid:border-danger";

export function ErrorNote({ id, children }: { id: string; children: string }) {
  // Keeps the last message on screen while the space closes.
  const [last, setLast] = useState(children);
  if (children && children !== last) setLast(children);
  return (
    <>
      <p id={id} role="alert" className="sr-only">{children}</p>
      <Collapse open={!!children}>
        <p aria-hidden className="pb-4 font-medium text-danger">{last}</p>
      </Collapse>
    </>
  );
}

export function Qr({ value }: { value: string }) {
  const [svg, setSvg] = useState("");
  useEffect(() => {
    let on = true;
    QRCode.toString(value, { type: "svg", margin: 1, color: { dark: "#101010", light: "#ffffff" } }).then(
      (s) => on && setSvg(s),
      () => {},
    );
    return () => {
      on = false;
    };
  }, [value]);
  return (
    <div
      role="img"
      aria-label="QR code that opens this clip"
      className="aspect-square w-full max-w-44 overflow-hidden rounded-lg bg-white p-1"
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
