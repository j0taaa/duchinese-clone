"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";

import { HskBadge } from "@/components/hsk-badge";
import { ReaderTokenLine, type ReaderTokenHandlers } from "@/components/reader-token-line";
import type { ReaderStory } from "@/lib/dictionary";

export type StoryChunk = {
  sectionIndex: number;
  tokenStart: number;
  tokenEnd: number;
  includeEnglish: boolean;
};

export type StoryHorizontalPage = {
  chunks: StoryChunk[];
  showMetadataRow: boolean;
};

function ChunkBlock({
  story,
  chunk,
  showPinyin,
  showEnglish,
  showCharacters,
  handlers,
}: {
  story: ReaderStory;
  chunk: StoryChunk;
  showPinyin: boolean;
  showEnglish: boolean;
  showCharacters: boolean;
  handlers: ReaderTokenHandlers;
}) {
  const section = story.tokenizedSections[chunk.sectionIndex]!;
  const slice = section.tokens.slice(chunk.tokenStart, chunk.tokenEnd);
  return (
    <div data-reader-section={chunk.tokenEnd === section.tokens.length ? chunk.sectionIndex : undefined} className="space-y-2">
      <ReaderTokenLine
        tokens={slice}
        sectionIndex={chunk.sectionIndex}
        tokenStart={chunk.tokenStart}
        showPinyin={showPinyin}
        showCharacters={showCharacters}
        handlers={handlers}
      />
      {chunk.includeEnglish && showEnglish ? (
        <p className="wrap-anywhere text-base leading-relaxed text-muted-foreground">
          {section.english}
        </p>
      ) : null}
    </div>
  );
}

function PageBody({
  story,
  chunks,
  showMetadataRow,
  showPinyin,
  showEnglish,
  showCharacters,
  handlers,
}: {
  story: ReaderStory;
  chunks: StoryChunk[];
  showMetadataRow: boolean;
  showPinyin: boolean;
  showEnglish: boolean;
  showCharacters: boolean;
  handlers: ReaderTokenHandlers;
}) {
  return (
    <div className="space-y-5">
      {showMetadataRow ? <HskBadge level={story.hskLevel} /> : null}
      {chunks.map((chunk) => (
        <ChunkBlock
          key={`${chunk.sectionIndex}-${chunk.tokenStart}`}
          story={story}
          chunk={chunk}
          showPinyin={showPinyin}
          showEnglish={showEnglish}
          showCharacters={showCharacters}
          handlers={handlers}
        />
      ))}
    </div>
  );
}

/**
 * Off-DOM measurement. Must run outside React commit/render (e.g. after setTimeout(0)),
 * otherwise flushSync / root.unmount trigger runtime errors.
 */
function measureNodeHeight(width: number, node: ReactNode): number {
  if (typeof document === "undefined") {
    return 0;
  }
  const host = document.createElement("div");
  host.style.cssText = `position:absolute;left:-100000px;top:0;width:${width}px;visibility:hidden;pointer-events:none;`;
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    flushSync(() => {
      root.render(node);
    });
    return host.offsetHeight;
  } finally {
    root.unmount();
    host.remove();
  }
}

const measureHandlers: ReaderTokenHandlers = {
  activeWord: null,
  selectedWord: null,
  onPreviewWord: () => {},
  onSelectWord: () => {},
};

function fullStoryPage(story: ReaderStory): StoryHorizontalPage {
  return {
    chunks: story.tokenizedSections.map(({ tokens }, sectionIndex) => ({
      sectionIndex,
      tokenStart: 0,
      tokenEnd: tokens.length,
      includeEnglish: true,
    })),
    showMetadataRow: true,
  };
}

function measurePageHeight(
  width: number,
  story: ReaderStory,
  chunks: StoryChunk[],
  showMetadataRow: boolean,
  showPinyin: boolean,
  showEnglish: boolean,
  showCharacters: boolean,
): number {
  return measureNodeHeight(
    width,
    <PageBody
      story={story}
      chunks={chunks}
      showMetadataRow={showMetadataRow}
      showPinyin={showPinyin}
      showEnglish={showEnglish}
      showCharacters={showCharacters}
      handlers={measureHandlers}
    />,
  );
}

function measureChunkOnlyHeight(
  width: number,
  story: ReaderStory,
  chunk: StoryChunk,
  showPinyin: boolean,
  showEnglish: boolean,
  showCharacters: boolean,
): number {
  return measureNodeHeight(
    width,
    <ChunkBlock
      story={story}
      chunk={chunk}
      showPinyin={showPinyin}
      showEnglish={showEnglish}
      showCharacters={showCharacters}
      handlers={measureHandlers}
    />,
  );
}

function maxTokenEndThatFits(
  width: number,
  maxHeight: number,
  story: ReaderStory,
  sectionIndex: number,
  tokenStart: number,
  showPinyin: boolean,
  showEnglish: boolean,
  showCharacters: boolean,
): number {
  const { tokens } = story.tokenizedSections[sectionIndex]!;
  const length = tokens.length;
  if (!showPinyin && !showCharacters) return length;

  // Keep punctuation and whitespace with the preceding word across page breaks.
  const ends = [];
  for (let end = tokenStart + 1; end < length; end += 1) {
    if (!/^[\p{P}\s]+$/u.test(tokens[end]!.text)) ends.push(end);
  }
  ends.push(length);

  let low = 0;
  let high = ends.length - 1;
  let best = ends[0]!;
  while (low <= high) {
    const middle = Math.floor((low + high) / 2);
    const tokenEnd = ends[middle]!;
    const chunk: StoryChunk = {
      sectionIndex,
      tokenStart,
      tokenEnd,
      includeEnglish: tokenEnd === length,
    };
    const height = measureChunkOnlyHeight(width, story, chunk, showPinyin, showEnglish, showCharacters);
    if (height <= maxHeight) {
      best = tokenEnd;
      low = middle + 1;
    } else {
      high = middle - 1;
    }
  }
  return best;
}

