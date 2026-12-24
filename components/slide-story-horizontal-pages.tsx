"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useRef, useState, type ReactNode } from "react";

import { ReaderTokenLine, type ReaderTokenHandlers } from "@/components/reader-token-line";
import type { ReaderStory } from "@/lib/dictionary";

export function SlideStoryHorizontalPages({
  story, showPinyin, showEnglish, showCharacters, handlers, finish,
}: {
  story: ReaderStory;
  showPinyin: boolean;
  showEnglish: boolean;
  showCharacters: boolean;
  handlers: ReaderTokenHandlers;
  finish: ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const sections = story.tokenizedSections;
  const last = index === sections.length - 1;

  function move(step: number) {
    const el = viewport.current;
    if (el) el.scrollTo({ left: (index + step) * el.clientWidth });
  }

  return (
    <>
      <div
        ref={viewport}
        data-slide-horizontal-pages="true"
        role="region"
        aria-label="Story pages"
        className="scrollbar-none flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain motion-safe:scroll-smooth"
        onScroll={({ currentTarget }) => {
          const page = Math.round(currentTarget.scrollLeft / currentTarget.clientWidth);
          if (page >= 0 && page < sections.length) setIndex(page);
        }}
      >
        {sections.map((section, page) => (
          <section key={page} aria-label={`Page ${page + 1} of ${sections.length}`}
            className="flex h-full w-full shrink-0 snap-start snap-always flex-col overflow-y-auto px-1">
            <div data-reader-section={page} className="my-auto space-y-5 py-5 [&>.font-reading]:text-balance sm:[&>.font-reading]:text-4xl sm:[&>.font-reading]:leading-loose">
              <ReaderTokenLine tokens={section.tokens} sectionIndex={page} handlers={handlers}
                showCharacters={showCharacters} showPinyin={showPinyin} />
              {showEnglish && (
                <p className="animate-fade-up text-pretty text-base leading-relaxed wrap-anywhere text-ink-soft sm:text-lg">
                  {section.english}
                </p>
              )}
            </div>
          </section>
        ))}
      </div>
      <div className="flex min-h-12 shrink-0 items-center justify-center gap-2">
        {sections.length > 1 && (
          <>
            <button type="button" aria-label="Previous page" disabled={!index} onClick={() => move(-1)}
              className="grid size-11 place-items-center rounded-full hover:bg-muted disabled:opacity-25">
              <ChevronLeft className="size-5" />
            </button>
            <span aria-live="polite" className="text-sm text-muted-foreground tabular-nums">{index + 1} / {sections.length}</span>
            <button type="button" aria-label="Next page" disabled={last} onClick={() => move(1)}
              className="grid size-11 place-items-center rounded-full hover:bg-accent disabled:opacity-25">
              <ChevronRight className="size-5" />
            </button>
          </>
        )}
        {last && finish}
      </div>
    </>
  );
}
