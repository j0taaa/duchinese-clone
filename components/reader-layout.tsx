import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";

import { AuthorAttribution } from "@/components/author-attribution";
import { HskBadge } from "@/components/hsk-badge";
import { StoryCover } from "@/components/story-cover";
import { PageContainer } from "@/components/page";
import { ReaderContent } from "@/components/reader-content";
import { StorySidebar } from "@/components/story-sidebar";
import type { ReaderStory } from "@/lib/dictionary";
import type { AppSeries } from "@/lib/series";
import type { StorySummary } from "@/lib/stories";
import { cn } from "@/lib/utils";

type ReaderLayoutProps = {
  userId?: string;
  stories: StorySummary[];
  story: ReaderStory;
  series?: AppSeries<StorySummary> | null;
  readStoryIds?: string[];
};

export function ReaderLayout({
  userId,
  stories,
  story,
  series,
  readStoryIds = [],
}: ReaderLayoutProps) {
  const seriesIndex = series?.stories.findIndex((episode) => episode.slug === story.slug) ?? -1;
  const previous = seriesIndex > 0 ? series?.stories[seriesIndex - 1] : undefined;
  const next = seriesIndex >= 0 ? series?.stories[seriesIndex + 1] : undefined;
  const episodeSlugs = new Set(series?.stories.map((episode) => episode.slug));
  const recommended = stories.filter((entry) => entry.slug !== story.slug && !episodeSlugs.has(entry.slug));
  const sidebar = { recommended, series, activeSlug: story.slug, readStoryIds };
  const hasLessons = Boolean(series || recommended.length);

  return (
    <main className="flex-1">
      <PageContainer
        width="wide"
        className={cn(
          "grid gap-8 pt-3 pb-[calc(6rem+env(safe-area-inset-bottom))]! md:pb-12! sm:pt-5",
          hasLessons && "xl:grid-cols-[12rem_minmax(0,1fr)]",
        )}
      >
        {hasLessons ? <StorySidebar {...sidebar} variant="rail" /> : null}
        <ReaderContent
          userId={userId}
          completed={readStoryIds.includes(story.id)}
          story={story}
          heading={
            <header key="story-heading" className="border-b border-border pb-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <Link
                  href="/library"
                  prefetch={false}
                  className="inline-flex min-h-9 items-center gap-2 rounded-full pr-3 text-sm font-medium text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft aria-hidden="true" className="size-4" />
                  Library
                </Link>
                {hasLessons ? <StorySidebar {...sidebar} variant="sheet" /> : null}
              </div>
              <div className="flex items-center gap-3">
                <StoryCover title={story.title} />
                <div className="min-w-0 flex-1 space-y-0.5">
                  <h1 lang="zh-Hans" className="wrap-anywhere font-reading text-2xl font-semibold leading-snug sm:text-3xl">
                    {story.title}
                  </h1>
                  <p className="wrap-anywhere text-sm text-muted-foreground sm:text-base">
                    {story.titleTranslation}
                  </p>
                  {story.authorUserId && story.authorName ? (
                    <AuthorAttribution authorUserId={story.authorUserId} authorName={story.authorName} />
                  ) : null}
                </div>
                <HskBadge level={story.hskLevel} />
              </div>
            </header>
          }
          footer={previous || next ? (
            <nav key="series-navigation" aria-label="Series navigation" className="grid grid-cols-2 gap-3 border-t border-border pt-6">
              {previous ? <SeriesStep story={previous} direction="previous" /> : null}
              {next ? <SeriesStep story={next} direction="next" /> : null}
            </nav>
          ) : null}
        />
      </PageContainer>
    </main>
  );
}

function SeriesStep({ story, direction }: { story: StorySummary; direction: "previous" | "next" }) {
  const isNext = direction === "next";

  return (
    <Link
      href={`/stories/${story.slug}`}
      prefetch={false}
      rel={isNext ? "next" : "prev"}
      className={cn(
        "min-w-0 rounded-xl border border-border bg-surface p-3 transition-colors hover:bg-muted sm:p-4",
        isNext ? "col-start-2 text-right" : "col-start-1",
      )}
    >
      <span className={cn("flex items-center gap-2 text-xs font-medium text-muted-foreground", isNext && "justify-end")}>
        {isNext ? (
          <>Next episode <ArrowRight aria-hidden="true" className="size-4" /></>
        ) : (
          <><ArrowLeft aria-hidden="true" className="size-4" /> Previous episode</>
        )}
      </span>
      <span className="mt-1 block wrap-anywhere text-sm font-medium">{story.titleTranslation}</span>
    </Link>
  );
}
