import { expect, test } from "bun:test";
import { parseShared, shareLink, shareText } from "./share";

const shared = { pin: "049281", key: "AJYT9GT2" };

test("reads back the link and the text it builds", () => {
  const link = shareLink("https://example.com", shared);
  expect(parseShared(link)).toEqual(shared);
  expect(parseShared(new URL(link).hash)).toEqual(shared);
  expect(parseShared(shareText(shared))).toEqual(shared);
  expect(parseShared(`Here you go:\n${shareText(shared)}\nthanks`)).toEqual(shared);
});

test("a link can come without its key", () => {
  expect(parseShared("https://example.com/open/#pin=049281")).toEqual({ pin: "049281", key: "" });
});

test("leaves ordinary typing alone", () => {
  for (const s of ["", "049", "049281", "049 281", "AJYT-9GT2"]) expect(parseShared(s)).toBeNull();
});
