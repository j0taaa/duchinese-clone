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

// Keep section indexes stable for bookmarks, dictionary lookups and read receipts.
export function readingPages(sections: { hanzi: string }[], level: HskLevel) {
  const target = 36 + (Number(level) - 1) * 8;
  const pages: number[][] = [];
  let count = 0;
  for (const [i, section] of sections.entries()) {
    const size = section.hanzi.match(/\p{Script=Han}/gu)?.length ?? 0;
    if (!i || (count >= target && count + size > target * 1.4) ||
        (count >= target / 2 && count + size > target * 1.8)) {
      pages.push([]);
      count = 0;
    }
    pages[pages.length - 1].push(i);
    count += size;
  }
  return pages;
}

export function scene(lesson: Lesson, cue: Cue) {
  if (!lesson.rounds) {
    const pages = readingPages(lesson.sections, lesson.level);
    const page = pages.findIndex(group => group.includes(cue.part));
    return {
      page, total: pages.length, prompts: pages[page], choices: [],
      back: pages[page - 1]?.[0], next: pages[page + 1]?.[0],
      finished: page === pages.length - 1, reply: undefined, ending: undefined,
    };
  }

  // Both old bookmarks (before or after Continue) lead to the same next question.
  const answered = cue.answers.length;
  const page = Math.min(answered, lesson.rounds - 1);
  const question = turn(lesson, { ...cue, part: page });
  const previous = answered ? turn(lesson, { ...cue, part: answered - 1 }) : undefined;
  return {
    page, total: lesson.rounds, prompts: [question.prompt],
    choices: question.finished ? [] : question.choices,
    back: answered ? answered - 1 : undefined, next: undefined,
    finished: question.finished, reply: previous?.reply, ending: question.ending,
  };
}
