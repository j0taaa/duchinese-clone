"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { updateSavedWord } from "@/components/vocabulary/word-actions";

type Card = { id: string; word: string; pinyin: string; definition: string; sentence: string; dueAt: Date };

export function SavedWords({ cards, now, total }: { cards: Card[]; now: number; total: number }) {
  const router = useRouter();
  const [revealed, setRevealed] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState(false);
  const first = cards[0];
  const due = first && first.dueAt.getTime() <= now;

  function update(action: object) {
    setError(false);
    startTransition(async () => {
      try {
        await updateSavedWord(action);
        setRevealed(null);
      } catch {
        setError(true);
      }
      router.refresh();
    });
  }

  return (
    <section id="saved" className="mb-8 scroll-mt-24 space-y-3 rounded-2xl border border-border bg-card p-5 shadow-card">
      <h2 className="text-xl font-semibold tracking-tight">Saved words · {total}</h2>
      {due ? (
        <div className="space-y-3" aria-live="polite">
          <p lang="zh-Hans" className="font-reading text-3xl">{first.word}</p>
          <p lang="zh-Hans" className="font-reading text-xl text-ink-soft">{first.sentence}</p>
          {revealed === first.id ? (
            <>
              <p><span lang="zh-Latn-pinyin" className="text-primary">{first.pinyin}</span> · {first.definition}</p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" disabled={pending} onClick={() => update({ action: "grade", id: first.id, known: false })}>Again in 1 minute</Button>
                <Button disabled={pending} onClick={() => update({ action: "grade", id: first.id, known: true })}>Known</Button>
              </div>
            </>
          ) : <Button onClick={() => setRevealed(first.id)} disabled={pending}>Reveal meaning</Button>}
        </div>
      ) : first ? (
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <p>Next review {first.dueAt.toLocaleString("en", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" })} UTC.</p>
          <Button variant="outline" onClick={() => router.refresh()}>Check again</Button>
        </div>
      ) : <p className="text-sm text-muted-foreground">Select a word while reading and save it to start a review.</p>}
      {error ? <p role="alert" className="text-sm text-destructive">Couldn’t update this card. Try again.</p> : null}
      {total > 0 ? (
        <details className="text-sm">
          <summary className="cursor-pointer py-2 font-medium">{cards.length === total ? "All saved words" : "Next 20 words"}</summary>
          <ul className="divide-y divide-border">
            {cards.map((card) => (
              <li className="flex items-center justify-between gap-3 py-2" key={card.id}>
                <p className="min-w-0 wrap-anywhere"><span lang="zh-Hans" className="font-reading text-lg">{card.word}</span> · {card.pinyin} · {card.definition}</p>
                <Button variant="ghost" disabled={pending} aria-label={`Remove ${card.word}`} onClick={() => update({ action: "remove", id: card.id })}>Remove</Button>
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
