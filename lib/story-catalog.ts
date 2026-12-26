import { cache } from "react";
import { isDatabaseUnavailable } from "@/lib/db-availability";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import type { LessonLength } from "@/lib/story-length-standards";
import { publicStoryVisibilities, visibleStoriesWhere } from "@/lib/story-visibility";
import { getStoryEmojiTitle } from "@/lib/story-labels";
import { getSeedSeriesStorySlugs, getSeriesBySlug, getSeriesForStory, hydrateSeries, seedSeriesFields } from "@/lib/series";
import { seedStories } from "@/lib/seed-stories";
import {
  type AppStory,
  type HskLevel,
  hskLevelValues,
  type SeedStory,
  storySectionsSchema,
  type StoryLevel,
  type StorySummary,
  type StoryType,
  type StoryVisibility,
} from "@/lib/stories";

const fallbackSeedTimestamp = new Date("2026-04-02T00:00:00.000Z");

function mapSeedStory(story: SeedStory): AppStory {
  return {
    id: `seed-${story.slug}`,
    slug: story.slug,
    title: story.title,
    titleTranslation: story.titleTranslation,
    emojiTitle: getStoryEmojiTitle({
      id: `seed-${story.slug}`,
      slug: story.slug,
      titleTranslation: story.titleTranslation,
      summary: story.summary,
      type: story.type,
    }),
    summary: story.summary,
    excerpt: story.excerpt,
    hanziText: story.hanziText,
    pinyinText: story.pinyinText,
    englishTranslation: story.englishTranslation,
    sections: story.sections,
    type: story.type,
    hskLevel: story.hskLevel,
    level: story.level,
    visibility: "public_seeded",
    isSeeded: true,
    authorUserId: null,
    authorName: null,
    ...seedSeriesFields(story.slug),
    lessonLength: null,
    createdAt: fallbackSeedTimestamp,
    updatedAt: fallbackSeedTimestamp,
  };
}

export function getFallbackSeedStories() {
  return seedStories.map(mapSeedStory);
}

function normalizeHskLevel(value: string): HskLevel {
  return (hskLevelValues as readonly string[]).includes(value) ? (value as HskLevel) : "1";
}

export const storySummarySelect = {
  id: true,
  slug: true,
  title: true,
  titleTranslation: true,
  summary: true,
  excerpt: true,
  type: true,
  hskLevel: true,
  isSeeded: true,
  author: { select: { name: true } },
  seriesGroupSlug: true,
  seriesEpisode: true,
  seriesTitle: true,
  seriesTitleTranslation: true,
  seriesSummary: true,
  createdAt: true,
} satisfies Prisma.StorySelect;

type StorySummaryRecord = Pick<StorySummary,
  "id" | "slug" | "title" | "titleTranslation" | "summary" | "excerpt" | "isSeeded" | "createdAt"
> & Partial<Pick<StorySummary,
  "seriesGroupSlug" | "seriesEpisode" | "seriesTitle" | "seriesTitleTranslation" | "seriesSummary"
>> & {
  type: StoryType;
  hskLevel: string;
  author?: { name: string } | null;
};

export function mapStorySummary(record: StorySummaryRecord): StorySummary {
  return {
    id: record.id,
    slug: record.slug,
    title: record.title,
    titleTranslation: record.titleTranslation,
    emojiTitle: getStoryEmojiTitle(record),
    summary: record.summary,
    excerpt: record.excerpt,
    hskLevel: normalizeHskLevel(record.hskLevel),
    isSeeded: record.isSeeded,
    authorName: record.author?.name ?? null,
    seriesGroupSlug: record.seriesGroupSlug ?? null,
    seriesEpisode: record.seriesEpisode ?? null,
    seriesTitle: record.seriesTitle ?? null,
    seriesTitleTranslation: record.seriesTitleTranslation ?? null,
    seriesSummary: record.seriesSummary ?? null,
    createdAt: record.createdAt,
  };
}

export function mapStory(record: StorySummaryRecord & {
  hanziText: string;
  pinyinText: string;
  englishTranslation: string;
  sections: Prisma.JsonValue;
  level: StoryLevel;
  visibility: StoryVisibility;
  authorUserId: string | null;
  lessonLength?: LessonLength | null;
  updatedAt: Date;
}): AppStory {
  return {
    ...mapStorySummary(record),
    hanziText: record.hanziText,
    pinyinText: record.pinyinText,
    englishTranslation: record.englishTranslation,
    sections: storySectionsSchema.parse(record.sections),
    type: record.type,
    level: record.level,
    visibility: record.visibility,
    authorUserId: record.authorUserId,
    lessonLength: record.lessonLength ?? null,
    updatedAt: record.updatedAt,
  };
}

