import assert from "node:assert/strict";
import { test } from "node:test";

import { GET as getVocabulary } from "@/app/api/mobile/vocabulary/route";
import { buildReaderStory } from "@/lib/dictionary";
import { AiTier, CoinPurchaseStatus } from "@/lib/generated/prisma/enums";
import { serializeMobileCatalog, serializeSeriesFromStories } from "@/lib/mobile-serialization";
import { getFallbackSeedStories } from "@/lib/story-catalog";
import type { AiTier as Tier } from "@/shared/ai-tiers";
import type { CoinPurchaseStatus as PurchaseStatus } from "@/shared/coin-purchases";

test("shared billing types stay independent of Prisma and match its enums", () => {
  const tiers: Record<Tier, Tier> = AiTier;
  const statuses: Record<PurchaseStatus, PurchaseStatus> = CoinPurchaseStatus;
  assert.deepEqual(Object.values(tiers).sort(), ["free", "premium", "standard"]);
  assert.deepEqual(Object.values(statuses).sort(), ["canceled", "expired", "paid", "pending"]);
});

test("mobile summaries contain no lesson bodies and both versions expose public starter series", () => {
  const seeds = getFallbackSeedStories();
  const catalog = serializeMobileCatalog(seeds);
  assert.equal(catalog.stories.length, seeds.length);
  assert.ok(catalog.stories.every((story) => !("sections" in story)));
  assert.ok(catalog.series.length > 0);
  const legacy = serializeSeriesFromStories(seeds);
  assert.deepEqual(legacy.map(series => series.slug).sort(), catalog.series.map(series => series.slug).sort());
  assert.ok(legacy.every((series) => series.isPublic));
  for (const series of catalog.series) {
    assert.equal(series.isPublic, true);
    assert.ok(!("stories" in series));
    for (const id of series.storyIds) assert.ok(catalog.stories.some((story) => story.id === id));
  }
});

test("a cold lesson lookup uses actual words and correct single-character definitions", () => {
  const story = getFallbackSeedStories()[0]!;
  const section = { hanzi: "你学中文。", pinyin: "Nǐ xué Zhōng wén.", english: "You study Chinese." };
  const result = buildReaderStory({ ...story, id: "mobile-dictionary-fixture", sections: [section] });
  const tokens = result.tokenizedSections[0]!.tokens;
  assert.equal(tokens.map((token) => token.text).join(""), section.hanzi);
  assert.ok(tokens.find((token) => token.text === "你")?.definition);
  const learn = tokens.find((token) => token.text === "学");
  assert.equal(learn?.pinyin, "xué");
  assert.match(learn?.definition ?? "", /learn|study/);
  assert.ok(tokens.find((token) => token.text === "中文")?.interactive);
});

test("vocabulary contains zero private statistics and repeat requests transfer no body", async () => {
  const url = "https://example.test/api/mobile/vocabulary";
  const response = getVocabulary(new Request(url));
  const etag = response.headers.get("ETag");
  assert.ok(etag);
  const body: { characters: { readCount: number; lastReadAt: string | null }[] }[] = await response.json();
  assert.ok(body.length);
  assert.ok(body.every((level) => level.characters.every((entry) => !entry.readCount && !entry.lastReadAt)));
  const repeat = getVocabulary(new Request(url, { headers: { "If-None-Match": etag } }));
  assert.equal(repeat.status, 304);
  assert.equal(await repeat.text(), "");
});
