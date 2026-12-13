import { isDeepStrictEqual } from "node:util";

import { prisma } from "@/lib/prisma";
import { seedSeriesFields } from "@/lib/series";
import { hskLevelValues, storySectionsSchema, type SeedStory } from "@/lib/stories";
import { extractIndexedTerms, replaceStoryHanziTerms } from "@/lib/story-hanzi-index";

export function validateSeed(story: SeedStory) {
  if (!hskLevelValues.includes(story.hskLevel)) throw new Error("Invalid HSK level for " + story.slug);
  for (const section of storySectionsSchema.parse(story.sections)) {
    const count = section.hanzi.match(/\p{Script=Han}/gu)?.length ?? 0;
    const syllables = section.pinyin.normalize("NFC").match(/\p{L}+/gu) ?? [];
    // A rhotic ending (一会儿, yí huìr) shares a syllable with the previous character.
    const erhua = syllables.filter((s) => s.length > 2 && s.endsWith("r")).length;
    if (!count || count !== syllables.length + erhua || !/[a-z]/i.test(section.english)) {
      throw new Error("Check Hanzi, pinyin and translation in " + story.slug + " " + section.hanzi);
    }
  }
}

export async function seedStarterStories(stories: SeedStory[]) {
  stories.forEach(validateSeed);
  const existing = await prisma.story.findMany({
    where: { slug: { in: stories.map((story) => story.slug) } },
    include: { _count: { select: { hanziTerms: true } } },
  });
  let changed = 0;
  for (const story of stories) {
    const data = { ...story, ...seedSeriesFields(story.slug), visibility: "public_seeded" as const, isSeeded: true };
    const previous = existing.find((row) => row.slug === story.slug);
    if (previous && !previous.isSeeded) throw new Error("Seed slug already in use " + story.slug);
    if (previous?._count.hanziTerms && Object.entries(data).every(([key, value]) =>
      isDeepStrictEqual(previous[key as keyof typeof previous], value))) continue;

    const terms = extractIndexedTerms(story);
    await prisma.$transaction(async (tx) => {
      const row = previous
        ? await tx.story.update({ where: { id: previous.id, isSeeded: true }, data })
        : await tx.story.create({ data });
      await replaceStoryHanziTerms(tx, row.id, terms);
    });
    changed++;
  }
  return changed;
}