export async function listVisibleStorySummaries(userId?: string | null) {
  try {
    const stories = await prisma.story.findMany({
      where: visibleStoriesWhere(userId),
      orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }],
      select: storySummarySelect,
    });
    return stories.map(mapStorySummary);
  } catch (error) {
    if (!userId && isDatabaseUnavailable(error)) {
      return getFallbackSeedStories().map(mapStorySummary);
    }
    throw error;
  }
}

export async function listGeneratedStorySummariesForUser(userId: string) {
  const stories = await prisma.story.findMany({
    where: { authorUserId: userId, isSeeded: false },
    orderBy: { createdAt: "desc" },
    select: { ...storySummarySelect, author: false },
  });
  return stories.map(mapStorySummary);
}

export async function findFeedLesson(input: {
  hskLevel: HskLevel;
  userId?: string | null;
  terms?: string[];
  excludeIds?: string[];
  continuous?: boolean;
}) {
  const { hskLevel, userId, terms = [], excludeIds = [] } = input;
  const publicVisibilities = Prisma.join(
    publicStoryVisibilities.map((visibility) => Prisma.sql`${visibility}::"StoryVisibility"`),
  );
  const focus = terms.length ? Prisma.sql`(
    SELECT t.term FROM "story_hanzi_term" t
    WHERE t."storyId" = s.id AND t.term IN (${Prisma.join(terms)})
    LIMIT 1
  )` : Prisma.sql`NULL::text`;
  const completed = userId ? Prisma.sql`EXISTS (
    SELECT 1 FROM "story_read" r
    WHERE r."storyId" = s.id AND r."userId" = ${userId} AND r."completedAt" IS NOT NULL
  )` : Prisma.sql`false`;
  // The scrolling clients send distinct IDs oldest first. Revisit the least recent
  // only after exhausting the level. Older clients still expect a finite unread list.
  const recent = excludeIds.length
    ? Prisma.sql`array_position(ARRAY[${Prisma.join(excludeIds)}]::text[], s.id)`
    : Prisma.sql`NULL::integer`;
  const continuous = input.continuous === true;
  try {
    const [candidate] = await prisma.$queryRaw<{ id: string; term: string | null; done: boolean }[]>`
      SELECT id, term, done FROM (
        SELECT s.id, ${focus} AS term, ${completed} AS done, ${recent} AS recent,
          s.visibility = 'public_user' AS community, char_length(s."hanziText") AS length
        FROM "story" s
        WHERE s."hskLevel" = ${hskLevel}
          AND s.visibility IN (${publicVisibilities})
          AND (s."seriesGroupSlug" IS NULL ${continuous ? Prisma.sql`OR s."isSeeded" OR s."seriesEpisode" = 1` : Prisma.empty})
      ) AS candidates
      ${continuous ? Prisma.empty : Prisma.sql`WHERE recent IS NULL AND NOT done`}
      ORDER BY recent ASC NULLS FIRST, done, ${continuous ? Prisma.sql`community DESC,` : Prisma.empty}
        (term IS NOT NULL) DESC,
        ${continuous && !excludeIds.length ? Prisma.sql`length ASC,` : Prisma.empty} random()
      LIMIT 1
    `;
    if (!candidate) return null;
    const story = await prisma.story.findFirst({
      where: { id: candidate.id, ...visibleStoriesWhere() },
      include: { author: { select: { name: true } } },
    });
    return story ? { story: mapStory(story), targetHanzi: candidate.term ?? undefined, completed: candidate.done } : null;
  } catch (error) {
    if (userId || !isDatabaseUnavailable(error)) throw error;
    const seeds = getFallbackSeedStories().filter((story) =>
      story.hskLevel === hskLevel && (continuous || !story.seriesGroupSlug) && !excludeIds.includes(story.id));
    if (continuous && !seeds.length) {
      const all = getFallbackSeedStories().filter((story) => story.hskLevel === hskLevel);
      const oldest = excludeIds.map((id) => all.find((story) => story.id === id)).find(Boolean);
      if (oldest) seeds.push(oldest);
    }
    return seeds.length ? { story: seeds[Math.floor(Math.random() * seeds.length)]!, targetHanzi: undefined, completed: false } : null;
  }
}

