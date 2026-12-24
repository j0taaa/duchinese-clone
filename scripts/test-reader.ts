import assert from "node:assert/strict";
import { test } from "node:test";

import { alignPinyin, tokenizeChineseTextWithPinyin } from "@/lib/dictionary";
import { offlineLesson } from "@/lib/offline-lesson";
import { seedStories } from "@/lib/seed-stories";
import { scheduleReview } from "@/lib/word-review";
import { conversations } from "@/shared/conversations";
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

test("the first swipe works offline after rendering, and the feed keeps a bounded window", () => {
  const story = { id: "first", hskLevel: "1" as const };
  let feed = addStory(emptyFeed<typeof story>(), story);
  assert.equal(feed.items.length, 2);
  assert.ok("chat" in feed.items[1]);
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

test("a single available story always has a conversation between replays", () => {
  const story = { id: "only", hskLevel: "6" as const };
  let feed = emptyFeed<typeof story>();
  for (let i = 0; i < 10; i++) feed = addStory(feed, story);
  assert.deepEqual(feed.recent, ["only"]);
  for (let i = 1; i < feed.items.length; i++) {
    assert.notEqual("chat" in feed.items[i], "chat" in feed.items[i - 1]);
  }
});

test("every conversation offers different responses and complete reading help", () => {
  for (const chats of Object.values(conversations)) {
    assert.ok(chats.length >= 2);
    for (const { prompt, options } of chats) {
      assert.equal(options.length, 2);
      assert.notEqual(options[0][1][0], options[1][1][0]);
      for (const [hanzi, pinyin, english] of [prompt, ...options.flat()]) {
        assert.ok(english.trim());
        assert.equal(alignPinyin(hanzi, pinyin).length, hanzi.match(/\p{Script=Han}/gu)?.length, hanzi);
      }
    }
  }
});

test("all feed paths, including non-default endings, resolve to the expected text", async () => {
  const { episodes, readingEdition, otherRoute } = await import("@/lib/feed/episodes");
  const { turn, scene } = await import("@/lib/feed/model");
  assert.deepEqual(new Set(episodes.filter(e => e.rounds.length >= 8).map(e => e.level)), new Set(["1","2","3","4","5","6"]));
  for (const e of episodes) {
    assert.ok(e.rounds.length >= 3);
    for (const [prompt] of e.rounds) assert.ok(prompt[0].match(/\p{Script=Han}/gu)!.length >= 20, e.slug);
    const lines = [...readingEdition(e), ...otherRoute(e)];
    for (const {hanzi, pinyin, english} of lines) {
      assert.ok(english.trim());
      assert.equal(alignPinyin(hanzi, pinyin).length, hanzi.match(/\p{Script=Han}/gu)?.length, hanzi);
    }
    for (let path = 0; path < 2 ** e.rounds.length; path++) {
      const answers: number[] = [];
      for (const [part, round] of e.rounds.entries()) {
        const lesson = { rounds:e.rounds.length, callback:!!e.ending } as import("@/lib/feed/model").Lesson;
        const cue = { id:e.slug, part, answers };
        const pending = turn(lesson,cue);
        assert.equal(pending.finished, false);
        assert.equal(lines[pending.prompt].hanzi, round[0][0]);
        const pick = (path >> part) & 1;
        answers.push(pick);
        const result = turn(lesson, cue);
        const frame = scene(lesson, cue);
        assert.equal(frame.reply, result.reply);
        assert.equal(frame.back, part);
        assert.equal(frame.finished, result.finished);
        if (!frame.finished) {
          const next = { ...cue, part: part + 1 };
          assert.deepEqual(frame, scene(lesson, next));
          assert.equal(lines[frame.prompts[0]].hanzi, e.rounds[part + 1][0][0]);
          assert.deepEqual(frame.choices, turn(lesson, next).choices);
        }
        assert.equal(lines[result.reply].hanzi, round[pick * 2 + 1][0]);
        assert.equal(lines[result.reply + 1].hanzi, round[pick * 2 + 2][0]);
        assert.equal(result.finished,part === e.rounds.length - 1);
        if (result.finished && e.ending) assert.equal(lines[result.ending!].hanzi, e.ending[answers[0]][0]);
      }
    }
  }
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

test("completing a second story returns to the first saved decision", async () => {
  const { bookmark, savedCue } = await import("@/lib/feed/model");
  const h: import("@/lib/feed/model").History = { recent: [], liked: [], skipped: [] };
  const a = { id: "a", part: 2, answers: [1, 0] };
  const b = { id: "b", part: 1, answers: [] };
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
  const memory = { recent: [id], liked: [id], skipped: [id], cue: { id, part: 2, answers: [1, 0] } };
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

test("reading pages group short paragraphs and retain saved section indexes", async () => {
  const { scene, readingPages } = await import("@/lib/feed/model");
  const sections = [12, 13, 14, 30, 18, 70].map(size => ({ hanzi: "字".repeat(size) }));
  const lesson = { level: "1", rounds: 0, sections } as import("@/lib/feed/model").Lesson;
  const pages = readingPages(sections, lesson.level);
  assert.deepEqual(pages, [[0, 1, 2], [3, 4], [5]]);
  for (const [part] of sections.entries()) {
    const frame = scene(lesson, { id: "story", part, answers: [] });
    assert.ok(frame.prompts.includes(part));
    assert.equal(frame.next, pages[frame.page + 1]?.[0]);
    assert.equal(frame.back, pages[frame.page - 1]?.[0]);
    assert.equal(frame.finished, part === 5);
  }
});
