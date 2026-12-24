"use client";

import { BookOpenText, Languages, List, NotebookPen, X } from "lucide-react";
import { useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from "react";

import { HskBadge } from "@/components/hsk-badge";
import { ReaderTokenLine, type ReaderWord } from "@/components/reader-token-line";
import { saveReaderPreference, useReaderPreferences } from "@/components/reader/preferences";
import { FinishLesson, useReadingProgress } from "@/components/reader/progress";
import { ReaderTools } from "@/components/reader/tools";
import { WordDefinition, WordSheet } from "@/components/reader/word-definition";
import { SlideStoryHorizontalPages } from "@/components/slide-story-horizontal-pages";
import type { ReaderStory } from "@/lib/dictionary";
import { cn } from "@/lib/utils";

export { READER_PREFERENCES_KEY, readStoredReaderPreferences } from "@/components/reader/preferences";

export type ReaderDisplayPreferences = {
  showPinyin: boolean;
  showEnglish: boolean;
  showCharacters: boolean;
  setShowPinyin: Dispatch<SetStateAction<boolean>>;
  setShowEnglish: Dispatch<SetStateAction<boolean>>;
  setShowCharacters: Dispatch<SetStateAction<boolean>>;
};

export type ReaderContentProps = {
  userId?: string;
  completed?: boolean;
  onFinished?: (id: string) => void;
  story: ReaderStory;
  /** The infinite feed uses slides and may supply a shared toolbar and display settings. */
  variant?: "page" | "slide";
  externalDisplayState?: Pick<ReaderDisplayPreferences, "showCharacters" | "showPinyin" | "showEnglish"> & Partial<ReaderDisplayPreferences>;
  suppressToolbar?: boolean;
  heading?: ReactNode;
  footer?: ReactNode;
};

const desktopReader = "(min-width: 64rem)";

function subscribeToDesktopReader(onChange: () => void) {
  const media = window.matchMedia(desktopReader);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function isDesktopReader() {
  return window.matchMedia(desktopReader).matches;
}

function firstWord(story: ReaderStory) {
  for (const [section, { tokens }] of story.tokenizedSections.entries()) {
    const index = tokens.findIndex((token) => token.interactive);
    if (index !== -1) return { token: tokens[index]!, position: `${section}:${index}` };
  }
  return null;
}

export function ReaderContent(props: ReaderContentProps) {
  return <ReaderStoryContent key={props.story.id} {...props} />;
}

function ReaderStoryContent({
  userId,
  completed,
  onFinished,
  story,
  variant = "page",
  externalDisplayState,
  suppressToolbar = false,
  heading,
  footer,
}: ReaderContentProps) {
  const localPreferences = useReaderPreferences();
  const { showPinyin, showEnglish, showCharacters } = externalDisplayState ?? localPreferences;
  const setShowPinyin = externalDisplayState?.setShowPinyin ?? ((value) =>
    saveReaderPreference("showPinyin", typeof value === "function" ? value(showPinyin) : value));
  const setShowEnglish = externalDisplayState?.setShowEnglish ?? ((value) =>
    saveReaderPreference("showEnglish", typeof value === "function" ? value(showEnglish) : value));
  const setShowCharacters = externalDisplayState?.setShowCharacters ?? ((value) =>
    saveReaderPreference("showCharacters", typeof value === "function" ? value(showCharacters) : value));

  const [selectedWord, setSelectedWord] = useState<ReaderWord | null>(null);
  const [previewWord, setPreviewWord] = useState<ReaderWord | null>(null);
  const [sheet, setSheet] = useState<"definition" | "study" | null>(null);
  const isDesktop = useSyncExternalStore(subscribeToDesktopReader, isDesktopReader, () => false);
  const isSlide = variant === "slide";
  const activeWord = previewWord ?? selectedWord;
  const studyWord = selectedWord ?? firstWord(story);
  const sheetWord = sheet === "study" ? studyWord : selectedWord;
  const progressRef = useReadingProgress(story.id, Boolean(userId && (showCharacters || showPinyin || showEnglish)));
  const finish = userId ? <FinishLesson storyId={story.id} completed={completed} onFinished={onFinished} /> : null;
  const handlers = {
    activeWord,
    selectedWord,
    onPreviewWord: (word: ReaderWord | null) => {
      if (isDesktop) setPreviewWord(word);
    },
    onSelectWord: (word: ReaderWord) => {
      setPreviewWord(null);
      setSelectedWord(word);
      if (isSlide || !isDesktop) setSheet("definition");
    },
  };

  const toolbar = suppressToolbar ? null : (
    <ReaderBottomToolbar
      story={story}
      placement={isSlide ? "static" : "fixed"}
      showPinyin={showPinyin}
      showEnglish={showEnglish}
      showCharacters={showCharacters}
      setShowPinyin={setShowPinyin}
      setShowEnglish={setShowEnglish}
      setShowCharacters={setShowCharacters}
      wordSheet={{
        available: studyWord !== null,
        open: sheet === "study",
        onOpenChange: (open) => setSheet(open ? "study" : null),
      }}
    />
  );

  const panels = (
    <>
      {toolbar}
      <WordSheet
        open={sheet === "study" || (sheet === "definition" && (isSlide || !isDesktop))}
        onOpenChange={(open) => {
          if (!open) {
            if (sheet === "definition" && (isSlide || !isDesktop)) setSelectedWord(null);
            setSheet(null);
          }
        }}
        title={sheet === "study" ? "Word sheet" : "Word meaning"}
        word={sheetWord?.token ?? null}
        context={sheetWord ? { selected: sheetWord, storyId: story.id, userId } : undefined}
      />
    </>
  );

  if (isSlide && suppressToolbar) {
    return (
      <div ref={progressRef} className="flex min-h-0 min-w-0 flex-1 flex-col">
        {previewWord ? (
          <div className="pointer-events-none fixed inset-x-0 top-[calc(8.5rem+env(safe-area-inset-top))] z-40 hidden px-4 lg:block">
            <div aria-live="polite" className="mx-auto max-w-sm rounded-2xl border border-border bg-surface px-4 py-3 shadow-float">
              <WordDefinition word={previewWord.token} />
            </div>
          </div>
        ) : null}
        <SlideStoryHorizontalPages
          story={story}
          showPinyin={showPinyin}
          showEnglish={showEnglish}
          showCharacters={showCharacters}
          handlers={handlers}
          finish={finish}
        />
        {panels}
      </div>
    );
  }

  return (
    <div ref={progressRef} className={cn(
      "min-w-0",
      isSlide
        ? "flex min-h-0 flex-1 flex-col"
        : "grid justify-center gap-6 lg:grid-cols-[minmax(0,44rem)_13rem] lg:gap-8",
    )}>
      <article aria-label={heading ? undefined : story.titleTranslation} className={cn(
        "mx-auto w-full min-w-0 max-w-[44rem] space-y-8 sm:space-y-10",
        isSlide && "min-h-0 flex-1 overflow-y-auto",
      )}>
        {heading ?? (isSlide ? <HskBadge level={story.hskLevel} /> : null)}
        {!isSlide ? <ReaderTools story={story} /> : null}
        <a href={`#after-text-${story.id}`} className="sr-only focus:not-sr-only focus:inline-flex focus:min-h-9 focus:items-center focus:text-primary">Skip lesson text</a>
        {showCharacters || showPinyin || showEnglish ? (
          <div className="space-y-6 sm:space-y-8">
            {story.tokenizedSections.map((section, index) => (
              <section key={index} id={`section-${index + 1}`} data-reader-section={index} className="scroll-mt-24 space-y-2 border-border/70 not-first:border-t not-first:pt-6 sm:not-first:pt-8">
                {localPreferences.plainText ? (
                  <>
                    {showCharacters ? <p lang="zh-Hans" className={cn("wrap-anywhere font-reading", localPreferences.largeText ? "text-4xl" : "text-2xl", localPreferences.extraSpacing ? "leading-loose" : "leading-relaxed")}>{section.hanzi}</p> : null}
                    {showPinyin ? <p lang="zh-Latn-pinyin" className="wrap-anywhere leading-relaxed text-ink-soft">{section.pinyin}</p> : null}
                  </>
                ) : <ReaderTokenLine
                  largeText={localPreferences.largeText}
                  extraSpacing={localPreferences.extraSpacing}
                  tokens={section.tokens}
                  sectionIndex={index}
                  showPinyin={showPinyin}
                  showCharacters={showCharacters}
                  handlers={handlers}
                />}
                {showEnglish ? (
                  <p className="wrap-anywhere text-base leading-relaxed text-muted-foreground">{section.english}</p>
                ) : null}
              </section>
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Turn on characters, pinyin, or English to read.</p>
        )}
        <div id={`after-text-${story.id}`} tabIndex={-1}>{finish}</div>
        {footer}
      </article>
      {!isSlide ? (
        <aside aria-label="Dictionary" className="sticky top-24 hidden min-w-0 self-start lg:block">
          <div className="max-h-[calc(100dvh-13rem)] overflow-y-auto rounded-2xl border border-border bg-surface p-4 shadow-card">
            <div className="mb-3 flex min-h-9 items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">Word meaning</h2>
              {selectedWord ? (
                <button
                  type="button"
                  onClick={() => setSelectedWord(null)}
                  aria-label="Clear word selection"
                  className="-mr-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X aria-hidden="true" className="size-4" />
                </button>
              ) : null}
            </div>
            <div aria-live="polite">
              {activeWord ? (
                <WordDefinition word={activeWord.token} context={selectedWord === activeWord ? { selected: activeWord, storyId: story.id, userId } : undefined} />
              ) : (
                <p className="text-sm leading-relaxed text-muted-foreground">Select a word to see its meaning.</p>
              )}
            </div>
          </div>
        </aside>
      ) : null}
      {panels}
    </div>
  );
}

type WordSheetState = {
  available: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ReaderBottomToolbar({
  userId,
  story,
  placement,
  showPinyin,
  showEnglish,
  showCharacters,
  setShowPinyin,
  setShowEnglish,
  setShowCharacters,
  wordSheet,
}: ReaderDisplayPreferences & {
  userId?: string;
  story: ReaderStory;
  placement: "fixed" | "static";
  /** Compatibility with the shared Infinite feed toolbar. */
  roundedTop?: boolean;
  wordSheet?: WordSheetState;
}) {
  const [openForStory, setOpenForStory] = useState<string | null>(null);
  const fallbackWord = wordSheet ? null : firstWord(story);
  const sheetState = wordSheet ?? {
    available: fallbackWord !== null,
    open: openForStory === story.id,
    onOpenChange: (open: boolean) => setOpenForStory(open ? story.id : null),
  };

  return (
    <>
      <div className={cn(
        "flex justify-center px-3",
        placement === "fixed"
          ? "pointer-events-none fixed inset-x-0 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-35"
          : "mt-3 shrink-0 self-center",
      )}>
        <div
          role="group"
          aria-label="Reading settings"
          className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-0.5 rounded-2xl border border-border bg-surface/95 p-1 shadow-float backdrop-blur-sm min-[350px]:rounded-full sm:gap-1"
        >
          <ToolbarToggle
            icon={<BookOpenText />}
            label="Characters"
            active={showCharacters}
            onClick={() => setShowCharacters((value) => !value)}
          />
          <ToolbarToggle
            icon={<Languages />}
            label="Pinyin"
            active={showPinyin}
            onClick={() => setShowPinyin((value) => !value)}
          />
          <ToolbarToggle
            icon={<NotebookPen />}
            label="English"
            active={showEnglish}
            onClick={() => setShowEnglish((value) => !value)}
          />
          <ToolbarToggle
            icon={<List />}
            label="Word sheet"
            active={sheetState.open}
            disabled={!sheetState.available}
            opensDialog
            onClick={() => sheetState.onOpenChange(!sheetState.open)}
          />
        </div>
      </div>
      {!wordSheet ? (
        <WordSheet
          title="Word sheet"
          open={sheetState.open}
          onOpenChange={sheetState.onOpenChange}
          word={fallbackWord?.token ?? null}
          context={fallbackWord ? { selected: fallbackWord, storyId: story.id, userId } : undefined}
        />
      ) : null}
    </>
  );
}

function ToolbarToggle({
  icon,
  label,
  active,
  onClick,
  disabled = false,
  opensDialog = false,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  opensDialog?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-haspopup={opensDialog ? "dialog" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 min-w-9 touch-manipulation items-center justify-center gap-1 rounded-full px-2 text-xs font-medium transition-colors disabled:opacity-50 sm:gap-1.5 sm:px-3 sm:text-sm [&_svg]:size-3.5 sm:[&_svg]:size-4",
        active ? "bg-accent text-accent-foreground hover:bg-accent/80" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <span aria-hidden="true">{icon}</span>
      {label}
    </button>
  );
}
