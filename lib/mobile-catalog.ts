import { isDatabaseUnavailable } from "@/lib/db-availability";
import { serializeMobileCatalog } from "@/lib/mobile-serialization";
import { prisma } from "@/lib/prisma";
import { getFallbackSeedStories } from "@/lib/story-catalog";
import { getStoryEmojiTitle } from "@/lib/story-labels";
import { visibleStoriesWhere } from "@/lib/story-visibility";
import { getViewCounts } from "@/lib/view-buffer";
import { hskLevelValues } from "@/lib/stories";

export async function getMobileCatalog(userId?: string) {
  try {
    const rows = await prisma.story.findMany({
      where: visibleStoriesWhere(userId),
      orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }, { id: "desc" }],
      select: {
        id: true, slug: true, title: true, titleTranslation: true, summary: true, excerpt: true,
        hskLevel: true, type: true, isSeeded: true, visibility: true,
        authorUserId: true, author: { select: { name: true } },
        seriesGroupSlug: true, seriesEpisode: true, seriesTitle: true,
        seriesTitleTranslation: true, seriesSummary: true, createdAt: true, updatedAt: true,
      },
    });
    const stories = rows.map((story) => ({
      ...story,
      hskLevel: hskLevelValues.find((level) => level === story.hskLevel) ?? hskLevelValues[0],
      authorName: story.author?.name ?? null,
      emojiTitle: getStoryEmojiTitle(story),
    }));
    const counts = await getViewCounts(stories.map((story) => story.id));
    return { ...serializeMobileCatalog(stories), storyViewCounts: Object.fromEntries(counts) };
  } catch (error) {
    if (userId || !isDatabaseUnavailable(error)) throw error;
    return { ...serializeMobileCatalog(getFallbackSeedStories()), storyViewCounts: {} };
  }
}
