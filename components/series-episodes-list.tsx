import { Check, ChevronRight, Eye } from "lucide-react";
import Link from "next/link";

import { HskBadge } from "@/components/hsk-badge";
import { EmptyState } from "@/components/page";
import type { AppStory, StorySummary } from "@/lib/stories";
import { cn } from "@/lib/utils";

export function SeriesEpisodesList({
  stories,
  readIds,
  nextStoryId,
  viewCounts,
}: {
  stories: (StorySummary & Pick<AppStory, "visibility">)[];
  readIds: ReadonlySet<string>;
  nextStoryId?: string;
  viewCounts: ReadonlyMap<string, number>;
}) {
  if (stories.length === 0) {
    return <EmptyState title="No episodes yet" />;
  }

  return (
    <ol className="divide-y divide-border rounded-2xl border border-border bg-card shadow-card">
      {stories.map((story, index) => {
        const isRead = readIds.has(story.id);
        const isNext = story.id === nextStoryId;
        const views = viewCounts.get(story.id) ?? 0;

        return (
          <li key={story.id} className="first:rounded-t-2xl last:rounded-b-2xl">
            <Link
              href={`/stories/${story.slug}`}
              prefetch={false}
              aria-current={isNext ? "step" : undefined}
              className={cn(
                "group flex items-start gap-3 rounded-[inherit] p-3 transition-colors hover:bg-muted/70 sm:items-center sm:gap-4 sm:p-4",
                isNext && "bg-accent/45",
              )}
            >
              <span
                className={cn(
                  "inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-muted text-sm font-semibold tabular-nums text-ink-soft sm:size-10",
                  isNext && "bg-accent text-accent-foreground",
                )}
              >
                <span className="sr-only">Episode </span>
                {story.seriesEpisode ?? index + 1}
              </span>

              <div className="min-w-0 flex-1">
                <h3 lang="zh-Hans" className="font-reading text-lg leading-snug font-semibold wrap-break-word group-hover:text-primary sm:text-xl">
                  {story.title}
                </h3>
                <p className="mt-0.5 wrap-break-word text-sm text-ink-soft">{story.titleTranslation}</p>
                {story.summary ? (
                  <p className="mt-1.5 line-clamp-2 text-sm text-muted-foreground">{story.summary}</p>
                ) : null}
                <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-muted-foreground">
                  <HskBadge level={story.hskLevel} />
                  <span>
                    {story.visibility === "private_user" ? "Private" : story.visibility === "public_seeded" ? "Starter" : "Public"}
                  </span>
                  {isRead ? (
                    <span className="inline-flex items-center gap-1 font-medium text-success">
                      <Check aria-hidden="true" className="size-3.5" />
                      Read
                    </span>
                  ) : isNext ? (
                    <span className="font-medium text-accent-foreground">Up next</span>
                  ) : (
                    <span>Unread</span>
                  )}
                  {views > 0 ? (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Eye aria-hidden="true" className="size-3.5" />
                      {views.toLocaleString()}
                      <span className="sr-only"> views</span>
                    </span>
                  ) : null}
                </div>
              </div>

              <ChevronRight aria-hidden="true" className="mt-2.5 size-4 shrink-0 text-muted-foreground group-hover:text-primary sm:mt-0" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
