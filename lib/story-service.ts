import { randomUUID } from "node:crypto";

import { lockSeries } from "@/lib/series-lock";
import type { GeneratedSeriesEpisode } from "@/lib/ai";
import { completeGenerationLease } from "@/lib/ai-generation-lease";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { LessonLength } from "@/lib/story-length-standards";
import { mapStory } from "@/lib/story-catalog";
export * from "@/lib/story-catalog";
export { seedStarterStories } from "@/lib/seed-service";
import { extractIndexedTerms, replaceStoryHanziTerms } from "@/lib/story-hanzi-index";
import { newStorySlug, saveWithUniqueSlug } from "@/lib/story-slug";
import {
  type AppStory,
  type HskLevel,
  type StoryLevel,
  type StoryType,
  type StoryVisibility,
} from "@/lib/stories";
import {
  getVocabularyCharactersUpToLevel,
  type VocabularyCharacterEntry,
} from "@/lib/vocabulary";

function shuffleArray<T>(items: T[]) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

export function rankVocabularyByStaleness(
  characters: VocabularyCharacterEntry[],
  stats: Map<string, { readCount: number; lastReadAt: Date | string | null }>,
) {
  return characters
    .map((entry) => {
      const stat = stats.get(entry.hanzi);

      return {
        ...entry,
        readCount: stat?.readCount ?? 0,
        lastReadAt: stat?.lastReadAt ? new Date(stat.lastReadAt) : null,
      };
    })
    .sort((left, right) => {
      if (left.lastReadAt === null && right.lastReadAt !== null) {
        return -1;
      }

      if (left.lastReadAt !== null && right.lastReadAt === null) {
        return 1;
      }

      if (left.lastReadAt && right.lastReadAt) {
        const timeDiff = left.lastReadAt.getTime() - right.lastReadAt.getTime();

        if (timeDiff !== 0) {
          return timeDiff;
        }
      }

      if (left.readCount !== right.readCount) {
        return left.readCount - right.readCount;
      }

      if (left.hskLevel !== right.hskLevel) {
        return Number(left.hskLevel) - Number(right.hskLevel);
      }

      return left.hanzi.localeCompare(right.hanzi, "zh-Hans-CN");
    });
}

function getReviewCharacterTargetCount(count: number) {
  if (count >= 4) {
    return 3 + Math.floor(Math.random() * 2);
  }

  return Math.max(0, count);
}

export { markStoryRead, listReadStoryIdsForUser } from "@/lib/story-progress";

export async function getVocabularyReadStatsForUser(userId: string) {
  const reads = await prisma.vocabularyRead.findMany({
    where: {
      userId,
    },
    select: {
      hanzi: true,
      readCount: true,
      lastReadAt: true,
    },
  });

  return new Map(
    reads.map((entry) => [
      entry.hanzi,
      {
        readCount: entry.readCount,
        lastReadAt: entry.lastReadAt,
      },
    ]),
  );
}

export type SuggestedReviewCharacter = {
  hanzi: string;
  pinyin: string | null;
  definition: string | null;
  hskLevel: HskLevel;
  readCount: number;
  lastReadAt: Date | null;
};

export async function listReviewCharacterCandidatesForUser(
  userId: string,
  hskLevel: HskLevel,
) {
  const stats = await getVocabularyReadStatsForUser(userId);
  const ranked = rankVocabularyByStaleness(
    getVocabularyCharactersUpToLevel(hskLevel),
    stats,
  );

  return ranked.slice(0, 20);
}

export async function getSuggestedReviewCharactersForUser(
  userId: string,
  hskLevel: HskLevel,
) {
  const candidates = await listReviewCharacterCandidatesForUser(userId, hskLevel);
  const targetCount = getReviewCharacterTargetCount(candidates.length);

  if (!targetCount) {
    return [];
  }

  const chosen = new Set(
    shuffleArray(candidates)
      .slice(0, targetCount)
      .map((entry) => entry.hanzi),
  );

  return candidates.filter((entry) => chosen.has(entry.hanzi));
}

export async function validateSuggestedReviewCharactersForUser(input: {
  userId: string;
  hskLevel: HskLevel;
  selectedCharacters: string[];
}) {
  // Preserve the preview exactly, even if the learner just read another story.
  // Candidates still have to belong to the requested HSK vocabulary.
  if (input.selectedCharacters.length) {
    const allowed = new Map(getVocabularyCharactersUpToLevel(input.hskLevel).map((entry) => [entry.hanzi, entry]));
    return [...new Set(input.selectedCharacters)].flatMap((hanzi) => {
      const entry = allowed.get(hanzi);
      return entry ? [entry] : [];
    });
  }

  return getSuggestedReviewCharactersForUser(input.userId, input.hskLevel);
}

