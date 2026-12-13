import assert from "node:assert/strict";
import { test } from "node:test";

import { alignPinyin, tokenizeChineseTextWithPinyin } from "@/lib/dictionary";
import { offlineLesson } from "@/lib/offline-lesson";
import { seedStories } from "@/lib/seed-stories";
import { scheduleReview } from "@/lib/word-review";
import { matchesPinyin } from "@/shared/pinyin";

test("all starter sections preserve alignment, including rhotic 儿", () => {
  for (const story of seedStories) {
    for (const { hanzi, pinyin } of story.sections) {
      assert.equal(alignPinyin(hanzi, pinyin).length, hanzi.match(/\p{Script=Han}/gu)?.length, story.slug);
    }
  }
});

test("dictionary selection preserves tone marks, numeric tones, punctuation and joined spellings", () => {
  for (const [text, input, expected] of [
    ["得", "děi", "děi"], ["中", "zhòng", "zhòng"], ["数", "shu3", "shǔ"], ["发", "fa\u0300", "fà"],
  ]) {
    assert.equal(tokenizeChineseTextWithPinyin(text, input)[0].pinyin, expected);
  }
  assert.deepEqual(alignPinyin("你好，银行", "ni3hao3, yínháng"), ["nǐ", "hǎo", "yín", "háng"]);
  const sentence = tokenizeChineseTextWithPinyin("我还得去银行。", "Wǒ hái děi qù yínháng.");
  assert.deepEqual(sentence.filter((token) => token.pinyin).map((token) => token.pinyin),
    ["wǒ", "hái", "děi", "qù", "yín háng"]);
  assert.deepEqual(alignPinyin("你好", "hǎo"), []);
});

test("vocabulary searches support tone marks, numbers and unmarked pinyin", () => {
  for (const q of ["lü", "lv", "lu:4", "lü4", "lǜ", "LǛ"]) assert.ok(matchesPinyin("lǜ", q), q);
  assert.equal(matchesPinyin("lǜ", "lǚ"), false);
  assert.equal(matchesPinyin("hǎo", "hao"), true);
});

test("repeated successful recall increases intervals while a miss restarts review", () => {
  assert.deepEqual(scheduleReview(0, true, 0), { streak: 1, dueAt: new Date(86_400_000) });
  assert.equal(scheduleReview(1, true, 0).dueAt.getTime(), 3 * 86_400_000);
  assert.equal(scheduleReview(99, true, 0).dueAt.getTime(), 30 * 86_400_000);
  assert.deepEqual(scheduleReview(5, false, 0), { streak: 0, dueAt: new Date(60_000) });
});

test("standalone downloads contain an escaped glossary and reject private stories", () => {
  const story = {
    ...seedStories[0], id: "private-identifier", emojiTitle: "", visibility: "public_user" as const,
    isSeeded: false, authorName: "author-name", authorUserId: "author-id", lessonLength: null,
    createdAt: new Date(), updatedAt: new Date(), seriesGroupSlug: null, seriesEpisode: null,
    seriesTitle: null, seriesTitleTranslation: null, seriesSummary: null,
    tokenizedSections: [{ hanzi: "你好", pinyin: "nǐ hǎo", english: "<script>",
      tokens: [{ text: "你好", definition: "<img>", pinyin: "nǐ hǎo", interactive: true }] }],
  };
  const html = offlineLesson(story);
  assert.doesNotMatch(html, /<script|<img|author-name|private-identifier|author-id/);
  assert.match(html, /&lt;img&gt;/);
  assert.match(html, /href="#term-0-0"/);
  assert.throws(() => offlineLesson({ ...story, visibility: "private_user" }));
});
