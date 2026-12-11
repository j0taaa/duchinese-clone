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
      className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card transition-[box-shadow,transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-foreground/15 hover:shadow-card-hover"
    >
      <StoryCover
        seed={story.id || story.slug || story.title}
        emoji={story.emojiTitle}
        title={story.title}
        className="aspect-[5/2] sm:aspect-[16/9]"
      >
        {isRead ? (
          <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-background/85 px-2 py-0.5 text-[0.7rem] font-medium text-success backdrop-blur">
            <Check className="size-3" strokeWidth={3} />
            Read
          </span>
        ) : null}
      </StoryCover>

      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <div className="flex items-center gap-2">
          <HskBadge level={story.hskLevel} />
          {viewCount !== undefined && viewCount > 0 ? (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Eye className="size-3.5" />
              {viewCount.toLocaleString()}
            </span>
          ) : null}
        </div>
        <h3 className="mt-1 line-clamp-1 font-reading text-lg font-semibold leading-snug">
          {story.title}
        </h3>
        <p className="line-clamp-1 text-sm font-medium text-ink-soft">{story.titleTranslation}</p>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{story.summary}</p>
        {showAuthor && story.authorName ? (
          <p className="mt-auto pt-2 text-xs text-muted-foreground">by {story.authorName}</p>
        ) : null}
      </div>
    </Link>
  );
}
