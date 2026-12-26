import type { DefinitionEntry } from "hanzi";

import { ensureDictionary, segmentText } from "@/lib/hanzi-segment";
import { numberedPinyinToMarked, stripToneMarks } from "@/shared/pinyin";
import type { AppStory } from "@/lib/stories";

export type DictionaryToken = {
  text: string;
  pinyin: string | null;
  definition: string | null;
  interactive: boolean;
};

export type TokenizedStorySection = AppStory["sections"][number] & {
  tokens: DictionaryToken[];
};

export type ReaderStory = AppStory & {
  tokenizedSections: TokenizedStorySection[];
};

class LruCache<T> {
  private readonly entries = new Map<string, T>();

  constructor(private readonly capacity: number) {}

  get(key: string): T | undefined {
    const value = this.entries.get(key);
    if (value !== undefined) {
      this.entries.delete(key);
      this.entries.set(key, value);
    }
    return value;
  }

  set(key: string, value: T) {
    this.entries.delete(key);
    this.entries.set(key, value);
    if (this.entries.size > this.capacity) {
      const oldest = this.entries.keys().next();
      if (!oldest.done) this.entries.delete(oldest.value);
    }
  }
}

export const MAX_DICTIONARY_WORD_LENGTH = 64;
export const MAX_DICTIONARY_PINYIN_LENGTH = 256;

const wordLookupCache = new LruCache<DictionaryToken>(4096);
const tokenizedSectionCache = new LruCache<DictionaryToken[]>(512);
const readerStoryCache = new LruCache<ReaderStory>(128);

function hasChinese(text: string) {
  return /[\u3400-\u9fff]/u.test(text);
}

function compactDefinition(definition: string | null) {
  if (!definition) return null;
  return definition
    .split("/")
    .filter(Boolean)
    .slice(0, 3)
    .join(" / ");
}

function countChineseCharacters(text: string) {
  return Array.from(text).filter((char) => hasChinese(char)).length;
}

function normalizePinyinForMatch(pinyin: string) {
  return (numberedPinyinToMarked(pinyin) ?? "").toLowerCase().replace(/[^\p{Script=Latin}]+/gu, "");
}

function scoreEntry(entry: DefinitionEntry) {
  const definition = entry.definition.toLowerCase();
  let score = 0;

  if (definition.includes("surname")) score -= 40;
  if (definition.includes("japanese")) score -= 20;
  if (definition.includes("variant of")) score -= 12;
  if (definition.includes("used in names")) score -= 12;
  if (definition.includes("place name")) score -= 10;
  if (definition.includes("old variant")) score -= 10;
  if (definition.includes("particle")) score += 8;
  if (definition.includes("classifier")) score += 6;
  if (definition.includes("and /")) score += 10;
  if (definition.includes("with /")) score += 8;
  if (definition.includes("to go")) score += 4;
  if (definition.includes("good /")) score += 4;

  return score;
}

function rankEntries(entries: DefinitionEntry[]) {
  return [...entries].sort((left, right) => {
    const scoreDelta = scoreEntry(right) - scoreEntry(left);

    if (scoreDelta !== 0) {
      return scoreDelta;
    }

    return left.definition.length - right.definition.length;
  });
}

export function alignPinyin(text: string, pinyin: string): string[] {
  const characters = Array.from(text).filter(hasChinese);
  const units = (pinyin.normalize("NFC").replace(/u:/gi, "ü").toLowerCase()
    .match(/[\p{Script=Latin}]+[1-5]?/gu) ?? [])
    .map((unit) => numberedPinyinToMarked(unit)!);
  if (units.length === characters.length) return units;
  // In a rhotic ending like huìr the suffix corresponds to 儿.
  const expanded: string[] = [];
  for (const unit of units) {
    if (unit.length > 2 && unit.endsWith("r") && characters[expanded.length + 1] === "儿") {
      expanded.push(unit.slice(0, -1), "r");
    } else {
      expanded.push(unit);
    }
  }
  if (expanded.length === characters.length) return expanded;

  // Joined spellings like "yínháng" need character boundaries. Match against
  // the possible readings of each character and discard partial alignments.
  if (units.length > characters.length || !units.length) return [];
  const dictionary = ensureDictionary();
  const joined = units.join("");
  const plain = stripToneMarks(joined);
  type Match = { syllable: string; previous: Match | null };
  let offsets = new Map<number, Match | null>([[0, null]]);
  for (const character of characters) {
    const readings = new Set((dictionary.definitionLookup(character) ?? [])
      .map((entry) => stripToneMarks(normalizePinyinForMatch(entry.pinyin))));
    const next = new Map<number, Match>();
    for (const [offset, previous] of offsets) {
      for (const reading of readings) {
        if (!reading || !plain.startsWith(reading, offset)) continue;
        const end = offset + reading.length;
        next.set(end, { syllable: joined.slice(offset, end), previous });
      }
    }
    if (!next.size) return [];
    offsets = next;
  }
  const result = [];
  for (let match = offsets.get(joined.length); match; match = match.previous) result.push(match.syllable);
  return result.reverse();
}

