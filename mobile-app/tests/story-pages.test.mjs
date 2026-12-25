import assert from "node:assert/strict";
import { test } from "node:test";
import { splitSection } from "../lib/story-pages.ts";

test("overflow pages preserve the full text, pronunciation, translation and word tokens in order", () => {
  const tokens = ["你", "好", "！", "小白", "。"].map(text => ({ text, interactive: true }));
  const original = { hanzi: "你好！小白。", pinyin: "Nǐ hǎo! Xiǎo Bái.", english: "Hello, Xiaobai.", tokens };
  const pages = [original];
  for (let i = 0; i < 6; i++) {
    pages.splice(0, pages.length, ...pages.flatMap(part => {
      if (part.tokens?.length === 1) return [part];
      return splitSection(part) ?? [part];
    }));
  }
  for (const key of ["hanzi", "pinyin", "english"]) {
    assert.equal(pages.map(part => part[key]).join(""), original[key]);
  }
  assert.deepEqual(pages.flatMap(part => part.tokens ?? []), tokens);
  assert.ok(pages.every(part => part.hanzi || part.pinyin || part.english));
});
