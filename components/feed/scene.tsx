"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpRight, BookOpen, BriefcaseBusiness, ChevronRight, Dog, Loader2, MessageCircle, RotateCcw } from "lucide-react";
import { ReaderActivity } from "@/components/reader-activity";
import { ReaderTokenLine, type ReaderWord } from "@/components/reader-token-line";
import { useReadingProgress } from "@/components/reader/progress";
import { WordSheet } from "@/components/reader/word-definition";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { turn, type Cue, type Lesson } from "@/lib/feed/model";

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

function transcript(lesson: Lesson, cue: Cue) {
  if (!lesson.rounds) return lesson.sections.map((_, i) => i);
  const indexes: number[] = [];
  for (let part = 0; part < lesson.rounds; part++) {
    const state = turn(lesson, { ...cue, part, answers: Array.from({ length: lesson.rounds }, (_, i) => cue.answers[i] ?? 0) });
    indexes.push(state.prompt, state.reply, state.reply + 1);
    if (state.ending !== undefined) indexes.push(state.ending);
  }
  return indexes;
}

// The sheet is portaled and mounts separately from the slide.
function Transcript({ id, enabled, children }: { id: string; enabled: boolean; children: React.ReactNode }) {
  const ref = useReadingProgress(id, enabled);
  return <div ref={ref} className="space-y-6 overflow-auto overscroll-contain pb-5">{children}</div>;
}

