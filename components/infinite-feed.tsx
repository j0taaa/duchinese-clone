"use client";

import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  BookOpenText,
  ChevronRight,
  Loader2,
} from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type RefObject, type SetStateAction } from "react";

import { AiTierPicker, canAffordTier, GenerationIssueMessage, type GenerationIssue } from "@/components/ai-tier-picker";
import { HskBadge } from "@/components/hsk-badge";
import { EmptyState, PageHeader } from "@/components/page";
import { ReaderBottomToolbar, ReaderContent } from "@/components/reader-content";
import { saveReaderPreference, useReaderPreferences } from "@/components/reader/preferences";
import { Button } from "@/components/ui/button";
import type { ReaderStory } from "@/lib/dictionary";
import type { AiTier } from "@/lib/generated/prisma/enums";
import { hskLevelValues, type HskLevel } from "@/lib/stories";

import type { GenerationOptions } from "@/shared/ai-tiers";

const INFINITE_HSK_STORAGE_KEY = "hanzilane:infinite-hsk-level";
const INFINITE_HSK_PICKER_SESSION_KEY = "hanzilane:infinite-hsk-picker";

const levelDescriptions: Record<HskLevel, string> = {
  "1": "First words and phrases",
  "2": "Short everyday exchanges",
  "3": "Familiar situations",
  "4": "Longer everyday stories",
  "5": "Detailed stories and ideas",
  "6": "Advanced reading",
};

function parseHsk(raw: string | null): HskLevel | null {
  return hskLevelValues.find((level) => level === raw) ?? null;
}

function persistLevel(level: HskLevel | null) {
  try {
    if (level) {
      localStorage.setItem(INFINITE_HSK_STORAGE_KEY, level);
      sessionStorage.removeItem(INFINITE_HSK_PICKER_SESSION_KEY);
    } else {
      sessionStorage.setItem(INFINITE_HSK_PICKER_SESSION_KEY, "1");
    }
  } catch {
    // Reading works without browser storage.
  }
}

function replaceLevel(level: HskLevel | null) {
  const url = new URL(window.location.href);
  if (level) {
    url.searchParams.set("hsk", level);
  } else {
    url.searchParams.delete("hsk");
  }
  window.history.replaceState(null, "", url);
}

type InfiniteMode = "vocab" | "random" | "generated";

type Slide = {
  storyId: string;
  mode: InfiniteMode;
  targetHanzi?: string;
  readerStory: ReaderStory;
};

class LessonLoadError extends Error {
  constructor(message: string, readonly neededCoins?: number) {
    super(message);
  }
}

function lessonIssue(error: unknown): GenerationIssue {
  return {
    message: error instanceof Error ? error.message : "Could not load the next lesson.",
    neededCoins: error instanceof LessonLoadError ? error.neededCoins : undefined,
  };
}

async function fetchNextSlide(hskLevel: HskLevel, tier: AiTier, signal?: AbortSignal): Promise<Slide> {
  const res = await fetch("/api/infinite/next", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ hskLevel, tier }),
    signal,
  });
  const data = (await res.json()) as {
    ok: boolean;
    error?: string;
    neededCoins?: number;
    mode?: InfiniteMode;
    targetHanzi?: string;
    storyId?: string;
    readerStory?: ReaderStory;
  };

  if (!res.ok || !data.ok || !data.readerStory || !data.storyId || !data.mode) {
    throw new LessonLoadError(data.error ?? "Could not load the next lesson.", data.neededCoins);
  }

  const story = data.readerStory;
  return {
    storyId: data.storyId,
    mode: data.mode,
    targetHanzi: data.targetHanzi,
    readerStory: {
      ...story,
      createdAt: new Date(story.createdAt),
      updatedAt: new Date(story.updatedAt),
    },
  };
}

async function fetchNextDistinctSlide(
  hskLevel: HskLevel,
  tier: AiTier,
  excludeIds: ReadonlySet<string>,
  signal?: AbortSignal,
): Promise<Slide | null> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const slide = await fetchNextSlide(hskLevel, tier, signal);
    if (slide.mode === "generated" || !excludeIds.has(slide.storyId)) {
      return slide;
    }
  }
  return null;
}

