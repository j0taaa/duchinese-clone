import type { BootstrapResponse } from "./api";
import type { AppSeries } from "../types/content";

// Rebuild associations without storing duplicate copies of public user stories.
export function buildCatalog(data: BootstrapResponse) {
  const { stories, series, session } = data;
  const byId = new Map(stories.map((story) => [story.id, story]));
  const allSeries: AppSeries[] = series.map(({ storyIds, ...entry }) => ({
    ...entry,
    stories: storyIds.flatMap((id) => byId.get(id) ?? []),
  }));
  return {
    allStories: stories,
    allSeries,
    publicStories: stories.filter((story) => story.isPublic),
    publicSeries: allSeries.filter((entry) => entry.isPublic),
    generatedStories: stories.filter(
      (story) => session && story.authorUserId === session.user.id && !story.isSeeded,
    ),
    generatedSeries: allSeries.filter((entry) => session && entry.ownerUserId === session.user.id),
  };
}
