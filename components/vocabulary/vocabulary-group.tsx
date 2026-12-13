"use client";

import { X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { MatchingLessons } from "@/components/vocabulary/word-actions";
import { SectionHeader } from "@/components/page";
import type { VocabularyCharacterEntry, VocabularyLevelGroup } from "@/lib/vocabulary";

const batchSize = 24;
const dateFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

export function VocabularyGroup({
  level,
  signedIn,
  initialCount,
}: {
  level: VocabularyLevelGroup;
  signedIn: boolean;
  initialCount: number;
}) {
  const [limit, setLimit] = useState(initialCount);
  const [selected, setSelected] = useState<VocabularyCharacterEntry | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const firstNewEntry = useRef<HTMLButtonElement>(null);
  const dialogTitleId = useId();
  const listId = useId();
  const readCount = level.characters.filter((entry) => entry.readCount > 0).length;
  const remaining = level.characters.length - limit;

  useEffect(() => {
    if (selected && !dialogRef.current?.open) {
      dialogRef.current?.showModal();
    }
  }, [selected]);

  useEffect(() => {
    if (limit > initialCount) firstNewEntry.current?.focus({ preventScroll: true });
  }, [initialCount, limit]);

  return (
    <section id={level.key} aria-label={level.title} className="scroll-mt-44">
      <SectionHeader
        title={level.title}
        description={
          <>
            {level.characters.length.toLocaleString()} {level.characters.length === 1 ? "character" : "characters"}
            {signedIn ? ` · ${readCount.toLocaleString()} read` : null}
          </>
        }
      />
      <ul id={listId} className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {level.characters.slice(0, limit).map((entry, index) => (
          <li key={entry.hanzi} className="min-w-0">
            <button
              ref={index === limit - batchSize ? firstNewEntry : undefined}
              type="button"
              aria-haspopup="dialog"
              onClick={() => setSelected(entry)}
              className="flex h-full w-full min-w-0 flex-col gap-1 rounded-xl border border-border bg-card p-3 text-left shadow-card transition-colors hover:border-foreground/20 hover:bg-muted/60"
            >
              <span className="flex w-full items-baseline gap-2">
                <span lang="zh-Hans" className="font-reading text-3xl font-semibold leading-tight">{entry.hanzi}</span>
                <span className="truncate text-sm text-primary">{entry.pinyin ?? "No pinyin"}</span>
              </span>
              <span className="line-clamp-1 w-full text-sm text-ink-soft">
                {entry.definition ?? "No definition available."}
              </span>
              {signedIn ? (
                <span className="inline-flex items-center gap-1.5 text-xs tabular-nums text-muted-foreground">
                  {entry.readCount > 0 ? (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                  ) : null}
                  {entry.readCount.toLocaleString()} {entry.readCount === 1 ? "read" : "reads"}
                </span>
              ) : null}
            </button>
          </li>
        ))}
      </ul>
      {remaining > 0 ? (
        <button
          type="button"
          aria-controls={listId}
          aria-label={`Show more ${level.title} characters`}
          onClick={() => setLimit((count) => count + batchSize)}
          className="mt-4 inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-muted"
        >
          Show more
          <span className="tabular-nums text-muted-foreground">{remaining.toLocaleString()} left</span>
        </button>
      ) : null}
      <dialog
        ref={dialogRef}
        aria-labelledby={dialogTitleId}
        onClose={() => setSelected(null)}
        className="m-auto max-h-[80dvh] w-[calc(100%-2rem)] max-w-sm overflow-auto rounded-2xl border border-border bg-card p-5 text-foreground shadow-float backdrop:bg-background/45 backdrop:backdrop-blur-sm"
      >
        <form method="dialog" className="float-right ml-2">
          <button
            type="submit"
            aria-label="Close"
            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="size-5" />
          </button>
        </form>
        <h3 id={dialogTitleId} lang="zh-Hans" className="font-reading text-4xl font-semibold">{selected?.hanzi}</h3>
        {selected ? (
          <>
            <p className="mt-2 text-primary">{selected.pinyin ?? "No pinyin"}</p>
            <p className="mt-3 wrap-break-word text-ink-soft">{selected.definition ?? "No definition available."}</p>
            <div className="mt-3"><MatchingLessons key={selected.hanzi} term={selected.hanzi} /></div>
            {signedIn ? (
              <p className="mt-4 text-sm tabular-nums text-muted-foreground">
                {selected.readCount.toLocaleString()} {selected.readCount === 1 ? "read" : "reads"}
                {selected.lastReadAt && ` · Last read ${dateFormat.format(new Date(selected.lastReadAt))}`}
              </p>
            ) : null}
          </>
        ) : null}
      </dialog>
    </section>
  );
}
