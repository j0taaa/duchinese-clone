"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Languages, Loader2, NotebookPen } from "lucide-react";
import { ToolbarToggle } from "@/components/reader/toolbar-toggle";
import { FeedScene } from "@/components/feed/scene";
import { saveReaderPreference, useReaderPreferences } from "@/components/reader/preferences";
import { bookmark, remember, restore, savedCue, sceneKey, type Cue, type History, type Lesson } from "@/lib/feed/model";
import { hskLevelValues, type HskLevel } from "@/lib/stories";
import "./feed/feed.css";

type Props = {
  userId?: string;
  initialLevel: HskLevel;
  initial: Lesson[];
  history: History;
  snapshot?: string;
  restoreLegacyLevel: boolean;
};
type Item = { key: number; lesson: Lesson; cue: Cue };
const levelKey = "hanzilane:infinite-hsk-level";

function cookie(name: string, value: string) {
  try {
    document.cookie = name + "=" + encodeURIComponent(value) + "; Path=/; Max-Age=31536000; SameSite=Lax";
  } catch { /* Reading works without persistent storage. */ }
}

function saveHistory(key: string, history: History) {
  // Only a compact, level-specific set of public story IDs goes to SSR. The
  // larger replay window and recently looked-up terms remain on this device.
  try { localStorage.setItem(key, JSON.stringify(history)); } catch {}
  const brief = { recent: history.recent.slice(-8), cue: history.cue, paused: history.paused?.slice(),
    liked: history.liked.slice(-2), skipped: history.skipped.slice(-2) };
  while (brief.paused?.length && encodeURIComponent(JSON.stringify(brief)).length > 1100) brief.paused.pop();
  while (brief.recent.length && encodeURIComponent(JSON.stringify(brief)).length > 1000) brief.recent.shift();
  cookie(key, JSON.stringify(brief));
}

function mergeHistory(key: string, server: History): History {
  try {
    const old = JSON.parse(localStorage.getItem(key) || "null") as History | null;
    if (old && Array.isArray(old.recent) && old.recent.at(-1) === server.recent.at(-1)) {
      const valid = (ids: string[], max: number) => ids.filter(id => /^[a-zA-Z0-9_-]{1,128}$/.test(id)).slice(-max);
      return { ...server, recent: valid(old.recent, 32), liked: valid(old.liked, 6), skipped: valid(old.skipped, 6),
        focus: old.focus?.filter(t => /^\p{Script=Han}{1,10}$/u.test(t)).slice(-5) };
    }
  } catch {}
  return server;
}

