import { notFound } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { ReaderActivity } from "@/components/reader-activity";
import { ReaderLayout } from "@/components/reader-layout";
import { buildReaderStory } from "@/lib/dictionary";
import { getSeriesForStory } from "@/lib/series";
import { getServerSession } from "@/lib/session";
import {
  getAccessibleStoryBySlug,
  listVisibleStorySummaries,
  listReadStoryIdsForUser,
} from "@/lib/story-service";

type StoryPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({ params }: StoryPageProps) {
  const [{ slug }, session] = await Promise.all([params, getServerSession()]);
  const story = await getAccessibleStoryBySlug(slug, session?.user.id);

  if (!story) {
    return {
      title: "Story not found",
    };
  }

  return {
    title: `${story.title} | HanziLane`,
    description: story.summary,
  };
}

export default async function StoryPage({ params }: StoryPageProps) {
  const { slug } = await params;
  const session = await getServerSession();
  const [story, stories] = await Promise.all([
    getAccessibleStoryBySlug(slug, session?.user.id),
    listVisibleStorySummaries(session?.user.id),
  ]);

  if (!story) {
    notFound();
  }
  const series = getSeriesForStory(slug, stories);

  const readStoryIds = session
    ? await listReadStoryIdsForUser(session.user.id)
    : [];

  return (
    <>
      <AppHeader active="library" mobileTabs={false} />
      <ReaderActivity storyId={story.id} signedIn={Boolean(session)} />
      <ReaderLayout
        stories={stories}
        story={buildReaderStory(story)}
        series={series}
        readStoryIds={readStoryIds}
      />
    </>
  );
}