export type AiUsageProfileSummary = {
  totalPromptTokens: number;
  totalCompletionTokens: number;
  totalTokens: number;
  totalCostCredits: Prisma.Decimal | null;
};

export type AiUsageProfileRow = {
  id: string;
  createdAt: Date;
  model: string;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  costCredits: Prisma.Decimal | null;
  story: { titleTranslation: string; slug: string } | null;
};

export async function getAiUsageProfileData(userId: string): Promise<{
  summary: AiUsageProfileSummary;
  recent: AiUsageProfileRow[];
}> {
  const [aggregate, recentRaw] = await Promise.all([
    prisma.aiUsageEvent.aggregate({
      where: { userId },
      _sum: {
        promptTokens: true,
        completionTokens: true,
        totalTokens: true,
        costCredits: true,
      },
    }),
    prisma.aiUsageEvent.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        createdAt: true,
        model: true,
        promptTokens: true,
        completionTokens: true,
        totalTokens: true,
        costCredits: true,
        story: {
          select: {
            titleTranslation: true,
            slug: true,
          },
        },
      },
    }),
  ]);

  const recent: AiUsageProfileRow[] = recentRaw.map((row) => ({
    id: row.id,
    createdAt: row.createdAt,
    model: row.model,
    promptTokens: row.promptTokens,
    completionTokens: row.completionTokens,
    totalTokens: row.totalTokens,
    costCredits: row.costCredits,
    story: row.story,
  }));

  return {
    summary: {
      totalPromptTokens: aggregate._sum.promptTokens ?? 0,
      totalCompletionTokens: aggregate._sum.completionTokens ?? 0,
      totalTokens: aggregate._sum.totalTokens ?? 0,
      totalCostCredits: aggregate._sum.costCredits ?? null,
    },
    recent,
  };
}

export async function createGeneratedStory(input: {
  userId: string;
  slug: string;
  title: string;
  titleTranslation: string;
  summary: string;
  excerpt: string;
  hanziText: string;
  pinyinText: string;
  englishTranslation: string;
  sections: AppStory["sections"];
  type: StoryType;
  hskLevel: HskLevel;
  level: StoryLevel;
  visibility: StoryVisibility;
  lessonLength?: LessonLength | null;
  generationRequestId: string;
}) {
  const terms = extractIndexedTerms(input);

  return saveWithUniqueSlug(retry => prisma.$transaction(async (tx) => {
    const story = await tx.story.create({
      data: {
        slug: retry ? newStorySlug(input.titleTranslation, input.title) : input.slug,
        title: input.title,
        titleTranslation: input.titleTranslation,
        summary: input.summary,
        excerpt: input.excerpt,
        hanziText: input.hanziText,
        pinyinText: input.pinyinText,
        englishTranslation: input.englishTranslation,
        sections: input.sections,
        type: input.type,
        hskLevel: input.hskLevel,
        level: input.level,
        visibility: input.visibility,
        isSeeded: false,
        authorUserId: input.userId,
        lessonLength: input.lessonLength ?? null,
      },
    });

    await tx.aiUsageEvent.updateMany({
      where: { generationRequestId: input.generationRequestId },
      data: { storyId: story.id },
    });

    await replaceStoryHanziTerms(tx, story.id, terms);

    await completeGenerationLease(tx, input.generationRequestId, input.userId, story.slug);
    return mapStory(story);
  }));
}

function newSeriesGroupSlug() {
  return `gen-${randomUUID()}`;
}

