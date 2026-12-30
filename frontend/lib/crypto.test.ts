import { expect, test } from "bun:test";
import { decrypt, encrypt, generateKey } from "./crypto";

test("opens with the right key only", async () => {
  const key = generateKey();
  const secret = "one\ntwo ✓";
  const envelope = await encrypt(secret, key);
  expect(envelope).toMatch(/^cc1\.[A-Za-z0-9+/]+={0,2}$/);
  expect(await decrypt(envelope, key)).toBe(secret);
  expect(decrypt(envelope, key === "00000000" ? "11111111" : "00000000")).rejects.toThrow();
});
