import { AppHeader } from "@/components/app-header";
import { ContinueReading } from "@/components/continue-reading";
import { LibraryScreen } from "@/components/library-screen";
import { completedIds, libraryFilters, libraryPage } from "@/lib/library";
import { hydrateSeries } from "@/lib/series";
import { getServerSession } from "@/lib/session";
import { getViewCounts } from "@/lib/view-buffer";

export default async function Library({ searchParams }: PageProps<"/library">) {
  const [session, params] = await Promise.all([getServerSession(), searchParams]);
  const filters = libraryFilters(params);
  const userId = session?.user.id;
  const [{ stories, next }, own] = await Promise.all([
    libraryPage(filters),
    userId && !filters.after ? libraryPage(filters, userId, 6) : null,
  ]);
  const latestUserStories = own?.stories ?? [];
  const ids = [...new Set([...stories, ...latestUserStories].map((story) => story.id))];
  const [storyViewCounts, readStoryIds] = await Promise.all([getViewCounts(ids), completedIds(userId, ids)]);

  return (
    <main className="flex-1">
      <AppHeader active="library" />
      <LibraryScreen
        key={JSON.stringify(filters)}
        publicStories={stories.filter((story) => !story.seriesGroupSlug)}
        publicSeries={hydrateSeries(stories)}
        latestUserStories={latestUserStories}
        readStoryIds={readStoryIds}
        signedIn={Boolean(session)}
        storyViewCounts={storyViewCounts}
        filters={filters}
        next={next}
        resume={!filters.after && !filters.q && !filters.level ? <ContinueReading userId={userId} /> : null}
      />
    </main>
  );
}
