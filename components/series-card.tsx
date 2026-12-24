import Link from "next/link";
import { Eye, Layers3 } from "lucide-react";

import { HskBadge } from "@/components/hsk-badge";
import { StoryCover } from "@/components/story-cover";
import { type AppSeries } from "@/lib/series";
import type { StorySummary } from "@/lib/stories";

export function SeriesCard({
  series,
  readCount = 0,
  totalViews = 0,
}: {
  series: AppSeries<StorySummary>;
  readCount?: number;
  totalViews?: number;
}) {
  const totalStories = series.stories.length;
  const progress = totalStories ? Math.min(100, (readCount / totalStories) * 100) : 0;

  return (
    <Link
      href={`/series/${series.slug}`}
      prefetch={false}
      className="flex min-w-0 gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/35"
    >
      <StoryCover title={series.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 lang="zh-Hans" className="truncate font-reading text-xl font-semibold leading-snug">{series.title}</h3>
          <HskBadge level={series.hskLevel} />
        </div>
        <p className="line-clamp-1 text-sm font-medium text-ink-soft">{series.titleTranslation}</p>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{series.summary}</p>
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1">
            <Layers3 className="size-3.5" />
            {totalStories} {totalStories === 1 ? "episode" : "episodes"}
          </span>
          {totalViews > 0 ? (
            <span className="inline-flex items-center gap-1">
              <Eye className="size-3.5" />
              {totalViews.toLocaleString()}
            </span>
          ) : null}
        </div>
        <div className="mt-auto flex items-center gap-3 pt-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary transition-[width] duration-500"
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
            {readCount ? `${readCount}/${totalStories} read` : "Not started"}
          </span>
        </div>
      </div>
    </Link>
  );
}