export async function listPublicStories() {
  try {
    const stories = await prisma.story.findMany({
      where: visibleStoriesWhere(),
      orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }],
      include: {
        author: {
          select: {
            name: true,
          },
        },
      },
    });

    return stories.map(mapStory);
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      console.warn("Falling back to bundled seed stories because the database is unavailable.");
      return getFallbackSeedStories();
    }

    throw error;
  }
}

export async function listSeededStories() {
  try {
    const stories = await prisma.story.findMany({
      where: {
        visibility: "public_seeded",
      },
      orderBy: {
        createdAt: "asc",
      },
    });

    return stories.map(mapStory);
  } catch (error) {
    if (isDatabaseUnavailable(error)) {
      return getFallbackSeedStories();
    }

    throw error;
  }
}

export async function listStoriesForUser(userId: string) {
  const stories = await prisma.story.findMany({
    where: visibleStoriesWhere(userId),
    orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }],
    include: {
      author: {
        select: {
          name: true,
        },
      },
    },
  });

  return stories.map(mapStory);
}

export async function listGeneratedStoriesForUser(userId: string) {
  const stories = await prisma.story.findMany({
    where: {
      authorUserId: userId,
      isSeeded: false,
    },
    orderBy: {
      createdAt: "desc",
    },
  });

  return stories.map(mapStory);
}

export const getPublicAuthorProfile = cache(async function getPublicAuthorProfile(userId: string) {
  const profile = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      image: true,
      stories: {
        where: { visibility: "public_user", isSeeded: false },
        orderBy: { createdAt: "desc" },
        select: { ...storySummarySelect, author: false },
      },
    },
  });
  if (!profile) return null;

  const { stories, ...user } = profile;
  return { user, stories: stories.map(story => mapStorySummary({ ...story, author: user })) };
});

export const getAccessibleStoryBySlug = cache(async function getAccessibleStoryBySlug(slug: string, userId?: string | null) {
  try {
    const story = await prisma.story.findFirst({
      where: {
        slug,
        ...visibleStoriesWhere(userId),
      },
      include: {
        author: {
          select: {
            name: true,
          },
        },
      },
    });

    return story ? mapStory(story) : null;
  } catch (error) {
    if (isDatabaseUnavailable(error) && !userId) {
      return getFallbackSeedStories().find((story) => story.slug === slug) ?? null;
    }

    throw error;
  }
});

export async function listPublicSeries(userId?: string | null) {
  const stories = userId
    ? await listStoriesForUser(userId)
    : await listPublicStories();

  return hydrateSeries(stories);
}

function seriesWhere(slug: string, userId?: string | null): Prisma.StoryWhereInput {
  const seedSlugs = getSeedSeriesStorySlugs(slug);
  const group = { seriesGroupSlug: slug };
  return {
    AND: [
      visibleStoriesWhere(userId),
      seedSlugs.length ? { OR: [group, { slug: { in: seedSlugs } }] } : group,
    ],
  };
}

// The series page needs attribution and visibility. Generation still needs episode text.
export const getSeriesOverviewBySlug = cache(async function getSeriesOverviewBySlug(slug: string, userId?: string) {
  try {
    const stories = await prisma.story.findMany({
      where: seriesWhere(slug, userId),
      orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }],
      select: { ...storySummarySelect, authorUserId: true, visibility: true },
    });
    return getSeriesBySlug(slug, stories.map(story => ({
      ...mapStorySummary(story), authorUserId: story.authorUserId, visibility: story.visibility,
    })));
  } catch (error) {
    if (!userId && isDatabaseUnavailable(error)) return getSeriesBySlug(slug, getFallbackSeedStories());
    throw error;
  }
});

export const getAccessibleSeriesBySlug = cache(async function getAccessibleSeriesBySlug(slug: string, userId?: string | null) {
  try {
    const stories = await prisma.story.findMany({
      where: seriesWhere(slug, userId),
      orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }],
      include: { author: { select: { name: true } } },
    });
    return getSeriesBySlug(slug, stories.map(mapStory));
  } catch (error) {
    if (!userId && isDatabaseUnavailable(error)) {
      return getSeriesBySlug(slug, getFallbackSeedStories());
    }
    throw error;
  }
});

export async function getSeriesForAccessibleStory(storySlug: string, userId?: string | null) {
  const stories = userId
    ? await listStoriesForUser(userId)
    : await listPublicStories();

  return getSeriesForStory(storySlug, stories);
}
