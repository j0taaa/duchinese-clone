import { BookOpenText, Sparkles } from "lucide-react";
import { revalidatePath } from "next/cache";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { EmptyState, PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { SeriesCard } from "@/components/series-card";
import { StoryCard } from "@/components/story-card";
import { partitionStoriesIntoSeriesAndStandalone } from "@/lib/series";
import { requireServerSession } from "@/lib/session";
import { completedIds, libraryFilters, libraryPage, unpublishStory } from "@/lib/library";

async function unpublish(id: string) {
  "use server";
  const { user } = await requireServerSession();
  await unpublishStory(user.id, id);
  revalidatePath("/", "layout");
}

function Visibility({ id, published, series }: { id: string; published: boolean; series?: boolean }) {
  return published ? (
    <form action={unpublish.bind(null, id)} className="flex items-center justify-between px-2 text-xs">
      <span className="text-muted-foreground">Public</span>
      <button className="min-h-9 font-medium text-primary hover:underline">
        {series ? "Make series private" : "Make private"}
      </button>
    </form>
  ) : <p className="px-2 pt-2 text-xs text-muted-foreground">Private</p>;
}

export default async function MyLibraryPage({ searchParams }: PageProps<"/my-library">) {
  const { user } = await requireServerSession();
  const { after } = libraryFilters(await searchParams);
  const { stories: userStories, next } = await libraryPage({ q: "", after, level: undefined }, user.id);
  const readStoryIds = await completedIds(user.id, userStories.map(({ id }) => id));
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
                  <div key={entry.slug} className="min-w-0">
                  <SeriesCard
                    series={entry}
                    readCount={entry.stories.filter((story) => readStories.has(story.id)).length}
                  />
                  <Visibility id={entry.stories[0]!.id} series published={entry.stories.some((s) => s.visibility === "public_user")} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {standalone.length ? (
            <section>
              {series.length ? <SectionHeader title="Standalone stories" /> : null}
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {standalone.map((story) => (
                  <div key={story.id} className="min-w-0">
                    <StoryCard story={story} showAuthor={false} isRead={readStories.has(story.id)} />
                    <Visibility id={story.id} published={story.visibility === "public_user"} />
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {next || after ? (
            <nav className="flex justify-between text-sm font-medium text-primary" aria-label="My stories pages">
              {after ? <Link href="/my-library">First page</Link> : null}
              {next ? <Link className="ml-auto" href={"/my-library?after=" + next}>More stories →</Link> : null}
            </nav>
          ) : null}
          {!userStories.length && !after ? (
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
