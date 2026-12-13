import { segmentText } from "@/lib/hanzi-segment";

import { prisma } from "@/lib/prisma";
import { visibleStoriesWhere } from "@/lib/story-visibility";
import { storySectionsSchema, type StorySection } from "@/lib/stories";
import type { PrismaClient, Prisma } from "@/lib/generated/prisma/client";

const MAX_TERM_LENGTH = 128;

const isHanScriptChar = (ch: string) => /^\p{Script=Han}$/u.test(ch);

const isHanOnlyToken = (token: string) =>
  token.length > 0 && [...token].every((ch) => isHanScriptChar(ch));

/**
 * Collects unique Han characters plus multi-character segmented words from title + lesson body.
 * Used to build the DB reverse index for “which stories/series contain this 汉字/词”.
 */
export function extractIndexedTerms(input: {
  title: string;
  hanziText: string;
  sections: Pick<StorySection, "hanzi">[];
}): string[] {
  // Generated lessons store the same body as both joined text and sections.
  const lines = new Set([input.title, ...input.hanziText.split("\n"), ...input.sections.map(s => s.hanzi)]);
  const terms = new Set<string>();
  for (const line of lines) {
    for (const ch of line) {
      if (isHanScriptChar(ch)) terms.add(ch);
    }
    try {
      for (const token of segmentText(line)) {
        if (token.length >= 2 && token.length <= MAX_TERM_LENGTH && isHanOnlyToken(token)) terms.add(token);
      }
    } catch {
      // If a line cannot be segmented, its individual characters are still indexed.
    }
  }
  return [...terms];
}

type IndexDb = PrismaClient | Prisma.TransactionClient;

export function syncStoryHanziIndex(
  db: IndexDb,
  storyId: string,
  input: {
    title: string;
    hanziText: string;
    sections: Pick<StorySection, "hanzi">[];
  },
) {
  return replaceStoryHanziTerms(db, storyId, extractIndexedTerms(input));
}

export async function replaceStoryHanziTerms(db: IndexDb, storyId: string, terms: string[]) {
  await db.storyHanziTerm.deleteMany({ where: { storyId } });
  if (!terms.length) {
    return;
  }
  await db.storyHanziTerm.createMany({
    data: terms.map((term) => ({ storyId, term })),
    skipDuplicates: true,
  });
}

export async function findStoriesByIndexedTerm(term: string, userId?: string | null) {
  return prisma.story.findMany({
    where: { ...visibleStoriesWhere(userId), hanziTerms: { some: { term } } },
    select: {
      id: true,
      slug: true,
      title: true,
      titleTranslation: true,
      seriesGroupSlug: true,
      seriesEpisode: true,
      visibility: true,
    },
    orderBy: { updatedAt: "desc" },
  });
}

/** Distinct `seriesGroupSlug` values for stories that contain the term (episodes of user/generated series). */
export async function findSeriesGroupSlugsByIndexedTerm(term: string, userId?: string | null) {
  const rows = await prisma.story.findMany({
    where: {
      ...visibleStoriesWhere(userId),
      seriesGroupSlug: { not: null },
      hanziTerms: { some: { term } },
    },
    distinct: ["seriesGroupSlug"],
    select: { seriesGroupSlug: true },
  });
  return rows.flatMap(({ seriesGroupSlug }) => seriesGroupSlug ? [seriesGroupSlug] : []);
}

/** Rebuild the full index from current `story` rows (e.g. after migration). */
export async function rebuildAllStoryHanziIndexes() {
  const stories = await prisma.story.findMany({
    select: {
      id: true,
      title: true,
      hanziText: true,
      sections: true,
    },
  });

  for (const row of stories) {
    const sections = storySectionsSchema.parse(row.sections);
    await syncStoryHanziIndex(prisma, row.id, {
      title: row.title,
      hanziText: row.hanziText,
      sections,
    });
  }
}
