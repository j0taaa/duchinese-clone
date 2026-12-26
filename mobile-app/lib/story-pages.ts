import type { StorySection } from "../types/content";

const empty = { hanzi: "", pinyin: "", english: "" };

function cut(text: string) {
  const words = text.match(/\S+\s*/gu) ?? [];
  if (words.length > 1) return words.slice(0, Math.ceil(words.length / 2)).join("").length;
  const letters = Array.from(text);
  return letters.slice(0, Math.ceil(letters.length / 2)).join("").length;
}

// Called only for a paragraph measured taller than the available screen.
// Preserve the order of the three blocks. Never guess at a word-by-word
// alignment between a translation and the Chinese text.
export function splitSection(section: StorySection): [StorySection, StorySection] | null {
  const { hanzi, tokens, pinyin, english } = section;
  if (english && (hanzi || pinyin)) {
    return [{ ...section, english: "" }, { ...empty, english }];
  }
  if (pinyin && hanzi) {
    return [{ ...section, pinyin: "" }, { ...empty, pinyin }];
  }
  if (tokens && tokens.length > 1) {
    const mid = Math.ceil(tokens.length / 2);
    const fragment = (part: typeof tokens) => ({ ...empty, tokens: part, hanzi: part.map(t => t.text).join("") });
    return [fragment(tokens.slice(0, mid)), fragment(tokens.slice(mid))];
  }
  // Splitting a single dictionary word into plain characters loses its lookup metadata.
  if (tokens?.length === 1 && tokens[0].interactive) return null;
  const key = english ? "english" : pinyin ? "pinyin" : "hanzi";
  const text = section[key];
  const index = cut(text);
  if (!index || index >= text.length) return null;
  return [{ ...empty, [key]: text.slice(0, index) }, { ...empty, [key]: text.slice(index) }];
}
