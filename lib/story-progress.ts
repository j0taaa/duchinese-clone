import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { storySectionsSchema } from "@/lib/stories";
import { STORY_ACTIVITY_WINDOW_MS } from "@/lib/story-activity";
import { visibleStoriesWhere } from "@/lib/story-visibility";
import { countTrackedVocabularyOccurrences } from "@/lib/vocabulary";

type Progress = { sectionIndex?: number; completed?: boolean };

export async function markStoryRead(userId: string, storyId: string, progress: Progress = {}): Promise<boolean> {
  const { sectionIndex, completed } = progress;
  const story = await prisma.story.findFirst({
    where: { id: storyId, ...visibleStoriesWhere(userId) },
    select: { sections: true },
  });
  if (!story) return false;
  const section = sectionIndex === undefined ? undefined : storySectionsSchema.parse(story.sections)[sectionIndex];
  if (sectionIndex !== undefined && !section) return false;
  // Dictionary initialization can be expensive on a cold start. Keep it outside the row lock.
  const entries = section ? [...countTrackedVocabularyOccurrences(section.hanzi)].sort(([a], [b]) => a.localeCompare(b)) : [];

  return prisma.$transaction(async (tx) => {
    // The unique row serializes simultaneous section impressions, even on first open.
    // A legacy request without a section only records that the story was opened.
    const [row] = await tx.$queryRaw<{ id: string; sectionReads: Record<string, number> }[]>`
      INSERT INTO "story_read" (id, "userId", "storyId", "readAt", "lastSection", "completedAt")
      VALUES (gen_random_uuid()::text, ${userId}, ${storyId}, NOW(), ${sectionIndex ?? 0},
              CASE WHEN ${Boolean(completed)} THEN NOW() END)
      ON CONFLICT ("userId", "storyId") DO UPDATE SET
        "readAt" = GREATEST("story_read"."readAt", NOW()),
        "lastSection" = COALESCE(${sectionIndex ?? null}::int, "story_read"."lastSection"),
        "completedAt" = COALESCE("story_read"."completedAt", EXCLUDED."completedAt")
      RETURNING id, "sectionReads"
    `;
    if (sectionIndex === undefined) return true;
    const now = new Date();
    if ((row.sectionReads[sectionIndex] ?? 0) > now.getTime() - STORY_ACTIVITY_WINDOW_MS) return true;
    await tx.storyRead.update({
      where: { id: row.id },
      data: { sectionReads: { ...row.sectionReads, [sectionIndex]: now.getTime() } },
    });
    if (entries.length) {
      await tx.$executeRaw`
        INSERT INTO "vocabulary_read" (id, "userId", hanzi, "readCount", "lastReadAt")
        VALUES ${Prisma.join(entries.map(([hanzi, count]) =>
          Prisma.sql`(gen_random_uuid()::text, ${userId}, ${hanzi}, ${count}, ${now})`))}
        ON CONFLICT ("userId", hanzi) DO UPDATE SET
          "readCount" = "vocabulary_read"."readCount" + EXCLUDED."readCount",
          "lastReadAt" = GREATEST("vocabulary_read"."lastReadAt", EXCLUDED."lastReadAt")
      `;
    }
    return true;
  });
}

export async function getReadingCounts(userId: string) {
  // Both tables are unique per reader and story/character. Only the totals reach the profile.
  const [counts] = await prisma.$queryRaw<{ stories: number; characters: number }[]>`
    SELECT
      (SELECT count(*)::int FROM "story_read" WHERE "userId" = ${userId} AND "completedAt" IS NOT NULL) AS stories,
      (SELECT count(*)::int FROM "vocabulary_read" WHERE "userId" = ${userId}) AS characters
  `;
  return counts;
}

export async function listReadStoryIdsForUser(userId: string) {
  const reads = await prisma.storyRead.findMany({
    where: { userId, completedAt: { not: null } },
    select: { storyId: true },
  });
  return reads.map((read) => read.storyId);
}
