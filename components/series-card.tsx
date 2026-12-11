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
      className="group flex min-w-0 gap-4 rounded-2xl border border-border bg-card p-3 shadow-card transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-card-hover"
    >
      {/* Stacked cover hints at a collection */}
      <div className="relative w-24 shrink-0 sm:w-28">
        <div className="absolute inset-x-2 -top-1.5 bottom-2 rounded-xl bg-muted ring-1 ring-border" />
        <div className="absolute inset-x-1 -top-0.5 bottom-1 rounded-xl bg-surface-sunken ring-1 ring-border" />
        <StoryCover
          seed={series.slug || series.title}
          emoji={null}
          title={series.title}
          className="relative h-full min-h-28 rounded-xl ring-1 ring-black/5"
        >
          <span className="absolute inset-0 flex items-center justify-center text-[1.6rem]">
            {series.emojiTitle}
          </span>
        </StoryCover>
      </div>

      <div className="flex min-w-0 flex-1 flex-col py-1">
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <HskBadge level={series.hskLevel} />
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
        <h3 className="mt-2 line-clamp-1 font-reading text-lg font-semibold leading-snug">
          {series.title}
        </h3>
        <p className="line-clamp-1 text-sm font-medium text-ink-soft">{series.titleTranslation}</p>
        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {series.summary}
        </p>

        <div className="mt-auto flex items-center gap-3 pt-3">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-success transition-[width] duration-500"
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
