import { AppHeader } from "@/components/app-header";
import { LibraryScreen } from "@/components/library-screen";
import { hydrateSeries } from "@/lib/series";
import { getServerSession } from "@/lib/session";
import {
  listGeneratedStorySummariesForUser,
  listVisibleStorySummaries,
  listReadStoryIdsForUser,
} from "@/lib/story-service";
import { getViewCounts } from "@/lib/view-buffer";

export default async function Home() {
  const session = await getServerSession();
  const [publicStories, latestUserStories, readStoryIds] = await Promise.all([
    listVisibleStorySummaries(),
    session ? listGeneratedStorySummariesForUser(session.user.id) : Promise.resolve([]),
    session ? listReadStoryIdsForUser(session.user.id) : Promise.resolve([]),
  ]);

  const publicSeries = hydrateSeries(publicStories);
  const seriesStorySlugs = new Set(publicSeries.flatMap((series) => series.storySlugs));
  const standaloneStories = publicStories.filter(
    (story) => !seriesStorySlugs.has(story.slug)
  );

  const allStoryIds = [
    ...new Set([
      ...publicStories.map((s) => s.id),
      ...latestUserStories.map((s) => s.id),
    ]),
  ];
  const storyViewCounts = allStoryIds.length > 0 ? await getViewCounts(allStoryIds) : new Map();

  return (
    <main className="flex-1">
      <AppHeader active="library" />
      <LibraryScreen
        publicStories={standaloneStories}
        publicSeries={publicSeries}
        latestUserStories={latestUserStories}
        readStoryIds={readStoryIds}
        signedIn={Boolean(session)}
        storyViewCounts={storyViewCounts}
      />
    </main>
  );
}
