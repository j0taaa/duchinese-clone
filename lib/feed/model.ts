import type { TokenizedStorySection } from "@/lib/dictionary";
import type { HskLevel } from "@/lib/stories";

export type Cue = { id: string; part: number; offset?: number };
export type History = {
  recent: string[];
  liked: string[];
  skipped: string[];
  cue?: Cue;
  paused?: Cue[];
  focus?: string[];
};

export type Lesson = {
  id: string;
  slug: string;
  title: string;
  label: string;
  author: string | null;
  level: HskLevel;
  sections: TokenizedStorySection[];
  format: string;
  tone: string;
  nextId?: string;
  replay: boolean;
  completed: boolean;
};

export function remember(list: string[], id: string, size: number) {
  return [...list.filter(value => value !== id), id].slice(-size);
}

export function sceneKey(level: HskLevel, userId?: string) {
  return "lane-v2-" + level + "-" + (userId ?? "guest").replace(/[^a-zA-Z0-9_-]/g, "");
}

export function restore(lesson: Lesson, cue?: Cue): Cue {
  if (cue && cue.id === lesson.id && cue.part >= 0 && cue.part < lesson.sections.length) return cue;
  return { id: lesson.id, part: 0 };
}

// Keep the most recently advanced scene first, including after finishing a
// different story. Merely scrolling over a scene never moves its bookmark.
export function bookmark(history: History, cue: Cue, finished: boolean) {
  const stack = [history.cue, ...(history.paused ?? [])]
    .filter((item): item is Cue => !!item && item.id !== cue.id);
  if (!finished) stack.unshift(cue);
  history.cue = stack[0];
  history.paused = stack.slice(1, 4);
}

export function savedCue(history: History, id: string) {
  return history.cue?.id === id ? history.cue : history.paused?.find(c => c.id === id);
}
