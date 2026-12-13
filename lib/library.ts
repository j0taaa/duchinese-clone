import { isDatabaseUnavailable } from "@/lib/db-availability";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { lockSeries } from "@/lib/series-lock";
import { getSeriesForStory, hydrateSeries } from "@/lib/series";
import { getFallbackSeedStories, mapStorySummary, storySummarySelect } from "@/lib/story-catalog";
import { visibleStoriesWhere } from "@/lib/story-visibility";
import { hskLevelValues, type AppStory } from "@/lib/stories";
import { filterSeriesByQueryAndHsk, filterStoriesByQueryAndHsk } from "@/shared/content-utils";

type Params = Record<string, string | string[] | undefined>;

export function libraryFilters(params: Params) {
  const q = typeof params.q === "string" ? params.q.trim().replaceAll("\0", "").slice(0, 120) : "";
  const level = hskLevelValues.find((value) => value === params.hsk);
  const after = typeof params.after === "string" ? params.after : "";
  return { q, level, after };
}

type Filters = ReturnType<typeof libraryFilters>;
type Item = { id: string; groupSlug: string | null; newest: Date };

function cursorCondition(after: string) {
  const match = /^(\d{1,15})_([a-zA-Z0-9_-]{1,128})$/.exec(after);
  return match
    ? Prisma.sql`AND (newest, id) < (${new Date(Number(match[1]))}::timestamp, ${match[2]})`
    : Prisma.empty;
}

export async function libraryPage({ q, level, after }: Filters, owner?: string, size = 24) {
  const access = owner ? Prisma.sql`s."authorUserId" = ${owner} AND NOT s."isSeeded"`
    : Prisma.sql`s.visibility IN ('public_seeded', 'public_user')`;
  const search = q ? Prisma.sql`AND matches` : Prisma.empty;
  const queryMatch = q ? Prisma.sql`bool_or(strpos(lower(concat_ws(' ', s.title, s."titleTranslation",
    s.summary, s.excerpt, s."seriesTitle", s."seriesTitleTranslation", s."seriesSummary", u.name)),
    lower(${q})) > 0)` : Prisma.sql`true`;
  // Page by whole collections. A match in episode three must still show the complete series.
  try {
    const items = await prisma.$queryRaw<Item[]>`
      WITH items AS (
        SELECT min(s.id) AS id, s."seriesGroupSlug" AS "groupSlug", max(s."createdAt") AS newest,
          max(s."hskLevel") AS level, ${queryMatch} AS matches
        FROM "story" s
        LEFT JOIN "user" u ON u.id = s."authorUserId"
        WHERE ${access}
        GROUP BY s."seriesGroupSlug", CASE WHEN s."seriesGroupSlug" IS NULL THEN s.id END
      )
      SELECT id, "groupSlug", newest FROM items
      WHERE true ${search} ${level ? Prisma.sql`AND level = ${level}` : Prisma.empty}
        ${cursorCondition(after)}
      ORDER BY newest DESC, id DESC LIMIT ${size + 1}
    `;
    const page = items.slice(0, size);
    const rows = page.length ? await prisma.story.findMany({
      where: {
        AND: [
          owner ? { authorUserId: owner, isSeeded: false } : visibleStoriesWhere(),
          { OR: [
            { id: { in: page.filter((item) => !item.groupSlug).map((item) => item.id) } },
            { seriesGroupSlug: { in: page.flatMap((item) => item.groupSlug ? [item.groupSlug] : []) } },
          ] },
        ],
      },
      select: { ...storySummarySelect, visibility: true },
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }) : [];
    const last = page.at(-1);
    return {
      stories: rows.map((row) => ({ ...mapStorySummary(row), visibility: row.visibility })),
      next: last && items.length > size ? `${last.newest.getTime()}_${last.id}` : undefined,
    };
  } catch (error) {
    if (owner || !isDatabaseUnavailable(error)) throw error;
    const seeds = getFallbackSeedStories();
    const standalone = filterStoriesByQueryAndHsk(seeds.filter((s) => !s.seriesGroupSlug), q, level ?? "all");
    const series = filterSeriesByQueryAndHsk(hydrateSeries(seeds), q, level ?? "all");
    return {
      stories: [...standalone, ...series.flatMap((s) => s.stories)].map((s) => ({
        ...mapStorySummary(s), visibility: s.visibility,
      })),
      next: undefined,
    };
  }
}

export async function completedIds(userId: string | undefined, ids: string[]) {
  if (!userId || !ids.length) return [];
  const reads = await prisma.storyRead.findMany({
    where: { userId, storyId: { in: ids }, completedAt: { not: null } },
    select: { storyId: true },
  });
  return reads.map(({ storyId }) => storyId);
}

export async function readerRecommendations(story: AppStory, userId?: string) {
  if (!userId && story.id.startsWith("seed-")) {
    const seeds = getFallbackSeedStories().map(mapStorySummary);
    return { stories: seeds.filter((s) => !s.seriesGroupSlug), series: getSeriesForStory(story.slug, seeds) };
  }
  const [group, others] = await Promise.all([
    story.seriesGroupSlug ? prisma.story.findMany({
      where: { ...visibleStoriesWhere(userId), seriesGroupSlug: story.seriesGroupSlug },
      select: storySummarySelect, orderBy: { seriesEpisode: "asc" },
    }) : [],
    prisma.story.findMany({
      where: { ...visibleStoriesWhere(userId), seriesGroupSlug: null, id: { not: story.id } },
      select: storySummarySelect, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 8,
    }),
  ]);
  return { stories: others.map(mapStorySummary), series: getSeriesForStory(story.slug, group.map(mapStorySummary)) };
}

export async function recentGeneratedStories(userId: string) {
  const rows = await prisma.story.findMany({
    where: { authorUserId: userId, isSeeded: false },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 6,
    select: { id: true, title: true, titleTranslation: true, slug: true, hskLevel: true, visibility: true },
  });
  return rows.map((row) => ({ ...row, hskLevel: hskLevelValues.find((level) => level === row.hskLevel) ?? "1" as const }));
}

/** A series has one visibility. Scope both the lookup and the mutation to its author. */
export async function unpublishStory(userId: string, id: string) {
  const story = await prisma.story.findFirst({
    where: { id, authorUserId: userId, isSeeded: false },
    select: { seriesGroupSlug: true },
  });
  if (!story) return 0;
  return prisma.$transaction(async (tx) => {
    if (story.seriesGroupSlug) await lockSeries(tx, story.seriesGroupSlug);
    const changed = await tx.story.updateMany({
      where: {
        authorUserId: userId, isSeeded: false, visibility: "public_user",
        ...(story.seriesGroupSlug ? { seriesGroupSlug: story.seriesGroupSlug } : { id }),
      },
      data: { visibility: "private_user" },
    });
    return changed.count;
  });
}
