import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

test("v2 mobile requests isolate accounts, count full history and reject expired sessions", {
  skip: !process.env.TEST_DATABASE_URL,
}, async () => {
  process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
  const { prisma } = await import("@/lib/prisma");
  const { GET: bootstrap } = await import("@/app/api/mobile/bootstrap/route");
  const { GET: detail } = await import("@/app/api/mobile/stories/[slug]/route");
  const { GET: stats } = await import("@/app/api/mobile/vocabulary/stats/route");
  const owner = randomUUID();
  const other = randomUUID();
  const token = randomUUID();
  const request = (path: string) => new Request(`https://example.test/api/mobile/${path}`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const getStory = (slug: string) => detail(request(`stories/${slug}`), { params: Promise.resolve({ slug }) });
  const ids = [owner, other];

  try {
    await prisma.user.createMany({
      data: ids.map((id) => ({ id, name: "Test", email: id + "@example.test" })),
    });
    await prisma.session.create({
      data: { id: randomUUID(), userId: owner, token, expiresAt: new Date(Date.now() + 60_000) },
    });
    await prisma.story.createMany({
      data: ids.map((id) => ({
        id, slug: id, title: "学", titleTranslation: "Study", summary: "Study", excerpt: "学",
        visibility: "private_user" as const, authorUserId: id, level: "beginner" as const,
        hskLevel: "1", type: "story" as const, hanziText: "学", pinyinText: "xué", englishTranslation: "Study",
        sections: [{ hanzi: "学", pinyin: "xué", english: "Study" }],
      })),
    });
    await prisma.vocabularyRead.createMany({
      data: ids.map((userId, index) => ({ userId, hanzi: "学", readCount: index + 1, lastReadAt: new Date() })),
    });
    const generation = await prisma.aiGenerationRequest.create({ data: { userId: owner } });
    await prisma.aiUsageEvent.createMany({
      data: Array.from({ length: 21 }, () => ({
        userId: owner, generationRequestId: generation.id, model: "test", totalTokens: 5,
      })),
    });

    const snapshot = await bootstrap(request("bootstrap?v=2"));
    assert.equal(snapshot.status, 200);
    assert.match(snapshot.headers.get("Cache-Control") ?? "", /no-store/);
    const body = await snapshot.json();
    assert.equal(body.session.user.id, owner);
    assert.equal(body.usage.length, 20);
    assert.equal(body.usageSummary.generations, 1);
    assert.equal(body.usageSummary.totalTokens, 105);
    assert.ok(body.stories.some((story: { id: string }) => story.id === owner));
    assert.ok(!JSON.stringify(body).includes(other));
    assert.ok(!body.vocabularyLevels);

    const ownStory = await getStory(owner);
    assert.equal(ownStory.status, 200);
    assert.equal((await ownStory.json()).story.sections[0].tokens[0].pinyin, "xué");
    assert.equal((await getStory(other)).status, 404);
    assert.equal((await (await stats(request("vocabulary/stats"))).json()).学.readCount, 1);

    await prisma.session.update({ where: { token }, data: { expiresAt: new Date(0) } });
    assert.equal((await bootstrap(request("bootstrap?v=2"))).status, 401);
    assert.equal((await getStory(owner)).status, 401);
    assert.equal((await stats(request("vocabulary/stats"))).status, 401);
  } finally {
    await prisma.story.deleteMany({ where: { id: { in: ids } } });
    await prisma.aiGenerationRequest.deleteMany({ where: { userId: owner } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
    await prisma.$disconnect();
  }
});
