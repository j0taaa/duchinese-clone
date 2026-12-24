"use client";

import { ArrowDown, ArrowUp, ArrowUpRight, ChevronDown, LibraryBig, Loader2, Menu, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";

import { ReaderActivity } from "@/components/reader-activity";
import { ReaderContent } from "@/components/reader-content";
import { saveReaderPreference, useReaderPreferences } from "@/components/reader/preferences";
import { ThemeToggle } from "@/components/theme-toggle";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import type { ReaderStory } from "@/lib/dictionary";
import { hskLevelValues, type HskLevel } from "@/lib/stories";
import { conversations, type Conversation, type Line } from "@/shared/conversations";
import { addStory, emptyFeed } from "@/shared/feed";

const levelKey = "hanzilane:infinite-hsk-level";
const iconButton = "grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-muted disabled:opacity-30";

function remember(name: string, value: string) {
  try {
    document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=31536000; SameSite=Lax`;
  } catch {
    // The feed also works in browsers that block storage.
  }
}

function FeedMenu({ signedIn }: { signedIn: boolean }) {
  return (
    <Sheet>
      <SheetTrigger aria-label="Menu" className={iconButton}><Menu className="size-5" /></SheetTrigger>
      <SheetContent className="gap-5 px-6 py-7">
        <SheetTitle className="text-xl">HanziLane</SheetTitle>
        <nav aria-label="More" className="flex flex-col gap-1 text-base [&_a]:py-3 [&_a:hover]:text-primary">
          <Link href="/library">Library</Link>
          <Link href="/vocabulary">Vocabulary</Link>
          {signedIn ? (
            <>
              <Link href="/my-library">My stories</Link>
              <Link href="/generate">Generate</Link>
              <Link href="/profile">Profile</Link>
            </>
          ) : (
            <>
              <Link href="/sign-in">Sign in</Link>
              <Link href="/sign-up">Create account</Link>
            </>
          )}
        </nav>
        <div className="flex items-center justify-between border-t border-border pt-4">Theme <ThemeToggle /></div>
      </SheetContent>
    </Sheet>
  );
}

type Display = { showPinyin: boolean; showEnglish: boolean };

function ChatLine({ line, display }: { line: Line; display: Display }) {
  return (
    <span className="block space-y-1 text-left">
      <span lang="zh-Hans" className="block font-reading text-xl sm:text-2xl">{line[0]}</span>
      {display.showPinyin && <span lang="zh-Latn-pinyin" className="block text-sm text-ink-soft">{line[1]}</span>}
      {display.showEnglish && <span className="block text-sm text-muted-foreground">{line[2]}</span>}
    </span>
  );
}

function Chat({ chat, display }: { chat: Conversation; display: Display }) {
  const [answer, setAnswer] = useState<number | null>(null);
  const incoming = "w-fit max-w-[92%] rounded-2xl rounded-bl-sm bg-muted px-4 py-3";
  return (
    <div className="flex h-full flex-col overflow-y-auto px-1">
      <h2 className="pt-3 text-lg font-medium">{chat.scene}</h2>
      <div className="my-auto space-y-4 py-4">
        <div className={incoming}><ChatLine line={chat.prompt} display={display} /></div>
        {answer === null ? (
          <div className="space-y-2 pt-2">
            <p className="text-right text-sm text-muted-foreground">Your reply</p>
            {chat.options.map(([reply], index) => (
              <button key={index} type="button" onClick={() => setAnswer(index)}
                className="ml-auto block max-w-[92%] rounded-2xl rounded-br-sm border border-primary/30 px-4 py-3 transition-colors hover:bg-accent">
                <ChatLine line={reply} display={display} />
              </button>
            ))}
          </div>
        ) : (
          <div aria-live="polite" className="space-y-4">
            <div className="ml-auto w-fit max-w-[92%] animate-fade-up rounded-2xl rounded-br-sm bg-accent px-4 py-3">
              <ChatLine line={chat.options[answer][0]} display={display} />
            </div>
            <div className={incoming + " animate-fade-up motion-safe:[animation-delay:180ms]"}>
              <ChatLine line={chat.options[answer][1]} display={display} />
            </div>
            <button onClick={() => setAnswer(null)} className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
              <RotateCcw className="size-4" /> Try another reply
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

type FeedProps = {
  userId?: string;
  initialLevel: HskLevel;
  initialStory: ReaderStory | null;
  completed?: boolean;
  restoreLegacyLevel: boolean;
};

export function InfiniteFeed(props: FeedProps) {
  const [level, setLevel] = useState(props.initialLevel);

  function chooseLevel(next: HskLevel) {
    setLevel(next);
    remember("hanzi-level", next);
    try { localStorage.setItem(levelKey, next); } catch {}
    const url = new URL(window.location.href);
    url.searchParams.set("hsk", next);
    window.history.replaceState(null, "", url);
  }

  useEffect(() => {
    if (props.restoreLegacyLevel) {
      let stored = null;
      try { stored = localStorage.getItem(levelKey); } catch {}
      const previous = hskLevelValues.find((value) => value === stored);
      if (previous) {
        const timer = setTimeout(() => chooseLevel(previous), 0);
        return () => clearTimeout(timer);
      }
    }
    remember("hanzi-level", props.initialLevel);
  }, [props.initialLevel, props.restoreLegacyLevel]);

  return (
    <main className="pb-safe mx-auto flex h-dvh w-full max-w-2xl flex-col overflow-hidden px-4 pt-[env(safe-area-inset-top)] sm:px-7">
      <header className="flex h-16 shrink-0 items-center gap-1">
        <h1 className="mr-auto flex items-center gap-2 text-lg font-semibold tracking-tight">
          <span aria-hidden="true" className="grid size-8 place-items-center rounded-lg bg-primary font-reading text-primary-foreground">汉</span>
          HanziLane
        </h1>
        <label className="relative inline-flex items-center">
          <select aria-label="Reading level" value={level} onChange={(event) => chooseLevel(event.target.value as HskLevel)}
            className="h-11 cursor-pointer appearance-none rounded-full bg-background pr-7 pl-3 text-sm font-medium hover:bg-muted">
            {hskLevelValues.map((hsk) => <option key={hsk} value={hsk}>HSK {hsk}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-2 size-4" />
        </label>
        <Link href="/library" prefetch={false} aria-label="Library" className={iconButton}><LibraryBig className="size-5" /></Link>
        <FeedMenu signedIn={Boolean(props.userId)} />
      </header>
      <Stream key={level} {...props} level={level} />
    </main>
  );
}

function Stream({ initialStory, initialLevel, userId, completed, level }: FeedProps & { level: HskLevel }) {
  const [feed, setFeed] = useState(() => {
    const empty = emptyFeed<ReaderStory>();
    return initialStory && level === initialLevel ? addStory(empty, initialStory, completed) : empty;
  });
  const [active, setActive] = useState(0);
  function markCompleted(id: string) {
    setFeed((previous) => ({
      ...previous,
      items: previous.items.map((item) => "story" in item && item.story.id === id
        ? { ...item, completed: true } : item),
    }));
  }
  const [error, setError] = useState(false);
  const port = useRef<HTMLDivElement>(null);
  const display = useReaderPreferences(true);
  const firstKey = feed.items[0]?.key ?? 0;
  const lastKey = feed.items.at(-1)?.key ?? -1;
  const previousFirst = useRef(firstKey);
  const current = feed.items[active - firstKey];
  const currentId = current && "story" in current ? current.story.id : null;
  const prefetch = lastKey - active < 2;

  useEffect(() => {
    if (currentId) remember("hanzi-last-" + level, currentId);
  }, [currentId, level]);

  // Remove old DOM nodes without losing the current snap target.
  useLayoutEffect(() => {
    if (port.current && previousFirst.current !== firstKey) {
      port.current.scrollTop = (active - firstKey) * port.current.clientHeight;
      previousFirst.current = firstKey;
    }
  }, [active, firstKey]);

  useEffect(() => {
    if (!prefetch || error) return;
    const request = new AbortController();
    const timeout = setTimeout(() => request.abort("timeout"), 15000);
    void fetch("/api/infinite/next", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ hskLevel: level, continuous: true, excludeIds: feed.recent }),
      signal: request.signal,
    }).then(async (response) => {
      if (!response.ok) throw new Error();
      const { readerStory, completed } = await response.json();
      if (!readerStory?.id) throw new Error();
      if (!request.signal.aborted) setFeed((previous) => addStory(previous, readerStory, completed));
    }).catch(() => {
      if (!request.signal.aborted || request.signal.reason === "timeout") setError(true);
    }).finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); request.abort(); };
  }, [prefetch, error, level, feed.recent]);

  function move(step: number) {
    const el = port.current;
    if (!el) return;
    el.scrollTo({
      top: (active - firstKey + step) * el.clientHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <>
      <div ref={port} role="region" tabIndex={0} aria-label="Story feed"
        className="scrollbar-none min-h-0 flex-1 snap-y snap-mandatory overflow-y-auto overscroll-y-contain focus-visible:-outline-offset-2"
        onScroll={({ currentTarget: el }) => {
          const next = firstKey + Math.round(el.scrollTop / el.clientHeight);
          if (next >= firstKey && next <= lastKey) setActive(next);
        }}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            move(event.key === "ArrowDown" ? 1 : -1);
          }
        }}
      >
        {feed.items.map((item) => (
          <article key={item.key} inert={item.key !== active}
            className="feed-slide flex h-full snap-start snap-always flex-col py-2">
            {Math.abs(item.key - active) <= 1 && ("chat" in item ? (
              <Chat chat={conversations[level][item.chat]} display={display} />
            ) : (
              <>
                {active === item.key && <ReaderActivity storyId={item.story.id} signedIn={Boolean(userId)} />}
                <div className="px-1 pt-2">
                  <Link prefetch={false} href={"/stories/" + item.story.slug}
                    className="group flex min-h-11 items-center justify-between gap-3">
                    <h2 lang="zh-Hans" className="line-clamp-1 font-reading text-2xl font-semibold sm:text-3xl">{item.story.title}</h2>
                    <ArrowUpRight aria-label="Open full reader" className="size-5 shrink-0 text-muted-foreground group-hover:text-primary" />
                  </Link>
                  <p className="line-clamp-1 text-sm text-muted-foreground">
                    {item.story.titleTranslation}
                    {item.story.authorName && <> · {item.story.authorName}</>}
                  </p>
                </div>
                <ReaderContent userId={active === item.key ? userId : undefined} completed={item.completed}
                  variant="slide" onFinished={markCompleted} suppressToolbar story={item.story} externalDisplayState={display} />
              </>
            ))}
          </article>
        ))}
      </div>
      {error && active >= lastKey && (
        <button className="min-h-11 text-sm text-primary" onClick={() => setError(false)}>Couldn’t load the next story. Retry</button>
      )}
      <footer className="flex shrink-0 items-center gap-1 border-t border-border py-3">
        {(["showPinyin", "showEnglish"] as const).map((key) => (
          <button key={key} aria-pressed={display[key]} onClick={() => saveReaderPreference(key, !display[key], true)}
            className="h-11 rounded-full px-3 text-sm font-medium text-muted-foreground hover:bg-muted aria-pressed:bg-accent aria-pressed:text-accent-foreground">
            {key === "showPinyin" ? "Pinyin" : "English"}
          </button>
        ))}
        <button className={iconButton + " ml-auto"} disabled={active <= firstKey} aria-label="Previous lesson" onClick={() => move(-1)}>
          <ArrowUp className="size-5" />
        </button>
        <button className="grid size-11 shrink-0 place-items-center rounded-full bg-foreground text-background transition-transform active:scale-90 disabled:opacity-40"
          disabled={active >= lastKey} aria-label="Next lesson" onClick={() => move(1)}>
          {active >= lastKey && !error ? <Loader2 className="size-5 animate-spin" /> : <ArrowDown className="size-5" />}
        </button>
      </footer>
    </>
  );
}
