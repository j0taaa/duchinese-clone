import Link from "next/link";
import { Check, Eye } from "lucide-react";

import { HskBadge } from "@/components/hsk-badge";
import { StoryCover } from "@/components/story-cover";
import { type StorySummary } from "@/lib/stories";

export function StoryCard({
  story,
  showAuthor = true,
  isRead = false,
  viewCount,
}: {
  story: StorySummary;
  showAuthor?: boolean;
  isRead?: boolean;
  viewCount?: number;
}) {
  return (
    <Link
      href={`/stories/${story.slug}`}
      prefetch={false}
      className="flex min-w-0 gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/35"
    >
      <StoryCover title={story.title} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <h3 lang="zh-Hans" className="truncate font-reading text-xl font-semibold leading-snug">{story.title}</h3>
          <HskBadge level={story.hskLevel} />
        </div>
        <p className="line-clamp-1 text-sm font-medium text-ink-soft">{story.titleTranslation}</p>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{story.summary}</p>
        <div className="mt-auto flex items-center gap-3 text-xs text-muted-foreground empty:hidden">
          {showAuthor && story.authorName && <span className="truncate">by {story.authorName}</span>}
          {isRead && <span className="inline-flex items-center gap-1 text-success"><Check className="size-3" />Read</span>}
          {viewCount !== undefined && viewCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Eye className="size-3.5" />
              {viewCount.toLocaleString()}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}
