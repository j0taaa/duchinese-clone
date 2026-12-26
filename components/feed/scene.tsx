"use client";

import Link from "next/link";
import { memo, useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, BookOpen, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { StoryCover } from "@/components/story-cover";
import { ReaderActivity } from "@/components/reader-activity";
import { ReaderTokenLine, type ReaderWord } from "@/components/reader-token-line";
import { useReadingProgress } from "@/components/reader/progress";
import { WordSheet } from "@/components/reader/word-definition";
import { pageFor, storyPages, type Page } from "@/lib/feed/pages";
import type { Cue, Lesson } from "@/lib/feed/model";

type SceneProps = {
  lesson: Lesson;
  cue: Cue;
  active: boolean;
  userId?: string;
  prefs: { showPinyin: boolean; showEnglish: boolean };
  onUpdate: (cue: Cue) => void;
  onLookup: (word: string) => void;
  onFinish: () => void;
  loadFailed: boolean;
  onMove: (step: number) => void;
  hasPrevious: boolean;
  hasNext: boolean;
  resumed: boolean;
  onFollow: () => void;
  following: boolean;
  episodeError: boolean;
};

export function FeedScene(props: SceneProps) {
  const { lesson, cue, active, userId, prefs, onUpdate, onMove } = props;
  const [selected, setSelected] = useState<ReaderWord | null>(null);
  const content = useRef<HTMLDivElement>(null);
  const anchor = useRef(cue);
  const [pages, setPages] = useState<Page[]>([]);
  const [page, setPage] = useState(0);
  const last = page === pages.length - 1;
  const finished = useRef(false);
  const visible = active && !selected;
  const progress = useReadingProgress(lesson.id, Boolean(userId && visible), visible ? () => {
    finished.current = true;
    props.onFinish();
  } : undefined);

  // Let the browser break the actual ruby, words and translation into columns.
  // The logical bookmark survives font loading, rotation and preference changes.
  useLayoutEffect(() => {
    const el = content.current;
    if (!el) return;
    const body = el.querySelector<HTMLElement>(".lane-body")!;
    function measure() {
      if (!el || !el.clientWidth || !body.clientHeight) return;
      const origin = body.getBoundingClientRect().left;
      const width = el.getBoundingClientRect().width;
      const column = (rect: DOMRect) => Math.max(0, Math.round((rect.left - origin) / width));
      const ranges = Array.from(body.children, paragraph => {
        const rects = paragraph.getClientRects();
        return { first: column(rects[0]), last: column(rects[rects.length - 1]) };
      });
      const next = storyPages(ranges);
      setPages(next);
      setPage(pageFor(next, anchor.current.part, anchor.current.offset));
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(body);
    // Font changes can reflow the columns without changing the viewport.
    for (const paragraph of body.children) observer.observe(paragraph);
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [prefs.showPinyin, prefs.showEnglish]);

  useLayoutEffect(() => {
    const el = content.current;
    if (el && pages.length) el.scrollLeft = pageFor(pages, anchor.current.part, anchor.current.offset) * el.clientWidth;
  }, [pages]);

  function movePage(step: number) {
    const el = content.current;
    if (el) el.scrollTo({ left: (page + step) * el.clientWidth,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
  }

  function rememberPosition() {
    const el = content.current;
    if (!active || !el || !el.clientWidth) return;
    const next = Math.round(el.scrollLeft / el.clientWidth);
    if (next === page || !pages[next]) return;
    const { part, offset } = pages[next];
    anchor.current = { id: lesson.id, part, ...(offset ? { offset } : {}) };
    setPage(next);
    if (!finished.current) onUpdate(anchor.current);
  }

  return (
    <>
      {active && <ReaderActivity storyId={lesson.id} signedIn={!!userId} />}
      <div className="lane-heading">
        <StoryCover title={lesson.title} />
        <div>
          <h2 lang="zh-Hans">{lesson.title}</h2>
          <span>{lesson.label}{lesson.author && " · " + lesson.author}</span>
        </div>
        <span className="lane-meta">{props.resumed ? "Resumed" : lesson.replay ? "Reread" : ""}</span>
      </div>
      <div className="lane-content scrollbar-none" ref={content} onScroll={rememberPosition}
        role="region" aria-label="Story pages" tabIndex={0}>
        <StoryBody sections={lesson.sections} selected={selected} setSelected={setSelected}
          showPinyin={prefs.showPinyin} showEnglish={prefs.showEnglish} onLookup={props.onLookup} />
        <div ref={progress} aria-hidden>
          {pages.map(({ ends }, i) => (
            <div key={i} className="lane-page-stop" style={{ left: i * 100 + "%" }}
              data-feed-end={i === pages.length - 1 ? "" : undefined}>
              {ends.map(index => <span key={index} data-reader-section={index} />)}
            </div>
          ))}
        </div>
      </div>
      <footer className="lane-footer">
        {last && lesson.nextId ? (
          <button className="lane-episode" onClick={props.onFollow} disabled={props.following}>
            {props.following ? <Loader2 className="size-4 animate-spin" /> : props.episodeError ? "Retry episode" : "Next episode"}
          </button>
        ) : (
          <Link href={"/stories/" + lesson.slug} prefetch={false} aria-label="Open reader" title="Open reader">
            <BookOpen size={17} /><span>Open reader</span>
          </Link>
        )}
        {pages.length > 1 && (
          <div className="lane-pager">
            <button data-page="previous" disabled={!page} aria-label="Previous page" onClick={() => movePage(-1)}><ChevronLeft size={19} /></button>
            <span aria-live="polite">{page + 1} / {pages.length}</span>
            <button data-page="next" disabled={last} aria-label="Next page" onClick={() => movePage(1)}><ChevronRight size={19} /></button>
          </div>
        )}
        <button disabled={!props.hasPrevious} aria-label="Previous lesson" onClick={() => onMove(-1)}><ArrowUp size={18} /></button>
        <button aria-label="Next lesson" disabled={!props.hasNext} onClick={() => onMove(1)}>
          <span>Next story</span>{props.hasNext || props.loadFailed ? <ArrowDown size={18} /> : <Loader2 className="size-4 animate-spin" />}
        </button>
      </footer>
      <WordSheet open={active && !!selected} onOpenChange={visible => { if (!visible) setSelected(null); }}
        word={selected?.token ?? null} title="Word meaning"
        context={selected ? { selected, storyId: lesson.id, userId } : undefined} />
    </>
  );
}

// A page turn changes the bookmark and pager, but the browser still lays
// out the same columns. Skip rebuilding the word buttons on those updates.
const StoryBody = memo(function StoryBody({
  sections, selected, setSelected, showPinyin, showEnglish, onLookup,
}: {
  sections: Lesson["sections"];
  selected: ReaderWord | null;
  setSelected: (word: ReaderWord) => void;
  onLookup: SceneProps["onLookup"];
} & SceneProps["prefs"]) {
  return (
    <div className="lane-body">
      {sections.map((section, index) => (
        <div key={index} className="lane-paragraph">
          <ReaderTokenLine tokens={section.tokens} sectionIndex={index} showCharacters
            showPinyin={showPinyin} handlers={{
              activeWord: selected, selectedWord: selected, onPreviewWord: () => {},
              onSelectWord: word => { setSelected(word); onLookup(word.token.text); },
            }} />
          {showEnglish && <p className="lane-english">{section.english}</p>}
        </div>
      ))}
    </div>
  );
});
