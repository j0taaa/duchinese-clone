import assert from "node:assert/strict";
import { test } from "node:test";
import { splitSection } from "../lib/story-pages.ts";

test("overflow pages preserve the full text, pronunciation, translation and word tokens in order", () => {
  const tokens = ["你", "好", "！", "小白", "。"].map(text => ({ text, interactive: true }));
  const original = { hanzi: "你好！小白。", pinyin: "Nǐ hǎo! Xiǎo Bái.", english: "Hello, Xiaobai.", tokens };
  const pages = [original];
  for (let i = 0; i < 6; i++) {
    pages.splice(0, pages.length, ...pages.flatMap(part => {
      return splitSection(part) ?? [part];
    }));
  }
  const chinese = pages.filter(part => part.hanzi);
  assert.deepEqual(chinese.map(part => part.hanzi), tokens.map(token => token.text));
  for (const [index, part] of chinese.entries()) {
    assert.deepEqual(part.tokens, [tokens[index]]);
    assert.equal(part.english + part.pinyin, "");
  }
  assert.ok(pages.every(part => !part.pinyin || !part.english));
  for (const key of ["hanzi", "pinyin", "english"]) {
    assert.equal(pages.map(part => part[key]).join(""), original[key]);
  }
  assert.deepEqual(pages.flatMap(part => part.tokens ?? []), tokens);
  assert.ok(pages.every(part => part.hanzi || part.pinyin || part.english));
});

test("a dictionary word stays interactive when it alone exceeds the available height", () => {
  const tokens = [{ text: "银行", interactive: true }];
  assert.equal(splitSection({ hanzi: "银行", english: "", pinyin: "", tokens }), null);
});
