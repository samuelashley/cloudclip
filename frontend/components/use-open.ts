"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import { type Fetched, fetchClip } from "@/lib/api";
import { KEY_LENGTH, decrypt, isEnvelope, normalizeKey } from "@/lib/crypto";
import { parseShared } from "@/lib/share";

export type Opened = { text: string; burned: boolean; expiresAt: number };

export const onlyDigits = (v: string) => v.replace(/\D/g, "").slice(0, 6);

export function useOpen() {
  const [pin, setPinRaw] = useState("");
  const [key, setKeyRaw] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setErrorText] = useState("");
  const [errorField, setErrorField] = useState<"pin" | "key" | null>(null);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [fromLink, setFromLink] = useState(false);
  // A one-read clip is gone from the server once fetched. Keep it here so a mistyped key can be corrected.
  const held = useRef<(Fetched & { pin: string }) | null>(null);

  function setError(message: string, field: "pin" | "key" | null = null) {
    setErrorText(message);
    setErrorField(field);
  }
  /** Fills both fields if the text holds a link or a PIN with its key. */
  function filled(v: string) {
    setError("");
    const found = parseShared(v);
    if (!found) return false;
    setPinRaw(found.pin);
    if (found.key) setKeyRaw(found.key);
    return true;
  }
  function setPin(v: string) {
    if (!filled(v)) setPinRaw(onlyDigits(v));
  }
  function setKey(v: string) {
    if (!filled(v)) setKeyRaw(normalizeKey(v));
  }

  useEffect(() => {
    const read = () => {
      const link = parseShared(location.hash);
      if (!link) return;
      setPinRaw(link.pin);
      setKeyRaw(link.key);
      setFromLink(link.key.length === KEY_LENGTH);
      setOpened(null);
      // Take the key out of the address bar and history entry.
      history.replaceState(null, "", location.pathname);
    };
    read();
    addEventListener("hashchange", read);
    return () => removeEventListener("hashchange", read);
  }, []);

  async function open() {
    if (busy) return;
    if (pin.length < 6) return setError("Enter all 6 digits of the PIN.", "pin");
    if (key.length < KEY_LENGTH) return setError("Enter all 8 characters of the key.", "key");
    setBusy(true);
    setError("");
    try {
      if (held.current?.pin !== pin) held.current = { pin, ...(await fetchClip(pin)) };
      const clip = held.current;
      if (!isEnvelope(clip.content)) {
        held.current = null;
        throw new Error("This clip was made with an older version of CloudClip and can't be opened here.");
      }
      let text: string;
      try {
        text = await decrypt(clip.content, key);
      } catch {
        return setError("That key doesn't match. The clip is still held in this tab, so fix the key and try again.", "key");
      }
      held.current = null;
      startTransition(() => setOpened({ text, burned: clip.burned, expiresAt: clip.expiresAt }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    startTransition(() => {
      setOpened(null);
      setPinRaw("");
      setKeyRaw("");
      setFromLink(false);
      setError("");
    });
  }
  return { pin, setPin, key, setKey, busy, error, errorField, opened, open, reset, fromLink };
}
export type Open = ReturnType<typeof useOpen>;
