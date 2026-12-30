// Envelope: "cc1." + base64(salt[16] | iv[12] | AES-256-GCM ciphertext).
// The key is derived from the 8-character code and is never sent to the server.
const PREFIX = "cc1.";
const ITERATIONS = 600_000;
const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ"; // Crockford base32: no I, L, O, U
export const KEY_LENGTH = 8;

export function generateKey(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_LENGTH));
  return Array.from(bytes, (b) => ALPHABET[b & 31]).join("");
}

/** Accepts lower case, dashes and the usual look-alikes. */
export function normalizeKey(input: string): string {
  return input
    .toUpperCase()
    .replace(/O/g, "0")
    .replace(/[IL]/g, "1")
    .replace(/[^0-9A-HJKMNP-TV-Z]/g, "")
    .slice(0, KEY_LENGTH);
}

export const showKey = (k: string) => (k.length > 4 ? `${k.slice(0, 4)}-${k.slice(4)}` : k);
export const showPin = (p: string) => (p.length > 3 ? `${p.slice(0, 3)} ${p.slice(3)}` : p);

async function derive(key: string, salt: Uint8Array<ArrayBuffer>) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(key), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: ITERATIONS },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

export async function encrypt(text: string, key: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error("Encryption needs a secure page. Open CloudClip over HTTPS or on localhost.");
  }
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const plain = new TextEncoder().encode(text);
  const cipher = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await derive(key, salt), plain));
  const all = new Uint8Array(28 + cipher.length);
  all.set(salt);
  all.set(iv, 16);
  all.set(cipher, 28);
  let binary = "";
  for (let i = 0; i < all.length; i += 0x8000) binary += String.fromCharCode(...all.subarray(i, i + 0x8000));
  return PREFIX + btoa(binary);
}

export const isEnvelope = (s: string) => s.startsWith(PREFIX);

/** Rejects when the key is wrong or the data was altered. */
export async function decrypt(envelope: string, key: string): Promise<string> {
  const all = Uint8Array.from(atob(envelope.slice(PREFIX.length)), (c) => c.charCodeAt(0));
  const aes = await derive(key, all.slice(0, 16));
  const plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: all.slice(16, 28) }, aes, all.slice(28));
  return new TextDecoder("utf-8", { ignoreBOM: true }).decode(plain);
}