function LessonSlide({
  slide,
  index,
  scrollRef,
  onDominant,
}: {
  slide: Slide;
  index: number;
  scrollRef: RefObject<HTMLDivElement | null>;
  onDominant: (index: number) => void;
}) {
  const cardRef = useRef<HTMLElement>(null);
  const markedRead = useRef(false);
  const { storyId, readerStory, mode, targetHanzi } = slide;

  useEffect(() => {
    const card = cardRef.current;
    const root = scrollRef.current;

    if (!card || !root) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting && entry.intersectionRatio >= 0.55)) {
          return;
        }
        onDominant(index);
        if (markedRead.current) return;
        markedRead.current = true;

        const options = {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ storyId }),
        };
        fetch("/api/stories/read", options).catch(() => {});
        fetch("/api/views/story", options).catch(() => {});
      },
      { root, threshold: 0.55 },
    );

    observer.observe(card);
    return () => observer.disconnect();
  }, [index, onDominant, scrollRef, storyId]);

  return (
    <article
      ref={cardRef}
      className="flex h-full min-w-0 snap-start snap-always flex-col bg-card"
    >
      <div className="flex shrink-0 items-start justify-between gap-3 border-b border-border px-3 py-3 sm:px-5 sm:py-4">
        <div className="min-w-0 space-y-1">
          <h2 lang="zh-Hans" className="line-clamp-1 font-reading text-xl font-semibold leading-snug sm:text-2xl">
            {readerStory.title}
          </h2>
          <p className="line-clamp-1 text-sm text-muted-foreground">{readerStory.titleTranslation}</p>
          {mode === "vocab" && targetHanzi ? (
            <p className="text-xs text-muted-foreground">
              Practicing <span lang="zh-Hans" className="font-reading text-sm font-semibold text-primary">{targetHanzi}</span>
            </p>
          ) : mode === "generated" ? (
            <p className="text-xs text-primary">New lesson for you</p>
          ) : null}
        </div>
        <Link
          href={`/stories/${readerStory.slug}`}
          prefetch={false}
          aria-label={`Open ${readerStory.titleTranslation} in the full reader`}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface px-3 text-sm font-medium text-ink-soft hover:bg-muted hover:text-foreground"
        >
          Open full
          <ArrowUpRight aria-hidden="true" className="size-4" />
        </Link>
      </div>
      <div className="flex min-h-0 min-w-0 flex-1 flex-col px-3 py-3 sm:px-5 sm:py-4">
        <ReaderContent story={readerStory} variant="slide" suppressToolbar />
      </div>
    </article>
  );
}

export function InfiniteFeed({ generationOptions }: { generationOptions: GenerationOptions | null }) {
  const signedIn = Boolean(generationOptions);
  const hskLevel = parseHsk(useSearchParams().get("hsk"));

  useEffect(() => {
    if (hskLevel) {
      persistLevel(hskLevel);
      return;
    }

    try {
      if (sessionStorage.getItem(INFINITE_HSK_PICKER_SESSION_KEY) !== "1") {
        const stored = parseHsk(localStorage.getItem(INFINITE_HSK_STORAGE_KEY));
        if (stored) replaceLevel(stored);
      }
    } catch {
      // Reading works without browser storage.
    }
  }, [hskLevel]);

  if (hskLevel) {
    return (
      <LessonStream
        key={hskLevel}
        hskLevel={hskLevel}
        generationOptions={generationOptions}
        onChangeLevel={() => {
          persistLevel(null);
          replaceLevel(null);
        }}
      />
    );
  }

  return (
    <div className="pb-8">
      <PageHeader
        title="Infinite"
        description={
          signedIn
            ? "Choose an HSK level to read lessons that revisit vocabulary you haven’t practiced recently."
            : "Choose an HSK level for a stream of standalone stories from the public library."
        }
      />
      <ul aria-label="Choose an HSK level" className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {hskLevelValues.map((level) => (
          <li key={level} className="min-w-0">
            <button
              type="button"
              onClick={() => {
                persistLevel(level);
                replaceLevel(level);
              }}
              className="group flex h-full min-h-24 w-full flex-col items-start justify-between gap-3 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-[border-color,box-shadow] hover:border-primary/40 hover:shadow-card-hover sm:p-5"
            >
              <span className="flex w-full items-center justify-between gap-2">
                <HskBadge level={level} className="h-6 px-2.5 text-xs" />
                <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </span>
              <span className="text-sm font-medium leading-snug text-ink-soft">{levelDescriptions[level]}</span>
            </button>
          </li>
        ))}
      </ul>
      {!signedIn ? (
        <div className="mt-5 flex flex-wrap items-center gap-x-3 rounded-xl bg-surface-sunken px-4 py-1 text-sm text-muted-foreground">
          <Link href="/sign-in" className="inline-flex h-9 shrink-0 items-center rounded-full font-medium text-primary hover:underline">
            Sign in
          </Link>
          <span>Get picks based on what you’ve read, plus new lessons when nothing matches.</span>
        </div>
      ) : null}
    </div>
  );
}

