import assert from "node:assert/strict";
import { test } from "node:test";

import { alignPinyin, tokenizeChineseTextWithPinyin } from "@/lib/dictionary";
import { offlineLesson } from "@/lib/offline-lesson";
import { seedStories } from "@/lib/seed-stories";
import { scheduleReview } from "@/lib/word-review";
import { emptyFeed, addStory } from "@/shared/feed";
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

test("the mobile feed contains only stories and keeps a bounded window", () => {
  const story = { id: "first", hskLevel: "1" as const };
  let feed = addStory(emptyFeed<typeof story>(), story);
  assert.deepEqual(feed.items, [{ key: 0, story }]);
  for (let i = 0; i < 90; i++) {
    feed = addStory(feed, { ...story, id: String(i) });
    assert.ok(feed.items.length <= 18);
    const start = feed.items[0].key;
    feed.items.forEach((item, index) => assert.equal(item.key, start + index));
  }
  assert.equal(feed.recent.length, 40);
  assert.equal(feed.recent[0], "50");
  feed = addStory(feed, { ...story, id: "51" });
  assert.equal(feed.recent.at(-1), "51");
  assert.equal(new Set(feed.recent).size, 40);
});

test("story replays get distinct slide keys without inserting a reply prompt", () => {
  const story = { id: "only" };
  const feed = addStory(addStory(emptyFeed<typeof story>(), story), story);
  assert.deepEqual(feed.recent, ["only"]);
  assert.deepEqual(feed.items, [{ key: 0, story }, { key: 1, story }]);
});

test("all feed stories have a single reading edition with substantial text per level", async () => {
  const { episodes, asSection } = await import("@/lib/feed/episodes");
  const long = new Set<string>();
  for (const episode of episodes) {
    const story = seedStories.find(s => s.slug === episode.slug)!;
    assert.deepEqual(story.sections, episode.lines.map(asSection));
    const size = story.hanziText.match(/\p{Script=Han}/gu)!.length;
    assert.ok(size >= 100, story.slug);
    if (size >= 400) long.add(story.hskLevel);
    assert.ok(story.sections.every(s => s.english && s.pinyin));
  }
  assert.deepEqual(long, new Set(["1", "2", "3", "4", "5", "6"]));
});

test("feed diversity separates similar plots and cycles through fresh posts before replay", async () => {
  const { profile, selectBatch, similarity } = await import("@/lib/feed/selection");
  const rows = seedStories.map(s => ({...s, id:s.slug, isSeeded:true, seriesGroupSlug:null, seriesEpisode:null}));
  const story = (slug:string) => rows.find(s => s.slug === slug)!;
  const train = story("tomorrows-message"), lift = story("the-wrong-floor"), bowl = story("one-more-bowl");
  assert.ok(similarity(profile(train),profile(lift)) > similarity(profile(train), profile(bowl)));
  const memory = { recent:[train.id], liked:[], skipped:[] };
  assert.deepEqual(selectBatch([train,lift,bowl],memory,[],new Set(),2,false,()=>.5),[bowl.id,lift.id]);
  const pool = rows.filter(s => s.hskLevel==="1");
  const order=selectBatch(pool,{...memory,recent:[]},[],new Set(),pool.length,false,()=>.5);
  assert.equal(order[0],"breakfast-hotline");
  assert.equal(selectBatch(pool, memory, [], new Set(), 1, "reply-1-2")[0], "reply-1-2");
  assert.equal(new Set(order).size,pool.length);
  assert.equal(selectBatch(pool,{...memory,recent:order},[],new Set(),1,false,()=>.5)[0],order[0]);
});

test("completing a second story returns to the first saved paragraph", async () => {
  const { bookmark, savedCue } = await import("@/lib/feed/model");
  const h: import("@/lib/feed/model").History = { recent: [], liked: [], skipped: [] };
  const a = { id: "a", part: 2 };
  const b = { id: "b", part: 1 };
  bookmark(h, a, false);
  bookmark(h, b, false);
  assert.deepEqual(savedCue(h, "a"), a);
  assert.deepEqual(h.cue, b);
  bookmark(h, b, true);
  assert.deepEqual(h.cue, a);
  assert.equal(savedCue(h, "b"), undefined);
  for (const id of ["c", "d", "e", "f", "g"]) bookmark(h, { ...a, id }, false);
  assert.equal(h.paused?.length, 3);
  assert.equal(savedCue(h, "a"), undefined);
});

test("skipping a resumed scene stops it from being pinned on every visit", async () => {
  const { selectBatch } = await import("@/lib/feed/selection");
  const rows = seedStories.filter(s => s.hskLevel === "1")
    .map(s => ({ ...s, id: s.slug, isSeeded: true, seriesGroupSlug: null, seriesEpisode: null }));
  const id = "breakfast-hotline";
  const memory = { recent: [id], liked: [id], skipped: [id], cue: { id, part: 2 } };
  assert.notEqual(selectBatch(rows, memory, [], new Set(), 1, true)[0], id);
  assert.equal(selectBatch(rows, { ...memory, skipped: [] }, [], new Set(), 1, true)[0], id);
});

test("feed allows ordinary prefetches, limits bursts and refills independently", async () => {
  const { allowFeedRequest } = await import("@/lib/feed/budget");
  for (let i = 0; i < 40; i++) assert.equal(allowFeedRequest("a", 100), true);
  assert.equal(allowFeedRequest("a", 101), false);
  assert.equal(allowFeedRequest("b", 101), true);
  assert.equal(allowFeedRequest("a", 300), true);
});

test("restore keeps valid paragraphs and resets stale or unrelated positions", async () => {
  const { restore } = await import("@/lib/feed/model");
  const lesson = { id: "story", sections: Array(8) } as import("@/lib/feed/model").Lesson;
  assert.equal(restore(lesson, { id: "story", part: 7 }).part, 7);
  assert.equal(restore(lesson, { id: "story", part: 8 }).part, 0);
  assert.deepEqual(restore(lesson, { id: "other", part: 4 }), { id: "story", part: 0 });
});

test("short paragraphs share pages and split paragraphs count only on their last page", async () => {
  const { pageFor, storyPages } = await import("@/lib/feed/pages");
  const pages = storyPages([{first:0,last:0}, {first:0,last:2}, {first:2,last:2}, {first:3,last:3}]);
  assert.deepEqual(pages, [
    { part: 0, offset: 0, ends: [0] },
    { part: 1, offset: 1, ends: [] },
    { part: 1, offset: 2, ends: [1, 2] },
    { part: 3, offset: 0, ends: [3] },
  ]);
  assert.equal(pageFor(pages, 1), 0);
  assert.equal(pageFor(pages, 2), 2);
  assert.equal(pageFor(pages, 1, 9), 2);
  assert.equal(pageFor(pages, 4), 0);
  for (const [index, {part, offset}] of pages.entries()) assert.equal(pageFor(pages, part, offset), index);
});
