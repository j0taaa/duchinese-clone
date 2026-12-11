import { ArrowUpRight, Check, LibraryBig } from "lucide-react";
import Link from "next/link";

import { HskBadge } from "@/components/hsk-badge";
import { ReaderSheetClose } from "@/components/reader/sheet-close";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { AppSeries } from "@/lib/series";
import type { StorySummary } from "@/lib/stories";
import { cn } from "@/lib/utils";

type StorySidebarProps = {
  recommended: StorySummary[];
  series?: AppSeries<StorySummary> | null;
  activeSlug: string;
  readStoryIds: string[];
};

export function StorySidebar({
  variant,
  ...lessons
}: StorySidebarProps & { variant: "rail" | "sheet" }) {
  if (variant === "rail") {
    return (
      <aside
        aria-label="More lessons"
        className="sticky top-24 hidden max-h-[calc(100dvh-8rem)] min-w-0 self-start overflow-y-auto overscroll-y-contain pr-2 xl:block"
      >
        <LessonLists {...lessons} />
      </aside>
    );
  }

  return (
    <div className="xl:hidden">
      <Sheet>
        <SheetTrigger className="inline-flex min-h-9 items-center gap-2 rounded-full border border-border bg-surface px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-muted">
          <LibraryBig aria-hidden="true" className="size-4" />
          Lessons
        </SheetTrigger>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[80dvh] gap-0 rounded-t-2xl bg-surface"
        >
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-2 sm:px-6">
            <SheetTitle className="text-xl font-semibold tracking-tight">Lessons</SheetTitle>
            <ReaderSheetClose />
          </div>
          <div className="min-h-0 overflow-y-auto overscroll-y-contain px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
            <LessonLists {...lessons} />
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}

function LessonLists({ recommended, series, activeSlug, readStoryIds }: StorySidebarProps) {
  const read = new Set(readStoryIds);

  return (
    <div className="space-y-6">
      {series ? (
        <section>
          <h2 className="px-2 text-sm font-semibold text-foreground">Series episodes</h2>
          <Link
            href={`/series/${series.slug}`}
            prefetch={false}
            className="flex min-h-9 items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm font-medium text-primary hover:bg-accent"
          >
            <span className="wrap-anywhere">{series.titleTranslation}</span>
            <ArrowUpRight aria-hidden="true" className="size-3.5 shrink-0" />
          </Link>
          <ol className="mt-1 space-y-1">
            {series.stories.map((episode, index) => (
              <li key={episode.id}>
                <LessonLink
                  story={episode}
                  isRead={read.has(episode.id)}
                  isCurrent={episode.slug === activeSlug}
                  episode={index + 1}
                />
              </li>
            ))}
          </ol>
        </section>
      ) : null}
      {recommended.length ? (
        <section className={cn(series && "border-t border-border pt-5")}>
          <h2 className="mb-2 px-2 text-sm font-semibold text-foreground">Recommended lessons</h2>
          <ul className="space-y-1">
            {recommended.map((story) => (
              <li key={story.id}>
                <LessonLink story={story} isRead={read.has(story.id)} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function LessonLink({
  story,
  isRead,
  isCurrent = false,
  episode,
}: {
  story: StorySummary;
  isRead: boolean;
  isCurrent?: boolean;
  episode?: number;
}) {
  return (
    <Link
      href={`/stories/${story.slug}`}
      prefetch={false}
      aria-current={isCurrent ? "page" : undefined}
      className={cn(
        "flex min-h-9 items-start gap-2 rounded-xl px-2 py-2 text-sm transition-colors",
        isCurrent ? "bg-accent text-accent-foreground" : "hover:bg-muted",
      )}
    >
      {episode ? (
        <span className="w-4 shrink-0 pt-0.5 text-right text-xs tabular-nums text-muted-foreground">
          <span className="sr-only">Episode </span>{episode}
        </span>
      ) : null}
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block wrap-anywhere font-medium leading-snug">{story.titleTranslation}</span>
        <span lang="zh-Hans" className="block wrap-anywhere font-reading text-xs text-muted-foreground">{story.title}</span>
        {episode ? null : <HskBadge level={story.hskLevel} />}
      </span>
      {isRead ? (
        <span className="shrink-0 pt-0.5 text-success">
          <Check aria-hidden="true" className="size-3.5" />
          <span className="sr-only">Read</span>
        </span>
      ) : null}
    </Link>
  );
}
