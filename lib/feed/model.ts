import type { TokenizedStorySection } from "@/lib/dictionary";
import type { HskLevel } from "@/lib/stories";

export type Cue = { id: string; part: number; answers: number[] };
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
  rounds: number;
  callback: boolean;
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
  const length = lesson.rounds || lesson.sections.length;
  if (cue && cue.id === lesson.id && cue.part < length && (
    lesson.rounds ? [cue.part, cue.part + 1].includes(cue.answers.length) : !cue.answers.length
  )) return cue;
  return { id: lesson.id, part: 0, answers: [] };
}

// Canonical triples come first, followed by alternate pairs and optional endings.
export function turn(lesson: Lesson, cue: Cue) {
  const { part, answers } = cue;
  const answer = answers[part];
  const last = part === (lesson.rounds || lesson.sections.length) - 1;
  const offset = 3 * lesson.rounds + Number(lesson.callback);
  const choices = lesson.rounds ? [part * 3 + 1, offset + part * 2] : [];
  const reply = choices[answer];
  const prompt = lesson.rounds ? part * 3 : part;
  const ending = last && lesson.callback && reply !== undefined
    ? (answers[0] === 1 ? offset + lesson.rounds * 2 : lesson.rounds * 3) : undefined;
  const finished = last && (!lesson.rounds || reply !== undefined);
  return { prompt, choices, reply, ending, finished };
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
