import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("public and private libraries, feed selection, seed refresh and ownership", {
  skip: !process.env.TEST_DATABASE_URL,
}, async (t) => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  delete process.env.OPENROUTER_API_KEY;
  const { prisma } = await import("@/lib/prisma");
  const { libraryFilters, libraryPage, unpublishStory } = await import("@/lib/library");
  const { findFeedLesson, getAccessibleStoryBySlug } = await import("@/lib/story-catalog");
  const { resolveNextInfiniteStory } = await import("@/lib/infinite-feed");
  const { seedStarterStories } = await import("@/lib/seed-service");
  const { seedStories } = await import("@/lib/seed-stories");
  const owner = randomUUID();
  const reader = randomUUID();
  t.after(async () => {
    await prisma.story.deleteMany({ where: { authorUserId: owner } });
    await prisma.user.deleteMany({ where: { id: { in: [owner, reader] } } });
    await prisma.$disconnect();
  });
  await prisma.user.createMany({ data: [owner, reader].map((id) => ({ id, email: id + "@example.test", name: "Reader" })) });
  await seedStarterStories(seedStories);
  assert.equal(await seedStarterStories(seedStories), 0);
  const coffee = await libraryPage(libraryFilters({ q: "coffee" }));
  assert.equal(coffee.stories.filter((s) => s.seriesGroupSlug === "city-routines").length, 3);
  for (const hskLevel of ["1", "2", "3", "4", "5", "6"] as const) {
    const fallback = await findFeedLesson({ hskLevel, userId: reader, terms: ["absent"] });
    assert.ok(fallback);
    assert.equal(fallback.story.seriesGroupSlug, null);
    assert.equal(fallback.targetHanzi, undefined);
    const lesson = await resolveNextInfiniteStory({ hskLevel, userId: reader, tier: "premium" });
    assert.ok(lesson);
    assert.notEqual(lesson.mode, "generated");
    const next = await resolveNextInfiniteStory({
      hskLevel, userId: reader, tier: "free", excludeIds: [lesson.story.id],
    });
    assert.notEqual(next?.story.id, lesson.story.id);
  }
  assert.equal(await prisma.aiGenerationRequest.count({ where: { userId: reader } }), 0);
  const date = new Date();
  for (let i = 0; i < 3; i++) {
    await prisma.story.create({ data: {
      ...seedStories[0], authorUserId: owner, slug: owner + i, titleTranslation: owner,
      createdAt: date, visibility: i === 0 ? "public_user" : "private_user",
    } });
  }
  const filters = libraryFilters({ q: owner });
  const [published] = (await libraryPage(filters)).stories;
  assert.ok(published);
  const continuous = { hskLevel: "1" as const, userId: reader, continuous: true, tier: "free" as const };
  const firstPick = await resolveNextInfiniteStory(continuous);
  assert.equal(firstPick?.story.id, published.id);
  const recent = [published.id];
  const expected = seedStories.filter((story) => story.hskLevel === "1");
  const slugs = [];
  for (let index = 0; index < expected.length; index++) {
    const next = await resolveNextInfiniteStory({ ...continuous, excludeIds: recent });
    assert.ok(next?.story.isSeeded);
    slugs.push(next.story.slug);
    recent.push(next.story.id);
  }
  assert.deepEqual(slugs.sort(), expected.map((story) => story.slug).sort());
  const replay = await resolveNextInfiniteStory({ ...continuous, excludeIds: recent });
  assert.equal(replay?.story.id, published.id);
  assert.equal(await prisma.aiGenerationRequest.count({ where: { userId: reader } }), 0);
  assert.equal(await unpublishStory(reader, published.id), 0);
  assert.equal(await getAccessibleStoryBySlug(owner + 1, reader), null);
  const first = await libraryPage(filters, owner, 2);
  assert.ok(first.next);
  const last = await libraryPage({ ...filters, after: first.next }, owner, 2);
  assert.equal(last.next, undefined);
  assert.equal(new Set([...first.stories, ...last.stories].map((s) => s.id)).size, 3);
  assert.equal(await unpublishStory(owner, published.id), 1);
  assert.equal((await libraryPage(filters)).stories.length, 0);
  assert.equal(await getAccessibleStoryBySlug(published.slug, reader), null);
  assert.ok((await findFeedLesson({ ...continuous, userId: owner, excludeIds: recent }))?.story.isSeeded);
});
