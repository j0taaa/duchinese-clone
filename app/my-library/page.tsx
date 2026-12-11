import { BookOpenText, Sparkles } from "lucide-react";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { EmptyState, PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { SeriesCard } from "@/components/series-card";
import { StoryCard } from "@/components/story-card";
import { partitionStoriesIntoSeriesAndStandalone } from "@/lib/series";
import { requireServerSession } from "@/lib/session";
import { listGeneratedStoriesForUser, listReadStoryIdsForUser } from "@/lib/story-service";

export default async function MyLibraryPage() {
  const session = await requireServerSession();
  const [userStories, readStoryIds] = await Promise.all([
    listGeneratedStoriesForUser(session.user.id),
    listReadStoryIdsForUser(session.user.id),
  ]);
  const { series, standalone } = partitionStoriesIntoSeriesAndStandalone(userStories);
  const readStories = new Set(readStoryIds);
  const generateLink = (
    <Link
      href="/generate"
      prefetch={false}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
    >
      <Sparkles className="size-4" aria-hidden="true" /> Generate a story
    </Link>
  );

  return (
    <main className="flex-1">
      <AppHeader active="my-library" />

      <PageContainer>
        <PageHeader
          title="My stories"
          description="The stories and series you generate are saved here."
          actions={userStories.length ? generateLink : undefined}
        />

        <div className="flex flex-col gap-12 pb-12">
          {series.length ? (
            <section>
              <SectionHeader title="Series" />
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {series.map((entry) => (
                  <SeriesCard
                    key={entry.slug}
                    series={entry}
                    readCount={entry.stories.filter((story) => readStories.has(story.id)).length}
                  />
                ))}
              </div>
            </section>
          ) : null}

          {standalone.length ? (
            <section>
              {series.length ? <SectionHeader title="Standalone stories" /> : null}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {standalone.map((story) => (
                  <StoryCard key={story.id} story={story} showAuthor={false} isRead={readStories.has(story.id)} />
                ))}
              </div>
            </section>
          ) : null}

          {!userStories.length ? (
            <EmptyState
              icon={<BookOpenText />}
              title="Your first story starts here"
              description="Pick a level and topic to create a Chinese story or series."
              action={generateLink}
            />
          ) : null}
        </div>
      </PageContainer>
    </main>
  );
}