export function InfiniteFeed({ initialLevel: level, initial, userId, history, snapshot, restoreLegacyLevel }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [items, setItems] = useState<Item[]>(() => initial.map((lesson, key) =>
    ({ key, lesson, cue: restore(lesson, savedCue(history, lesson.id)) })));
  const [active, setActive] = useState(0);
  const [error, setError] = useState(false);
  const [following, setFollowing] = useState(false);
  const [episodeError, setEpisodeError] = useState(false);
  const port = useRef<HTMLDivElement>(null);
  const memory = useRef(history);
  const stale = useRef(false);
  const lastEntered = useRef<{ id: string; time: number; engaged: boolean } | null>(null);
  const prefs = useReaderPreferences(true);
  const key = sceneKey(level, userId);
  const firstKey = items[0]?.key ?? 0;
  const lastKey = items.at(-1)?.key ?? -1;
  const current = items[active - firstKey];
  const currentId = current?.lesson.id;
  const nextKey = useRef(initial.length);
  const previousFirst = useRef(firstKey);

  function chooseLevel(value: string) {
    cookie("hanzi-level", value);
    try { localStorage.setItem(levelKey, value); } catch {}
    startTransition(() => router.replace("/?hsk=" + value, { scroll: false }));
  }

  useEffect(() => {
    // Browser Back can reuse an old server component payload. Refresh before
    // any impression overwrites the newer bookmarks written by the last visit.
    if (!lastEntered.current) {
      try {
        const raw = document.cookie.split("; ").find(pair => pair.startsWith(key + "="));
        if (raw && decodeURIComponent(raw.slice(key.length + 1)) !== snapshot) {
          stale.current = true;
          router.refresh();
          return;
        }
      } catch { /* Allow a session without cookies. */ }
    }
    stale.current = false;
    memory.current = { ...mergeHistory(key, history) };
    if (restoreLegacyLevel) {
      let stored: string | null = null;
      try { stored = localStorage.getItem(levelKey); } catch {}
      const old = hskLevelValues.find(l => l === stored);
      if (old && old !== level) {
        router.replace("/?hsk=" + old, { scroll: false });
        return;
      }
    }
    cookie("hanzi-level", level);
    try { localStorage.setItem(levelKey, level); } catch {}
  }, [key, history, snapshot, level, restoreLegacyLevel, router]);

  useEffect(() => {
    if (stale.current || !currentId) return;
    const prev = lastEntered.current;
    if (prev?.id === currentId) return;
    const h = memory.current;
    if (prev && !prev.engaged && (savedCue(h, prev.id) ||
      (Date.now() - prev.time < 2500 && !h.liked.includes(prev.id)))) {
      h.skipped = remember(h.skipped, prev.id, 6);
    }
    h.recent = remember(h.recent, currentId, 32);
    lastEntered.current = { id: currentId, time: Date.now(), engaged: false };
    saveHistory(key, h);
  }, [key, currentId]);

  function update(cue: Cue) {
    if (stale.current || !current || cue.id !== currentId) return;
    const h = memory.current;
    if (lastEntered.current) lastEntered.current.engaged = true;
    h.liked = remember(h.liked, cue.id, 6);
    h.skipped = h.skipped.filter(id => id !== cue.id);
    bookmark(h, cue, cue.part === 0 && !cue.offset);
    saveHistory(key, h);
    setItems(old => old.map(item => item.key === active ? { ...item, cue } : item));
  }

  function finish() {
    if (stale.current || !current) return;
    if (lastEntered.current) lastEntered.current.engaged = true;
    if (!savedCue(memory.current, current.lesson.id)) return;
    bookmark(memory.current, current.cue, true);
    saveHistory(key, memory.current);
  }

  const lookup = useCallback((word: string) => {
    if (!/^\p{Script=Han}{1,10}$/u.test(word)) return;
    const h = memory.current;
    h.focus = remember(h.focus ?? [], word, 5);
    saveHistory(key, h);
  }, [key]);

  useLayoutEffect(() => {
    if (port.current && previousFirst.current !== firstKey) {
      port.current.scrollTop = (active - firstKey) * port.current.clientHeight;
      previousFirst.current = firstKey;
    }
  }, [active, firstKey]);

  const ahead = items.filter(item => item.key > active).slice(0, 3).map(item => item.lesson.id).join(",");
  useEffect(() => {
    if (stale.current || lastKey - active > 1 || error || following) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort("timeout"), 15000);
    void fetch("/api/feed", {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
      body: JSON.stringify({ level, history: memory.current, ahead: ahead ? ahead.split(",") : [] }),
    }).then(async response => {
      if (!response.ok) throw new Error();
      const lessons: Lesson[] = await response.json();
      if (!lessons.length) throw new Error();
      if (controller.signal.aborted) return;
      const added = lessons.map(lesson => ({ key: nextKey.current++, lesson, cue: restore(lesson, savedCue(memory.current, lesson.id)) }));
      setItems(prev => [...prev, ...added].slice(-16));
    }).catch(() => {
      if (!controller.signal.aborted || controller.signal.reason === "timeout") setError(true);
    }).finally(() => clearTimeout(timer));
    return () => { clearTimeout(timer); controller.abort(); };
  }, [level, lastKey, active, ahead, error, following]);

  function move(step: number) {
    const target = active + step;
    if (target < firstKey || target > lastKey || !port.current) return;
    const el = port.current;
    el.scrollTo({ top: (target - firstKey) * el.clientHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  async function followEpisode() {
    if (!current || following) return;
    setFollowing(true);
    setEpisodeError(false);
    try {
      const response = await fetch("/api/feed", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ level, history: memory.current, nextOf: currentId }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error();
      const [lesson]: Lesson[] = await response.json();
      if (!lesson || lesson.id !== current.lesson.nextId) throw new Error();
      if (lastEntered.current?.id !== currentId || !port.current) return;
      const cue = restore(lesson);
      bookmark(memory.current, cue, false);
      nextKey.current = active + 2;
      setItems(prev => [...prev.filter(item => item.key <= active), { key: active + 1, lesson, cue }]);
      setActive(active + 1);
      requestAnimationFrame(() => {
        if (port.current) port.current.scrollTop = (active + 1 - firstKey) * port.current.clientHeight;
      });
    } catch { setEpisodeError(true); } finally { setFollowing(false); }
  }

  const canRetry = error && active >= lastKey;
  return (
    <div className="lane-wrap">
      <div className="lane-feed">
        <div className="lane-tools">
          <label>
            {pending ? <Loader2 className="size-4 animate-spin" /> : <>HSK {level}<ChevronDown size={15} /></>}
            <select value={level} aria-label="Reading level" disabled={pending} onChange={e => chooseLevel(e.target.value)}>
              {hskLevelValues.map(l => <option key={l} value={l}>HSK {l}</option>)}
            </select>
          </label>
          {(["showPinyin", "showEnglish"] as const).map(k => (
            <ToolbarToggle key={k} active={prefs[k]} onClick={() => saveReaderPreference(k, !prefs[k])}
              label={k === "showPinyin" ? "Pinyin" : "English"}
              icon={k === "showPinyin" ? <Languages /> : <NotebookPen />} />
          ))}
        </div>
        <div ref={port} className="lane-scroll scrollbar-none" role="region" aria-label="Story feed" tabIndex={0}
          onScroll={({ currentTarget: el }) => {
            const next = firstKey + Math.round(el.scrollTop / el.clientHeight);
            if (next >= firstKey && next <= lastKey && next !== active) {
              setActive(next);
              setEpisodeError(false);
            }
          }}
          onKeyDown={e => {
            if (e.key === "ArrowUp" || e.key === "ArrowDown") {
              e.preventDefault();
              move(e.key === "ArrowDown" ? 1 : -1);
            } else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
              e.preventDefault();
              const direction = e.key === "ArrowRight" ? "next" : "previous";
              e.currentTarget.querySelector<HTMLButtonElement>(`article:not([inert]) [data-page="${direction}"]`)?.click();
            }
          }}>
          {items.map(item => (
            <article className="feed-slide lane-slide"
              key={item.key + item.lesson.id} aria-label={item.lesson.label} inert={item.key !== active}>
              {Math.abs(item.key - active) <= 1 && (
                <FeedScene lesson={item.lesson} cue={item.cue} active={item.key === active} userId={userId} prefs={prefs}
                  onUpdate={update} onFinish={finish} loadFailed={canRetry} onLookup={lookup} onMove={move} hasPrevious={item.key > firstKey}
                  hasNext={item.key < lastKey} following={following} onFollow={followEpisode}
                  episodeError={episodeError} resumed={!!savedCue(history, item.lesson.id)} />
              )}
            </article>
          ))}
          {!items.length && !error && <div className="lane-status"><Loader2 className="animate-spin" /></div>}
        </div>
        {canRetry && <button className="lane-retry" onClick={() => { setError(false); }}>Couldn’t load more. Retry</button>}
      </div>
    </div>
  );
}