function buildHorizontalPages(
  story: ReaderStory,
  width: number,
  maxHeight: number,
  showPinyin: boolean,
  showEnglish: boolean,
  showCharacters: boolean,
): StoryHorizontalPage[] {
  if (width <= 8 || maxHeight <= 48 || (!showPinyin && !showCharacters && !showEnglish)) {
    return [fullStoryPage(story)];
  }

  const result: StoryHorizontalPage[] = [];
  let current: StoryChunk[] = [];
  let storyFirstPage = true;

  const heightOf = (chunks: StoryChunk[], withMeta: boolean) =>
    measurePageHeight(width, story, chunks, withMeta, showPinyin, showEnglish, showCharacters);

  const flush = () => {
    if (current.length === 0) {
      return;
    }
    result.push({
      chunks: [...current],
      showMetadataRow: storyFirstPage,
    });
    storyFirstPage = false;
    current = [];
  };

  for (let si = 0; si < story.tokenizedSections.length; si += 1) {
    const section = story.tokenizedSections[si]!;
    let ts = 0;

    while (ts < section.tokens.length) {
      const metaFlag = storyFirstPage;
      const used = heightOf(current, metaFlag);
      const remaining = maxHeight - used;

      if (remaining < 72 && current.length > 0) {
        flush();
        continue;
      }

      const te = maxTokenEndThatFits(
        width,
        Math.max(72, remaining),
        story,
        si,
        ts,
        showPinyin,
        showEnglish,
        showCharacters,
      );

      const chunk: StoryChunk = {
        sectionIndex: si,
        tokenStart: ts,
        tokenEnd: te,
        includeEnglish: te === section.tokens.length,
      };

      const merged = [...current, chunk];
      const nextH = heightOf(merged, metaFlag);

      if (nextH > maxHeight) {
        if (current.length > 0) {
          flush();
          continue;
        }
        current.push(chunk);
        ts = te;
        if (ts < section.tokens.length) {
          flush();
        }
        continue;
      }

      current.push(chunk);
      ts = te;

      if (ts < section.tokens.length) {
        flush();
      }
    }
  }

  flush();

  if (result.length === 0) {
    return [fullStoryPage(story)];
  }

  return result;
}

export function SlideStoryHorizontalPages({
  story,
  showPinyin,
  showEnglish,
  showCharacters,
  handlers,
}: {
  story: ReaderStory;
  showPinyin: boolean;
  showEnglish: boolean;
  showCharacters: boolean;
  handlers: ReaderTokenHandlers;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState(() => [fullStoryPage(story)]);
  const [activePage, setActivePage] = useState(0);
  const pageIndex = Math.min(activePage, pages.length - 1);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    let timeoutId = 0;
    let cancelled = false;
    const scheduleRecompute = () => {
      if (cancelled) return;

      window.clearTimeout(timeoutId);
      timeoutId = window.setTimeout(() => {
        setPages(buildHorizontalPages(
          story,
          viewport.clientWidth,
          viewport.clientHeight,
          showPinyin,
          showEnglish,
          showCharacters,
        ));
      }, 0);
    };

    scheduleRecompute();
    const observer = new ResizeObserver(scheduleRecompute);
    observer.observe(viewport);
    void document.fonts.ready.then(scheduleRecompute);

    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [showCharacters, showEnglish, showPinyin, story]);

  function goToPage(index: number) {
    const viewport = viewportRef.current;
    if (viewport) {
      viewport.scrollTo({ left: index * viewport.clientWidth });
    }
  }

  return (
    <div className="mx-auto flex min-h-0 w-full min-w-0 max-w-[44rem] flex-1 flex-col">
      <div
        ref={viewportRef}
        data-slide-horizontal-pages="true"
        role="region"
        aria-label="Story pages"
        className="scrollbar-none flex min-h-0 flex-1 snap-x snap-mandatory overflow-x-auto overflow-y-hidden overscroll-x-contain"
        onScroll={(event) => {
          const viewport = event.currentTarget;
          setActivePage(Math.round(viewport.scrollLeft / viewport.clientWidth));
        }}
      >
        {pages.map((page, index) => (
          <section
            key={index}
            aria-label={`Page ${index + 1} of ${pages.length}`}
            className="h-full w-full min-w-full shrink-0 snap-start snap-always overflow-y-auto"
          >
            <PageBody
              story={story}
              chunks={page.chunks}
              showMetadataRow={page.showMetadataRow}
              showPinyin={showPinyin}
              showEnglish={showEnglish}
              showCharacters={showCharacters}
              handlers={handlers}
            />
          </section>
        ))}
      </div>
      <div className="flex min-h-9 shrink-0 items-center justify-center gap-2">
        {pages.length > 1 ? (
          <>
            <button
              type="button"
              aria-label="Previous page"
              disabled={pageIndex === 0}
              onClick={() => goToPage(pageIndex - 1)}
              className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="size-4" />
            </button>
            <span aria-live="polite" className="text-xs font-medium tabular-nums text-muted-foreground">
              {pageIndex + 1} / {pages.length}
            </span>
            <button
              type="button"
              aria-label="Next page"
              disabled={pageIndex === pages.length - 1}
              onClick={() => goToPage(pageIndex + 1)}
              className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"
            >
              <ChevronRight aria-hidden="true" className="size-4" />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
