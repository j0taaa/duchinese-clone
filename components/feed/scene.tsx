"use client";

import Link from "next/link";
import { useLayoutEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, BookOpen, Loader2 } from "lucide-react";
import { StoryCover } from "@/components/story-cover";
import { ReaderActivity } from "@/components/reader-activity";
import { ReaderTokenLine, type ReaderWord } from "@/components/reader-token-line";
import { useReadingProgress } from "@/components/reader/progress";
import { WordSheet } from "@/components/reader/word-definition";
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
  const anchor = useRef(cue.part);
  const finished = useRef(false);
  const visible = active && !selected;
  const progress = useReadingProgress(lesson.id, Boolean(userId && visible), visible ? () => {
    finished.current = true;
    props.onFinish();
  } : undefined);

  useLayoutEffect(() => {
    const el = content.current;
    if (!el || !anchor.current) return;
    const paragraph = el.querySelector<HTMLElement>(`[data-reader-section="${anchor.current}"]`);
    if (paragraph) el.scrollTop = paragraph.offsetTop - 12;
  }, [prefs.showPinyin, prefs.showEnglish]);

  function rememberPosition() {
    const el = content.current;
    if (!active || !el || finished.current) return;
    const paragraphs = el.querySelectorAll<HTMLElement>("[data-reader-section]");
    // Follow the first readable paragraph, including when scrolling back up.
    let part = 0;
    while (part + 1 < paragraphs.length && paragraphs[part + 1].offsetTop <= el.scrollTop + 36) part++;
    if (part === anchor.current) return;
    anchor.current = part;
    onUpdate({ id: lesson.id, part });
  }

  return (
    <>
      {active && <ReaderActivity storyId={lesson.id} signedIn={!!userId} />}
      <div className="lane-content" ref={content} onScroll={rememberPosition}>
        <div className="lane-body" ref={progress}>
          <div className="lane-heading">
            <StoryCover title={lesson.title} />
            <div>
              <h2 lang="zh-Hans">{lesson.title}</h2>
              <span>{lesson.label}{lesson.author && " · " + lesson.author}</span>
            </div>
            <span className="lane-meta">{props.resumed ? "Resumed" : lesson.replay ? "Reread" : ""}</span>
          </div>
          {lesson.sections.map((section, index) => (
            <div key={index} data-reader-section={index}>
              <ReaderTokenLine tokens={section.tokens} sectionIndex={index} showCharacters
                showPinyin={prefs.showPinyin} handlers={{
                  activeWord: selected, selectedWord: selected, onPreviewWord: () => {},
                  onSelectWord: word => { setSelected(word); props.onLookup(word.token.text); },
                }} />
              {prefs.showEnglish && <p className="lane-english">{section.english}</p>}
              {index === lesson.sections.length - 1 && <span data-feed-end className="block h-px" aria-hidden />}
            </div>
          ))}
          {lesson.nextId && (
            <button className="lane-episode" onClick={props.onFollow} disabled={props.following}>
              {props.following ? <Loader2 className="size-4 animate-spin" /> : props.episodeError ? "Retry episode" : "Next episode"}
            </button>
          )}
        </div>
      </div>
      <footer className="lane-footer">
        <Link href={"/stories/" + lesson.slug} prefetch={false}><BookOpen size={17} /> Open reader</Link>
        <button disabled={!props.hasPrevious} aria-label="Previous lesson" onClick={() => onMove(-1)}><ArrowUp size={18} /></button>
        <button aria-label="Next lesson" disabled={!props.hasNext} onClick={() => onMove(1)}>
          Next story {props.hasNext || props.loadFailed ? <ArrowDown size={18} /> : <Loader2 className="size-4 animate-spin" />}
        </button>
      </footer>
      <WordSheet open={active && !!selected} onOpenChange={visible => { if (!visible) setSelected(null); }}
        word={selected?.token ?? null} title="Word meaning"
        context={selected ? { selected, storyId: lesson.id, userId } : undefined} />
    </>
  );
}
