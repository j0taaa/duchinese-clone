"use client";

import type { ReaderWord } from "@/components/reader-token-line";
import { MatchingLessons, SaveWord } from "@/components/vocabulary/word-actions";
import { ReaderSheetClose } from "@/components/reader/sheet-close";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import type { DictionaryToken } from "@/lib/dictionary";

type WordContext = { storyId: string; userId?: string; selected: ReaderWord };

export function WordDefinition({ word, context }: { word: DictionaryToken; context?: WordContext }) {
  return (
    <div className="space-y-2">
      <p lang="zh-Hans" className="wrap-anywhere font-reading text-3xl font-semibold leading-snug">{word.text}</p>
      {word.pinyin ? (
        <p lang="zh-Latn-pinyin" className="wrap-anywhere text-sm font-medium text-primary">{word.pinyin}</p>
      ) : null}
      <p className="wrap-anywhere text-sm leading-relaxed text-ink-soft">
        {word.definition ?? "No dictionary definition available."}
      </p>
      {context ? (
        <div key={context.selected.position} className="flex flex-wrap gap-2 pt-2">
          {context.userId ? <SaveWord storyId={context.storyId} word={context.selected} /> : null}
          <MatchingLessons term={word.text} />
        </div>
      ) : null}
    </div>
  );
}

export function WordSheet({
  open,
  onOpenChange,
  title,
  word,
  context,
}: {
  context?: WordContext;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  word: DictionaryToken | null;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        showCloseButton={false}
        className="mx-auto max-h-[75dvh] max-w-xl gap-0 rounded-t-2xl border-x bg-surface"
      >
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-2 sm:px-6">
          <SheetTitle className="text-base font-semibold">{title}</SheetTitle>
          <ReaderSheetClose />
        </div>
        <div className="min-h-0 overflow-y-auto overscroll-y-contain px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-6">
          {word ? <WordDefinition word={word} context={context} /> : null}
        </div>
      </SheetContent>
    </Sheet>
  );
}
