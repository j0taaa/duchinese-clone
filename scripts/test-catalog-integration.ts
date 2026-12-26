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
  const { findFeedLesson, getAccessibleStoryBySlug, getPublicAuthorProfile } = await import("@/lib/story-catalog");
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
  const { getSeriesOverviewBySlug, getAccessibleSeriesBySlug } = await import("@/lib/story-catalog");
  const overview = await getSeriesOverviewBySlug("city-routines");
  const full = await getAccessibleSeriesBySlug("city-routines");
  assert.equal(overview?.stories.length, 3);
  assert.deepEqual(overview?.storySlugs, full?.storySlugs);
  assert.ok(overview?.stories.every(s => s.visibility === "public_seeded" && !("sections" in s)));
  assert.ok(full?.stories.every(s => s.englishTranslation && s.sections.length));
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
    assert.ok(next, `Expected another free lesson for HSK ${hskLevel}`);
    assert.notEqual(next.story.id, lesson.story.id);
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
  const profile = await getPublicAuthorProfile(owner);
  assert.deepEqual(profile?.stories.map(story => story.id), [published.id]);
  assert.equal(profile?.stories[0].authorName, "Reader");
  assert.ok(profile && !("sections" in profile.stories[0]));
  assert.deepEqual((await getPublicAuthorProfile(reader))?.stories, []);
  assert.equal(await getPublicAuthorProfile(randomUUID()), null);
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

test("reading feed resumes a public story, respects unpublishing and requires explicit series continuation", {
  skip: !process.env.TEST_DATABASE_URL,
}, async t => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { prisma } = await import("@/lib/prisma");
  const { loadFeed } = await import("@/lib/feed/server");
  const { seedStories } = await import("@/lib/seed-stories");
  const { markStoryRead } = await import("@/lib/story-progress");
  const owner = randomUUID();
  const memory = { recent: [], liked: [], skipped: [] };
  await prisma.user.create({ data: {id:owner,name:"Test",email:owner+"@example.test"} });
  t.after(async () => {
    await prisma.story.deleteMany({where:{authorUserId:owner}});
    await prisma.user.delete({where:{id:owner}});
    await prisma.$disconnect();
  });
  const [first] = await loadFeed("1",memory,owner);
  const story = seedStories.find(s => s.slug === first.slug)!;
  assert.equal(first.slug, "breakfast-hotline");
  assert.deepEqual(first.sections.map(s => s.hanzi), story.sections.map(s => s.hanzi));
  assert.ok(!("rounds" in first));
  assert.ok(await markStoryRead(owner, first.id, { sectionIndex: first.sections.length - 1 }));
  assert.equal(await markStoryRead(owner, first.id, { sectionIndex: first.sections.length }), false);
  const ids: string[] = [];
  for (const seriesEpisode of [1,2,3]) {
    const s=await prisma.story.create({data:{
      ...seedStories[0], slug:owner+seriesEpisode, authorUserId:owner,seriesEpisode,seriesGroupSlug:owner,
      visibility:seriesEpisode===3?"private_user":"public_user",
    }});
    ids.push(s.id);
  }
  // The older public series and the starter episodes must survive catalog rotation.
  await prisma.story.createMany({data:Array.from({length:401},(_,i) => ({
    ...seedStories[0], slug:owner+"-new-"+i, authorUserId:owner, visibility:"public_user" as const,
  }))});
  assert.equal((await loadFeed("1",memory,owner))[0].id, first.id);
  const resume = (id:string) => loadFeed("1",{...memory,cue:{id,part:1}},owner,[],true);
  assert.equal((await resume(ids[0]))[0].nextId,ids[1]);
  const [second] = await loadFeed("1",memory,owner,[],false,ids[0]);
  assert.equal(second.id,ids[1]);
  assert.equal(second.nextId,undefined);
  assert.ok(!(await resume(ids[2])).some(item=>item.id===ids[2]));
  await prisma.story.update({where:{id:ids[1]},data:{visibility:"private_user"}});
  assert.deepEqual(await loadFeed("1",memory,owner,[],false,ids[0]),[]);
  assert.ok(!(await resume(ids[1])).some(item=>item.id===ids[1]));
});

test("legacy story choices become paragraph bookmarks exactly once", async () => {
  const { readMemory } = await import("@/lib/feed/server");
  const old = { recent: [], liked: [], skipped: [], cue: { id: "a", part: 2, answers: [0, 1, 1] },
    paused: [{ id: "b", part: 3, answers: [] }, { id: "c", part: 3, answers: [1, 1, 0] }] };
  const migrated = readMemory(JSON.stringify(old));
  assert.deepEqual(migrated.cue, { id: "a", part: 5 });
  assert.deepEqual(migrated.paused, [{ id: "b", part: 3 }, { id: "c", part: 6 }]);
  assert.deepEqual(readMemory(JSON.stringify(migrated)), migrated);
});

test("a page inside a long paragraph survives the feed cookie round trip", async () => {
  const { readMemory } = await import("@/lib/feed/server");
  const history = { recent: [], liked: [], skipped: [], cue: { id: "story", part: 0, offset: 2 } };
  assert.deepEqual(readMemory(JSON.stringify(history)), history);
});
