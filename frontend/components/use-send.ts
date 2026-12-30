"use client";

import { startTransition, useEffect, useState } from "react";
import { createClip, isLive } from "@/lib/api";
import { encrypt, generateKey } from "@/lib/crypto";
import { type Shared, shareLink } from "@/lib/share";

export const MAX_BYTES = 256 * 1024;
export type Ticket = Shared & {
  link: string;
  burn: boolean;
  expiresAt: number;
  state: "live" | "opened" | "expired";
};

export function useSend() {
  const [text, setTextRaw] = useState("");
  const [ttl, setTtl] = useState(600);
  const [burn, setBurn] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [ticket, setTicket] = useState<Ticket | null>(null);

  const setText = (v: string) => {
    setTextRaw(v);
    setError("");
  };

  const watching = ticket?.state === "live" ? ticket : null;
  useEffect(() => {
    if (!watching) return;
    const end = (state: "opened" | "expired") =>
      startTransition(() =>
        setTicket((t) => (t?.pin === watching.pin && t.state === "live" ? { ...t, state } : t)),
      );
    const expiry = setTimeout(() => end("expired"), Math.max(0, watching.expiresAt - Date.now()));
    const poll = watching.burn
      ? setInterval(async () => {
          if (document.hidden) return;
          try {
            // The server drops the fraction of a second when it sets the expiry, so it can be up to 1 s ahead.
            if (!(await isLive(watching.pin))) end(Date.now() >= watching.expiresAt - 1000 ? "expired" : "opened");
          } catch {
            // Offline for a moment: keep showing the last known state.
          }
        }, 3000)
      : undefined;
    return () => {
      clearTimeout(expiry);
      clearInterval(poll);
    };
  }, [watching]);

  async function send() {
    if (busy) return;
    if (!text.trim()) return setError("Add some text or code first.");
    if (new TextEncoder().encode(text).length > MAX_BYTES) {
      return setError("That's too large to send. The limit is 256 KB.");
    }
    setBusy(true);
    setError("");
    try {
      const key = generateKey();
      const pin = await createClip(await encrypt(text, key), ttl, burn);
      const link = shareLink(location.origin, { pin, key });
      const expiresAt = Date.now() + ttl * 1000;
      startTransition(() => {
        setTicket({ pin, key, burn, link, expiresAt, state: "live" });
        setTextRaw("");
      });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return {
    text, setText, ttl, setTtl, burn, setBurn,
    busy, error, ticket, send, reset: () => startTransition(() => setTicket(null)),
  };
}
export type Send = ReturnType<typeof useSend>;
