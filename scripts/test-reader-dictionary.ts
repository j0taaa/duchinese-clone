import assert from "node:assert/strict";
import { test } from "node:test";
import Hanzi from "hanzi";
import { loadCCEDICT } from "hanzi/lib/data/index.js";
import { ensureDictionary, segmentText } from "@/lib/hanzi-segment";
import { seedStories } from "@/lib/seed-stories";

// Run separately from the normal suite. The reference implementation loads
// several large data sets and is intentionally absent from the runtime.
test("both scripts, all alternate readings and longest matches agree with hanzi", () => {
  Hanzi.start();
  const dictionary = ensureDictionary();
  assert.equal(dictionary, ensureDictionary());
  const words = new Set<string>();
  for (const line of loadCCEDICT().split(/\r?\n/)) {
    if (!line || line.startsWith("#")) continue;
    for (const word of line.split(" ", 2)) words.add(word);
  }
  assert.ok(words.size > 160_000);
  for (const word of words) {
    assert.deepEqual(dictionary.definitionLookup(word), Hanzi.definitionLookup(word), word);
    if (/^[\u3400-\u9fff\uf900-\ufaff]+$/u.test(word)) {
      assert.deepEqual(segmentText(word), [word]);
    }
  }

  function reference(text: string) {
    return Array.from(text.matchAll(/[\u3400-\u9fff\uf900-\ufaff]+|[^\u3400-\u9fff\uf900-\ufaff]/gu),
      ([run]) => /^[\u3400-\u9fff\uf900-\ufaff]/u.test(run) ? Hanzi.segment(run) : [run]).flat();
  }
  for (const text of [
    ...seedStories.flatMap(story => story.sections.map(section => section.hanzi)),
    "", "𠀀🙂，a\u0300\n銀行买东西", "㐀".repeat(160),
    "我".repeat(79) + "中华人民共和国" + "银行".repeat(64),
    "中國銀行是銀行".repeat(40), "中文。English?\uF900",
  ]) {
    assert.deepEqual(segmentText(text), reference(text), text);
  }
});
