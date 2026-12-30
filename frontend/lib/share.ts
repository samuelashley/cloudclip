import { normalizeKey, showKey, showPin } from "./crypto";

/** What the receiver needs. The two builders and the parser belong together: change one, change the others. */
export type Shared = { pin: string; key: string };

/** The key goes after the #, which browsers don't send to servers. */
export const shareLink = (origin: string, { pin, key }: Shared) => `${origin}/open/#pin=${pin}&key=${key}`;

export const shareText = ({ pin, key }: Shared) => `PIN ${showPin(pin)}\nKey ${showKey(key)}`;

/** Reads a link, its fragment, or the text above. The key is empty if a link has none. */
export function parseShared(s: string): Shared | null {
  const text = /PIN\W*(\d{3})\s?(\d{3})\s*Key\W*([0-9A-Z]{4}-?[0-9A-Z]{4})/i.exec(s);
  if (text) return { pin: text[1] + text[2], key: normalizeKey(text[3]) };
  const pin = /pin=(\d{6})/.exec(s)?.[1];
  const key = /key=([0-9A-Za-z-]+)/.exec(s)?.[1];
  return pin ? { pin, key: normalizeKey(key ?? "") } : null;
}
