import { ArrowRight, ChevronLeft, Layers3 } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { AuthorAttribution } from "@/components/author-attribution";
import { HskBadge } from "@/components/hsk-badge";
import { PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { SeriesAppendNextEpisode } from "@/components/series-append-next-episode";
import { SeriesEpisodesList } from "@/components/series-episodes-list";
import { StoryCover } from "@/components/story-cover";
import { getGenerationOptions } from "@/lib/ai-quota";
import { getServerSession } from "@/lib/session";
import { getSharedSeriesAuthor } from "@/lib/series";
import { getAccessibleSeriesBySlug, listReadStoryIdsForUser } from "@/lib/story-service";
import { getViewCounts } from "@/lib/view-buffer";

type SeriesPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export async function generateMetadata({ params }: SeriesPageProps) {
  const [{ slug }, session] = await Promise.all([params, getServerSession()]);
  const series = await getAccessibleSeriesBySlug(slug, session?.user.id);

  if (!series) {
    return {
      title: "Series not found",
    };
  }

  return {
    title: `${series.titleTranslation} | HanziLane`,
    description: series.summary,
  };
}

export default async function SeriesPage({ params }: SeriesPageProps) {
  const [{ slug }, session] = await Promise.all([params, getServerSession()]);
  const [series, readStoryIds] = await Promise.all([
    getAccessibleSeriesBySlug(slug, session?.user.id),
    session ? listReadStoryIdsForUser(session.user.id) : Promise.resolve([]),
  ]);

  if (!series) {
    notFound();
  }

  const readIds = new Set(readStoryIds);
  const episodeCount = series.stories.length;
  const seriesReadCount = series.stories.filter((story) => readIds.has(story.id)).length;
  const firstUnread = series.stories.find((story) => !readIds.has(story.id));
  const readingTarget = firstUnread ?? series.stories[0];
  const readingLabel = !firstUnread ? "Read again" : seriesReadCount > 0 ? "Continue reading" : "Start reading";

  const storyIds = series.stories.map((story) => story.id);
  const viewCounts = storyIds.length ? await getViewCounts(storyIds) : new Map<string, number>();
  const seriesAuthor = getSharedSeriesAuthor(series.stories);

  const ownerId = series.stories[0]?.authorUserId;
  const isSeriesOwner =
    Boolean(session?.user.id) &&
    Boolean(ownerId) &&
    ownerId === session?.user.id &&
    series.stories.every((story) => story.authorUserId === ownerId && !story.isSeeded);
  const generationOptions = isSeriesOwner && ownerId ? await getGenerationOptions(ownerId) : null;

  return (
    <main className="flex-1">
      <AppHeader active="library" />
      <PageContainer className="pt-5 sm:pt-8">
        <Link
          href="/"
          prefetch={false}
          className="-ml-2 mb-3 inline-flex h-9 items-center gap-1 rounded-full px-2 text-sm font-medium text-ink-soft hover:bg-muted hover:text-foreground"
        >
          <ChevronLeft aria-hidden="true" className="size-4" />
          Library
        </Link>

        <div className="flex flex-col gap-12 pb-8">
          <section className="grid gap-5 rounded-2xl border border-border bg-card p-4 shadow-card sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-start sm:gap-7 sm:p-6 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-8">
            <StoryCover
              seed={series.slug}
              title={series.title}
              emoji={null}
              className="aspect-[3/1] rounded-xl sm:aspect-[4/5]"
            >
              <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center text-4xl lg:text-5xl">
                {series.emojiTitle}
              </span>
            </StoryCover>
            <div className="min-w-0">
              <PageHeader
                className="pt-0 pb-3 sm:pt-0"
                eyebrow={
                  <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                    <HskBadge level={series.hskLevel} />
                    <span className="inline-flex items-center gap-1.5">
                      <Layers3 aria-hidden="true" className="size-4" />
                      {episodeCount} {episodeCount === 1 ? "episode" : "episodes"}
                    </span>
                  </span>
                }
                title={<span lang="zh-Hans" className="font-reading wrap-break-word">{series.title}</span>}
                description={<span className="font-medium text-ink-soft">{series.titleTranslation}</span>}
              />
              {series.summary ? (
                <p className="max-w-prose text-sm leading-relaxed text-muted-foreground sm:text-base">{series.summary}</p>
              ) : null}
              {seriesAuthor ? (
                <div className="mt-1">
                  <AuthorAttribution {...seriesAuthor} />
                </div>
              ) : null}

              <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-4">
                {readingTarget ? (
                  <Link
                    href={`/stories/${readingTarget.slug}`}
                    prefetch={false}
                    className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground hover:opacity-90"
                  >
                    {readingLabel}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </Link>
                ) : null}
                {episodeCount > 0 ? (
                  <div className="min-w-32 max-w-56 flex-1 space-y-1.5">
                    <p className="text-xs tabular-nums text-muted-foreground">
                      {seriesReadCount} of {episodeCount} read
                    </p>
                    <div
                      role="progressbar"
                      aria-label="Episodes read"
                      aria-valuemin={0}
                      aria-valuemax={episodeCount}
                      aria-valuenow={seriesReadCount}
                      className="h-2 overflow-hidden rounded-full bg-muted"
                    >
                      <div
                        className="h-full rounded-full bg-success"
                        style={{ width: `${(seriesReadCount / episodeCount) * 100}%` }}
                      />
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          </section>

          <section>
            <SectionHeader title="Episodes" />
            <SeriesEpisodesList
              stories={series.stories}
              readIds={readIds}
              nextStoryId={firstUnread?.id}
              viewCounts={viewCounts}
            />
            {generationOptions ? <SeriesAppendNextEpisode seriesSlug={slug} generationOptions={generationOptions} /> : null}
          </section>
        </div>
      </PageContainer>
    </main>
  );
}