function pickBestEntry(entries: DefinitionEntry[] | undefined, expectedPinyin: string | null) {
  if (!entries?.length) return undefined;
  if (!expectedPinyin) return rankEntries(entries)[0];
  const expected = normalizePinyinForMatch(expectedPinyin);
  const exact = entries.filter((entry) => normalizePinyinForMatch(entry.pinyin) === expected);
  if (exact.length) return rankEntries(exact)[0];
  const plain = stripToneMarks(expected);
  const matches = entries.filter((entry) => stripToneMarks(normalizePinyinForMatch(entry.pinyin)) === plain);
  return rankEntries(matches.length ? matches : entries)[0];
}

export function lookupWord(word: string): DictionaryToken {
  return lookupWordWithPinyin(word, null);
}

export function lookupWordWithPinyin(
  word: string,
  expectedPinyin: string | null,
): DictionaryToken {
  const cacheKey = JSON.stringify([word, expectedPinyin || null]);
  const cachedResult = wordLookupCache.get(cacheKey);

  if (cachedResult) {
    return cachedResult;
  }

  const dictionary = ensureDictionary();

  if (!hasChinese(word)) {
    const plainToken = {
      text: word,
      pinyin: null,
      definition: null,
      interactive: false,
    };
    wordLookupCache.set(cacheKey, plainToken);
    return plainToken;
  }

  const entry = pickBestEntry(dictionary.definitionLookup(word), expectedPinyin);

  if (!entry) {
    const missingToken = {
      text: word,
      pinyin: null,
      definition: null,
      interactive: false,
    };
    wordLookupCache.set(cacheKey, missingToken);
    return missingToken;
  }

  const token = {
    text: word,
    pinyin: numberedPinyinToMarked(entry.pinyin),
    definition: compactDefinition(entry.definition),
    interactive: true,
  };
  wordLookupCache.set(cacheKey, token);
  return token;
}

export function tokenizeChineseText(text: string) {
  return segmentText(text).map((token) => lookupWord(token));
}

export function tokenizeChineseTextWithPinyin(text: string, pinyinText: string) {
  const cacheKey = JSON.stringify([text, pinyinText]);
  const cachedTokens = tokenizedSectionCache.get(cacheKey);

  if (cachedTokens) {
    return cachedTokens;
  }

  const pinyinUnits = alignPinyin(text, pinyinText);
  let pinyinIndex = 0;

  const tokens = segmentText(text).map((token) => {
    const syllableCount = countChineseCharacters(token);

    if (!syllableCount) {
      return lookupWordWithPinyin(token, null);
    }

    const expectedPinyin = pinyinUnits
      .slice(pinyinIndex, pinyinIndex + syllableCount)
      .join(" ");

    pinyinIndex += syllableCount;

    return lookupWordWithPinyin(token, expectedPinyin || null);
  });

  tokenizedSectionCache.set(cacheKey, tokens);
  return tokens;
}

export function buildReaderStory(story: AppStory): ReaderStory {
  const cacheKey = `${story.id}:${new Date(story.updatedAt).toISOString()}`;
  const cachedStory = readerStoryCache.get(cacheKey);

  if (cachedStory) {
    return cachedStory;
  }

  const readerStory = {
    ...story,
    tokenizedSections: story.sections.map((section) => ({
      ...section,
      tokens: tokenizeChineseTextWithPinyin(section.hanzi, section.pinyin),
    })),
  };
  readerStoryCache.set(cacheKey, readerStory);
  return readerStory;
}
