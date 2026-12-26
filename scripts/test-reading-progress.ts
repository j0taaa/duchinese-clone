import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("opening, section exposure, rereading and completion are independent and account scoped", {
  skip: !process.env.TEST_DATABASE_URL,
}, async () => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { prisma } = await import("@/lib/prisma");
  const { markStoryRead, listReadStoryIdsForUser, getReadingCounts } = await import("@/lib/story-progress");
  const userId = randomUUID();
  const storyId = randomUUID();
  try {
    await prisma.user.create({ data: { id: userId, name: "Test", email: userId + "@example.test" } });
    await prisma.story.create({ data: {
      id: storyId, slug: storyId, title: "你", titleTranslation: "You", summary: "", excerpt: "",
      visibility: "private_user", authorUserId: userId, level: "beginner", hskLevel: "1", type: "story",
      sections: [{ hanzi: "你你", pinyin: "nǐ nǐ", english: "You" }, { hanzi: "我", pinyin: "wǒ", english: "Me" }],
      hanziText: "你你我", pinyinText: "nǐ nǐ wǒ", englishTranslation: "You and me",
    } });
    const stats = () => prisma.vocabularyRead.findMany({
      where: { userId }, select: { hanzi: true, readCount: true },
    });
    assert.equal(await markStoryRead(randomUUID(), storyId, { sectionIndex: 0 }), false);
    assert.equal(await markStoryRead(userId, storyId, { sectionIndex: 2 }), false);
    await markStoryRead(userId, storyId);
    assert.deepEqual(await stats(), []);
    await Promise.all([0, 0].map((sectionIndex) => markStoryRead(userId, storyId, { sectionIndex })));
    assert.deepEqual(await stats(), [{ hanzi: "你", readCount: 2 }]);
    await prisma.storyRead.updateMany({ where: { userId }, data: { sectionReads: { 0: Date.now() - 310_000 } } });
    await markStoryRead(userId, storyId, { sectionIndex: 0 });
    assert.deepEqual(await stats(), [{ hanzi: "你", readCount: 4 }]);
    await markStoryRead(userId, storyId, { sectionIndex: 1 });
    assert.equal((await prisma.storyRead.findFirstOrThrow({ where: { userId } })).lastSection, 1);
    assert.deepEqual(await listReadStoryIdsForUser(userId), []);
    assert.deepEqual(await getReadingCounts(userId), { stories: 0, characters: 2 });
    await markStoryRead(userId, storyId, { completed: true });
    assert.deepEqual(await listReadStoryIdsForUser(userId), [storyId]);
    assert.deepEqual(await getReadingCounts(userId), { stories: 1, characters: 2 });
    assert.deepEqual(await getReadingCounts(randomUUID()), { stories: 0, characters: 0 });
    assert.equal((await stats()).find((entry) => entry.hanzi === "我")?.readCount, 1);
  } finally {
    await prisma.story.deleteMany({ where: { id: storyId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  }
});
