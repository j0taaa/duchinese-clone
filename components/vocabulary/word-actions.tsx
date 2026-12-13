"use client";

import Link from "next/link";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { ReaderWord } from "@/components/reader-token-line";

export async function updateSavedWord(body: object) {
  const result = await fetch("/api/vocabulary/saved", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!result.ok) throw new Error("Could not update saved words.");
}

export function SaveWord({ storyId, word }: { storyId: string; word: ReaderWord }) {
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function save() {
    const [section, index] = word.position.split(":").map(Number);
    setStatus("saving");
    try {
      await updateSavedWord({ action: "save", storyId, section, index, word: word.token.text });
      setStatus("saved");
    } catch {
      setStatus("error");
    }
  }

  if (status === "saved") {
    return <Link href="/vocabulary#saved" prefetch={false} className="inline-flex min-h-9 items-center text-sm font-medium text-primary underline">Saved · Review words</Link>;
  }
  return (
    <Button variant="outline" disabled={status === "saving"} onClick={() => void save()}>
      {status === "saving" ? "Saving…" : status === "error" ? "Retry save" : "Save word"}
    </Button>
  );
}

type Match = { slug: string; titleTranslation: string; hskLevel: string };

export function MatchingLessons({ term }: { term: string }) {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");

  async function find() {
    setStatus("loading");
    try {
      const response = await fetch(`/api/vocabulary/lessons?term=${encodeURIComponent(term)}`);
      if (!response.ok) throw new Error();
      setMatches(await response.json());
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }

  if (!matches) {
    return (
      <Button variant="outline" disabled={status === "loading"} onClick={() => void find()}>
        {status === "loading" ? "Searching…" : status === "error" ? "Retry search" : "Find lessons"}
      </Button>
    );
  }
  return (
    <div className="basis-full space-y-1 text-sm" aria-live="polite">
      <p className="font-medium">{matches.length ? "In these lessons" : "No matching lessons yet."}</p>
      {matches.map((story) => (
        <Link key={story.slug} className="flex min-h-9 items-center wrap-anywhere text-primary hover:underline" prefetch={false} href={`/stories/${story.slug}`}>
          HSK {story.hskLevel} · {story.titleTranslation}
        </Link>
      ))}
    </div>
  );
}