function LessonStream({
  hskLevel,
  generationOptions,
  onChangeLevel,
}: {
  hskLevel: HskLevel;
  generationOptions: GenerationOptions | null;
  onChangeLevel: () => void;
}) {
  const router = useRouter();
  const signedIn = Boolean(generationOptions);
  const [tier, setTier] = useState<AiTier>("free");
  const [paidLoading, setPaidLoading] = useState(false);
  const [slides, setSlides] = useState<Slide[]>([]);
  const [position, setPosition] = useState({ current: 0, furthest: 0 });
  const [error, setError] = useState<GenerationIssue | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const needsNextLesson = position.furthest >= slides.length - 1;
  useEffect(() => {
    if (tier !== "free" || error || !needsNextLesson) return;

    const request = new AbortController();
    const excludedIds = new Set(slides.map((slide) => slide.storyId));
    fetchNextDistinctSlide(hskLevel, "free", excludedIds, request.signal)
      .then((next) => {
        if (request.signal.aborted) return;
        if (next) {
          setSlides((previous) => [...previous, next]);
          if (next.mode === "generated") router.refresh();
        } else {
          setError({ message: "No more distinct lessons at this level." });
        }
      })
      .catch((cause: unknown) => {
        if (!request.signal.aborted) {
          setError(lessonIssue(cause));
          if (signedIn) router.refresh();
        }
      });

    return () => request.abort();
  }, [error, hskLevel, needsNextLesson, router, signedIn, slides, tier]);

  const canRequestPaid = generationOptions && tier !== "free" && canAffordTier(generationOptions, tier, "story");

  async function requestPaidLesson() {
    if (!canRequestPaid || paidLoading || !needsNextLesson) return;
    setError(null);
    setPaidLoading(true);
    try {
      const next = await fetchNextDistinctSlide(hskLevel, tier, new Set(slides.map(({ storyId }) => storyId)));
      if (next) {
        setSlides((previous) => [...previous, next]);
      } else {
        setError({ message: "No more distinct lessons at this level." });
      }
    } catch (cause) {
      setError(lessonIssue(cause));
    } finally {
      setPaidLoading(false);
      router.refresh();
    }
  }

  const setDominant = useCallback((index: number) => {
    setPosition(({ furthest }) => ({ current: index, furthest: Math.max(furthest, index) }));
  }, []);

  function goToLesson(index: number) {
    const scrollPort = scrollRef.current;
    if (!scrollPort) return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    scrollPort.scrollTo({ top: index * scrollPort.clientHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }

  const atLastLesson = position.current >= slides.length - 1;
  const currentSlide = slides[position.current];
  const paidAction = tier === "free" ? null : (
    <Button
      variant="outline"
      disabled={paidLoading || !canRequestPaid}
      aria-busy={paidLoading}
      onClick={() => void requestPaidLesson()}
    >
      {paidLoading ? "Finding a lesson…" : "Find next lesson"}
    </Button>
  );

  return (
    <div className="flex min-h-[32rem] flex-col pb-2 sm:pb-4">
      <PageHeader
        title="Infinite"
        className="flex-row items-center justify-between gap-2 pt-4 pb-3 sm:pt-5"
        actions={
          <div className="flex items-center gap-2">
            <HskBadge level={hskLevel} />
            <Button variant="outline" onClick={onChangeLevel}>Change level</Button>
          </div>
        }
      />
      {generationOptions ? (
        <div className="mb-3 rounded-2xl border border-border bg-card p-3 sm:p-4">
          <AiTierPicker
            options={generationOptions}
            tier={tier}
            action="story"
            disabled={paidLoading}
            onChange={(value) => { setTier(value); setError(null); }}
          />
          <p className="text-xs text-muted-foreground">Coins apply only when Infinite needs to generate a new lesson.</p>
        </div>
      ) : null}
      {slides.length === 0 ? (
        error ? (
          <EmptyState
            icon={<BookOpenText aria-hidden="true" />}
            title="Couldn’t start the feed"
            description={<span role="alert"><GenerationIssueMessage issue={error} /></span>}
            action={paidAction ?? <Button onClick={() => setError(null)}>Try again</Button>}
            className="mt-2"
          />
        ) : paidAction ? (
          <div className="mt-2 flex justify-center rounded-2xl border border-border bg-card p-6 shadow-card">
            {paidAction}
          </div>
        ) : (
          <div role="status" className="mt-2 flex items-center justify-center gap-2 rounded-2xl border border-border bg-card py-12 text-sm text-muted-foreground shadow-card">
            <Loader2 aria-hidden="true" className="size-4 animate-spin text-primary" />
            Loading your first lesson…
          </div>
        )
      ) : (
        <div className="flex h-[calc(100svh_-_12.5rem_-_env(safe-area-inset-bottom))] min-h-96 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-card md:h-[calc(100svh_-_9.25rem)]">
          <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border bg-surface-sunken px-3 py-1.5 sm:px-5">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5">
              <span className="text-sm font-medium tabular-nums text-ink-soft">Lesson {position.current + 1}</span>
              {atLastLesson && !error && tier === "free" ? (
                <span role="status" className="text-xs text-muted-foreground">Finding the next lesson…</span>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              <Button
                aria-label="Previous lesson"
                disabled={position.current === 0}
                onClick={() => goToLesson(position.current - 1)}
                size="icon"
                variant="ghost"
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </Button>
              <Button
                aria-label="Next lesson"
                disabled={atLastLesson}
                onClick={() => goToLesson(position.current + 1)}
                size="icon"
                variant="ghost"
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </Button>
            </div>
          </div>

          <div
            ref={scrollRef}
            aria-label="Infinite lessons"
            role="region"
            tabIndex={0}
            className="scrollbar-none min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain focus-visible:-outline-offset-2"
          >
            {slides.map((slide, index) => (
              <LessonSlide
                key={slide.storyId}
                slide={slide}
                index={index}
                scrollRef={scrollRef}
                onDominant={setDominant}
              />
            ))}
          </div>

          {atLastLesson && (error || paidAction) ? (
            <div className="flex shrink-0 flex-wrap items-center justify-between gap-x-2 border-t border-border px-3 py-1.5 sm:px-5">
              {error ? <p role="alert" className="text-xs text-muted-foreground"><GenerationIssueMessage issue={error} /></p> : null}
              {paidAction ?? <Button variant="ghost" onClick={() => setError(null)}>Try again</Button>}
            </div>
          ) : null}

          {currentSlide ? (
            <div className="shrink-0 border-t border-border bg-surface-sunken pb-3 max-sm:[&>div]:px-1 max-sm:[&_button]:px-1.5">
              <LessonReadingSettings story={currentSlide.readerStory} />
            </div>
          ) : null}
        </div>
      )}

      {!signedIn && error && (slides.length === 0 || atLastLesson) ? (
        <p className="mt-2 px-1 text-sm text-muted-foreground">
          <Link href="/sign-in" className="inline-flex h-9 items-center rounded-full font-medium text-primary hover:underline">
            Sign in
          </Link>{" "}
          for more lessons when the library runs dry.
        </p>
      ) : null}
    </div>
  );
}

function LessonReadingSettings({ story }: { story: ReaderStory }) {
  const preferences = useReaderPreferences();

  function setPreference(key: keyof typeof preferences, value: SetStateAction<boolean>) {
    saveReaderPreference(key, typeof value === "function" ? value(preferences[key]) : value);
  }

  return (
    <ReaderBottomToolbar
      story={story}
      placement="static"
      {...preferences}
      setShowCharacters={(value) => setPreference("showCharacters", value)}
      setShowPinyin={(value) => setPreference("showPinyin", value)}
      setShowEnglish={(value) => setPreference("showEnglish", value)}
    />
  );
}
