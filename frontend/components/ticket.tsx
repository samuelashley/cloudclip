"use client";

import { CircleCheck, Clock, Flame, QrCode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { showKey, showPin } from "@/lib/crypto";
import { shareText } from "@/lib/share";
import { Collapse } from "./collapse";
import { Button, CopyButton, Qr } from "./ui";
import type { Send, Ticket as T } from "./use-send";

function TimeLeft({ until }: { until: number }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const s = Math.max(0, Math.round((until - now) / 1000));
  const two = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(s / 3600);
  return (
    <span className="tabular-nums">
      {h > 0 && `${h}:`}
      {two(Math.floor(s / 60) % 60)}:{two(s % 60)} left
    </span>
  );
}

function Status({ t }: { t: T }) {
  const row = "flex min-h-11 items-center gap-2 font-semibold";
  if (t.state === "opened")
    return (
      <p className={`${row} text-ok`}>
        <CircleCheck className="size-5 shrink-0" aria-hidden /> Opened and deleted
      </p>
    );
  if (t.state === "expired")
    return (
      <p className={`${row} text-warm`}>
        <Clock className="size-5 shrink-0" aria-hidden /> Expired and deleted
      </p>
    );
  return (
    <p className={row}>
      {t.burn ? (
        <Flame className="size-5 shrink-0 text-warm" aria-hidden />
      ) : (
        <Clock className="size-5 shrink-0 text-muted" aria-hidden />
      )}
      <span className="leading-tight">
        <TimeLeft until={t.expiresAt} />
        {t.burn && <span className="font-normal text-muted max-sm:block max-sm:text-sm"> or one read</span>}
      </span>
    </p>
  );
}

/** One half of the code band. Each code copies on its own, so the two can travel separately. */
function Code({ label, value, live }: { label: string; value: string; live: boolean }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2 px-5 py-5 sm:px-6">
      <div>
        <span className="text-sm font-semibold first-letter:uppercase inline-block">{label}</span>
        <span className="mt-1 block font-mono text-3xl leading-tight font-bold tracking-tight whitespace-nowrap lg:text-4xl">
          <span className={live ? "" : "strike"}>{value}</span>
        </span>
      </div>
      {live && (
        <CopyButton kind="soft" value={value} label={`Copy ${label}`} className="border border-tintink/30 px-3 text-sm" />
      )}
    </div>
  );
}

const SPOKEN = { live: "Clip ready to share", opened: "Clip opened and deleted", expired: "Clip expired and deleted" };

/** What the sender gets back. */
export function Ticket({ s }: { s: Send }) {
  const [qr, setQr] = useState(false);
  const card = useRef<HTMLElement>(null);
  useEffect(() => {
    // The send button is gone, so keyboard focus would otherwise fall back to the top of the page.
    if (document.activeElement === document.body) card.current?.focus({ preventScroll: true });
  }, []);
  const t = s.ticket;
  if (!t) return null;
  const live = t.state === "live";
  return (
    <section
      ref={card}
      tabIndex={-1}
      aria-label="Your clip"
      className="overflow-hidden rounded-2xl border border-line bg-surface outline-none"
    >
      {/* Announces changes of state only. The countdown itself would be read out every second. */}
      <p role="status" className="sr-only">
        {SPOKEN[t.state]}
      </p>
      <div className="flex items-center justify-between gap-3 py-2 pr-2 pl-5 sm:pl-6">
        <Status t={t} />
        <Button kind={live ? "plain" : "primary"} className="shrink-0 whitespace-nowrap" onClick={s.reset}>
          Send another
        </Button>
      </div>
      <div
        className={`grid divide-y border-t transition-colors duration-300 md:grid-cols-2 md:divide-x md:divide-y-0 ${
          live ? "divide-tintink/20 border-tint bg-tint text-tintink" : "divide-line border-line bg-sunken text-muted"
        }`}
      >
        <Code label="PIN" value={showPin(t.pin)} live={live} />
        <Code label="key" value={showKey(t.key)} live={live} />
      </div>
      {live && (
        <div className="p-5 sm:p-6">
          <div className="grid gap-2 sm:grid-cols-3">
            <CopyButton value={t.link} label="Copy link" className="min-h-12" />
            <CopyButton
              kind="soft"
              value={shareText(t)}
              label="Copy PIN and key"
              className="min-h-12"
            />
            <Button kind="soft" className="min-h-12" aria-expanded={qr} aria-controls="clip-qr" onClick={() => setQr(!qr)}>
              <QrCode className="size-4" aria-hidden /> {qr ? "Hide QR code" : "Show QR code"}
            </Button>
          </div>
          <Collapse open={qr} id="clip-qr">
            <div className="flex flex-col items-center gap-4 pt-5 sm:flex-row sm:gap-6">
              <div className={`w-44 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${qr ? "" : "scale-90"}`}>
                <Qr value={t.link} />
              </div>
              <p className="max-w-[38ch] text-pretty max-sm:text-center">
                Scan with a <b>phone camera</b> to open the clip there. The PIN and key are filled in for you.
              </p>
            </div>
          </Collapse>
          <p className="mt-5 max-w-prose text-sm text-pretty text-muted">
            The link and QR code <b>include the key</b>, so <b>anyone who has them</b> can open the clip. For more
            safety, send the PIN and key in <b>separate places</b>.
          </p>
        </div>
      )}
    </section>
  );
}