export function FeedScene(props: SceneProps) {
  const { lesson, cue, active, userId, prefs, onUpdate, onMove } = props;
  const [selected, setSelected] = useState<ReaderWord | null>(null);
  const [open, setOpen] = useState(false);
  const held = useRef(false);
  const delay = useRef<number | undefined>(undefined);
  function cancelHold() {
    clearTimeout(delay.current);
  }
  useEffect(() => cancelHold, [active, cue]);
  function previewReplyWord(section: number, i: number) {
    cancelHold();
    const token = lesson.sections[section].tokens[i];
    if (!token.interactive || held.current) return;
    held.current = true;
    setSelected({ token, position: section + ":" + i });
    props.onLookup(token.text);
  }
  const { prompt, choices, reply, ending, finished } = turn(lesson, cue);
  const visible = active && !open && !selected;
  const progress = useReadingProgress(lesson.id, Boolean(userId && visible), visible ? props.onFinish : undefined);
  const lines = open ? transcript(lesson, cue) : [];
  const answered = reply !== undefined;
  const endIndex = ending ?? (answered ? reply + 1 : prompt);
  const Avatar = lesson.slug === "breakfast-hotline" ? Dog : lesson.slug === "night-shift-group" ? BriefcaseBusiness : MessageCircle;
  const previous = cue.part > 0 ? turn(lesson, { ...cue, part: cue.part - 1 }) : null;

  function showLine(index: number, kind = "", inReader = false) {
    const section = lesson.sections[index];
    const last = inReader ? index === lines.at(-1) : finished && endIndex === index;
    const explicit = !inReader && (cue.part > 0 || answered);
    return (
      <div key={index} data-reader-section={index}
        data-feed-end={last ? (explicit ? "explicit" : "passive") : undefined} className={kind}>
        <ReaderTokenLine tokens={section.tokens} sectionIndex={index} showCharacters
          showPinyin={prefs.showPinyin} handlers={{
            activeWord: selected, selectedWord: selected, onPreviewWord: () => {},
            onSelectWord: word => { setSelected(word); props.onLookup(word.token.text); },
          }} />
        {prefs.showEnglish && <p className={inReader ? "mt-2 text-base text-ink-soft" : "lane-english"}>{section.english}</p>}
      </div>
    );
  }

  function choose(index: number) {
    onUpdate({ ...cue, answers: [...cue.answers.slice(0, cue.part), index] });
  }
  function rewind() {
    const part = answered ? cue.part : Math.max(0, cue.part - 1);
    onUpdate({ ...cue, part, answers: cue.answers.slice(0, part) });
  }

  return (
    <>
      {active && <ReaderActivity storyId={lesson.id} signedIn={!!userId} />}
      <div className="lane-content" data-format={lesson.format} data-answer={answered} ref={progress}>
        <div className="lane-copy scrollbar-none" key={cue.part + ":" + cue.answers.length} aria-live="polite">
          <div className="lane-body">
            <div className="lane-heading">
              {lesson.format === "chat" && <span className="lane-avatar"><Avatar size={24} aria-hidden /></span>}
              <div>
                <h2 lang="zh-Hans">{lesson.title}</h2>
                <span>{lesson.label}{lesson.author && " · " + lesson.author}</span>
              </div>
              <span className="lane-meta">
                {props.resumed && !finished ? "Resumed" : lesson.replay ? "Reread" : ""}
                {(lesson.rounds || lesson.sections.length) > 1 && <span>{cue.part + 1} / {lesson.rounds || lesson.sections.length}</span>}
              </span>
            </div>
            {previous && !answered && (
              <p className="lane-last" lang="zh-Hans">
                {lesson.sections[previous.reply ?? previous.prompt].hanzi}
              </p>
            )}
            {answered ? (
              <>
                <p className="lane-last" lang="zh-Hans">{lesson.sections[prompt].hanzi}</p>
                {showLine(reply, "lane-mine")}
                {showLine(reply + 1, "lane-result")}
                {ending !== undefined && showLine(ending, "lane-result lane-coda")}
              </>
            ) : showLine(prompt, "lane-prompt")}
          </div>
        </div>
        <div className="lane-choices">
          {!answered && choices.map((index, option) => {
            const line = lesson.sections[index];
            return (
              <button key={index} className="lane-choice"
                onPointerDownCapture={() => { held.current = false; }}
                onPointerUp={cancelHold} onPointerCancel={cancelHold} onPointerLeave={cancelHold}
                onClick={event => { if (!held.current || !event.detail) choose(option); }}>
                <span>
                  <strong lang="zh-Hans">
                    {line.tokens.map((token, i) => (
                      <span key={i} title={token.interactive ? "Hold for meaning" : undefined}
                        onPointerDown={event => {
                          if (event.button === 0 && token.interactive) {
                            delay.current = window.setTimeout(() => previewReplyWord(index, i), 450);
                          }
                        }}
                        onContextMenu={event => {
                          event.preventDefault();
                          previewReplyWord(index, i);
                        }}>
                        {prefs.showPinyin && token.pinyin
                          ? <ruby>{token.text}<rt lang="zh-Latn-pinyin">{token.pinyin}</rt></ruby>
                          : token.text}
                      </span>
                    ))}
                  </strong>
                  {prefs.showEnglish && <small>{line.english}</small>}
                </span>
                <span className="lane-send"><ArrowUpRight size={18} /></span>
              </button>
            );
          })}
          {(answered || !lesson.rounds) && (
            <div className="lane-actions">
              {(answered || cue.part > 0) && (
                <button onClick={rewind}><RotateCcw size={16} />{answered ? finished && lesson.rounds > 1 ? "Retry" : "Try another reply" : "Back"}</button>
              )}
              {finished && lesson.rounds > 1 && (
                <button onClick={() => onUpdate({ id: cue.id, part: 0, answers: [] })}>Restart</button>
              )}
              {!finished ? (
                <button className="lane-primary" onClick={() => onUpdate({ ...cue, part: cue.part + 1 })}>
                  Continue <ChevronRight size={17} />
                </button>
              ) : lesson.nextId ? (
                <button className="lane-primary" onClick={props.onFollow} disabled={props.following}>
                  {props.following ? <Loader2 className="size-4 animate-spin" /> : props.episodeError ? "Retry episode" : "Next episode"}
                </button>
              ) : (
                <button className="lane-primary" onClick={() => onMove(1)} disabled={!props.hasNext}>Next story <ArrowDown size={17} /></button>
              )}
            </div>
          )}
        </div>
      </div>
      <footer className="lane-footer">
        <button onClick={() => setOpen(true)}><BookOpen size={17} /> Read all</button>
        <button disabled={!props.hasPrevious} aria-label="Previous lesson" onClick={() => onMove(-1)}><ArrowUp size={18} /></button>
        <button aria-label="Next lesson" disabled={!props.hasNext} onClick={() => onMove(1)}>
          Next {props.hasNext || props.loadFailed ? <ArrowDown size={18} /> : <Loader2 className="size-4 animate-spin" />}
        </button>
      </footer>
      <Sheet open={active && open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="mx-auto max-h-[86dvh] max-w-2xl rounded-t-2xl px-5 pb-8 pt-5">
          <SheetTitle className="pr-10">{lesson.label}</SheetTitle>
          <Transcript id={lesson.id} enabled={Boolean(userId && open && active && !selected)}>
            {lesson.rounds > cue.answers.length && <p className="text-sm text-muted-foreground">Your choices so far, with one possible ending.</p>}
            {lines.map(i => showLine(i, "", true))}
            <Link href={"/stories/" + lesson.slug} prefetch={false} className="inline-flex items-center gap-2 font-medium text-primary">
              Open {lesson.rounds ? "original " : ""}reader <ArrowUpRight size={18} />
            </Link>
          </Transcript>
        </SheetContent>
      </Sheet>
      <WordSheet open={active && !!selected} onOpenChange={visible => { if (!visible) setSelected(null); }}
        word={selected?.token ?? null} title="Word meaning"
        context={selected ? { selected, storyId: lesson.id, userId } : undefined} />
    </>
  );
}