export async function createGeneratedSeries(input: {
  userId: string;
  seriesGroupSlug: string;
  seriesTitle: string;
  seriesTitleTranslation: string;
  seriesSummary: string;
  episodes: GeneratedSeriesEpisode[];
  type: StoryType;
  hskLevel: HskLevel;
  level: StoryLevel;
  visibility: StoryVisibility;
  lessonLength: LessonLength;
  generationRequestId: string;
}) {
  // Tokenization is synchronous and can use the entire database transaction timeout.
  const indexedEpisodes = input.episodes.map((episode) => ({ episode, terms: extractIndexedTerms(episode) }));

  return saveWithUniqueSlug(() => prisma.$transaction(async (tx) => {
    const mapped: AppStory[] = [];

    for (const [index, { episode, terms }] of indexedEpisodes.entries()) {
      const slug = newStorySlug(episode.titleTranslation, episode.title);

      const row = await tx.story.create({
        data: {
          slug,
          title: episode.title,
          titleTranslation: episode.titleTranslation,
          summary: episode.summary,
          excerpt: episode.excerpt,
          hanziText: episode.hanziText,
          pinyinText: episode.pinyinText,
          englishTranslation: episode.englishTranslation,
          sections: episode.sections,
          type: input.type,
          hskLevel: input.hskLevel,
          level: input.level,
          visibility: input.visibility,
          isSeeded: false,
          author: { connect: { id: input.userId } },
          seriesGroupSlug: input.seriesGroupSlug,
          seriesEpisode: index + 1,
          seriesTitle: input.seriesTitle,
          seriesTitleTranslation: input.seriesTitleTranslation,
          seriesSummary: input.seriesSummary,
          lessonLength: input.lessonLength,
        },
        include: {
          author: {
            select: {
              name: true,
            },
          },
        },
      });

      await replaceStoryHanziTerms(tx, row.id, terms);

      mapped.push(mapStory(row));
    }

    const first = mapped[0];

    if (first) {
      await tx.aiUsageEvent.updateMany({
        where: { generationRequestId: input.generationRequestId },
        data: { storyId: first.id },
      });
    }

    await completeGenerationLease(tx, input.generationRequestId, input.userId, first.slug);
    return {
      seriesSlug: input.seriesGroupSlug,
      stories: mapped,
      firstStory: first ?? mapped[0]!,
    };
  }));
}

export async function appendGeneratedSeriesEpisode(input: {
  userId: string;
  seriesGroupSlug: string;
  seriesTitle: string;
  seriesTitleTranslation: string;
  seriesSummary: string;
  episode: GeneratedSeriesEpisode;
  type: StoryType;
  hskLevel: HskLevel;
  level: StoryLevel;
  lessonLength: LessonLength;
  generationRequestId: string;
}): Promise<AppStory> {
  const ep = input.episode;
  const terms = extractIndexedTerms(ep);

  return saveWithUniqueSlug(() => prisma.$transaction(async (tx) => {
    // Assign the episode number and insert it under the same series lock.
    await lockSeries(tx, input.seriesGroupSlug);
    // The author may have unpublished the series while the model was running.
    const anchor = await tx.story.findFirstOrThrow({
      where: { seriesGroupSlug: input.seriesGroupSlug, authorUserId: input.userId, isSeeded: false },
      orderBy: { seriesEpisode: "asc" },
      select: { visibility: true },
    });
    const { _max } = await tx.story.aggregate({
      where: { seriesGroupSlug: input.seriesGroupSlug },
      _max: { seriesEpisode: true },
    });
    const nextEpisodeNumber = (_max.seriesEpisode ?? 0) + 1;
    const slug = newStorySlug(ep.titleTranslation, ep.title);

    const row = await tx.story.create({
      data: {
        slug,
        title: ep.title,
        titleTranslation: ep.titleTranslation,
        summary: ep.summary,
        excerpt: ep.excerpt,
        hanziText: ep.hanziText,
        pinyinText: ep.pinyinText,
        englishTranslation: ep.englishTranslation,
        sections: ep.sections,
        type: input.type,
        hskLevel: input.hskLevel,
        level: input.level,
        visibility: anchor.visibility,
        isSeeded: false,
        author: { connect: { id: input.userId } },
        seriesGroupSlug: input.seriesGroupSlug,
        seriesEpisode: nextEpisodeNumber,
        seriesTitle: input.seriesTitle,
        seriesTitleTranslation: input.seriesTitleTranslation,
        seriesSummary: input.seriesSummary,
        lessonLength: input.lessonLength,
      },
      include: {
        author: {
          select: {
            name: true,
          },
        },
      },
    });

    await tx.aiUsageEvent.updateMany({
      where: { generationRequestId: input.generationRequestId },
      data: { storyId: row.id },
    });

    await replaceStoryHanziTerms(tx, row.id, terms);

    await completeGenerationLease(tx, input.generationRequestId, input.userId, row.slug);
    return mapStory(row);
  }, { isolationLevel: "ReadCommitted" }));
}

export { newSeriesGroupSlug };
