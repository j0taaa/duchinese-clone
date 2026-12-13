import assert from "node:assert/strict";
import { test } from "node:test";

test("a database outage preserves public lessons and fails readiness and private reads", async (t) => {
  // Node test files run in separate processes. Point this Prisma instance at a missing local socket.
  process.env.DATABASE_URL = "postgresql://postgres@localhost/unused?host=/missing-hanzilane-test-socket";
  const { prisma } = await import("@/lib/prisma");
  t.after(() => prisma.$disconnect());
  const { GET } = await import("@/app/api/health/route");
  const { libraryPage, libraryFilters } = await import("@/lib/library");
  const { getAccessibleStoryBySlug } = await import("@/lib/story-catalog");
  const { getViewCounts } = await import("@/lib/view-buffer");
  const { isDatabaseUnavailable } = await import("@/lib/db-availability");
  assert.equal((await GET()).status, 503);
  const { stories } = await libraryPage(libraryFilters({}));
  assert.ok(stories.length && stories.every(s => s.visibility === "public_seeded"));
  const [first] = stories;
  assert.equal((await getViewCounts([first.id])).get(first.id), 0);
  assert.equal((await getAccessibleStoryBySlug(first.slug))?.id, first.id);
  assert.equal(await getAccessibleStoryBySlug("not-a-seed"), null);
  await assert.rejects(libraryPage(libraryFilters({}), "private-account"), isDatabaseUnavailable);
  assert.equal(isDatabaseUnavailable(new Error("invalid query")), false);
});
