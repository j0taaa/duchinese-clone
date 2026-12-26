import type { DefinitionEntry } from "hanzi";
import { loadCCEDICT } from "hanzi/lib/data/index.js";

// Use the same CC-CEDICT as hanzi 2.1.5. Reading doesn't use its character
// decomposition, phonetic regularity or frequency databases.
function indexDictionary() {
  const source = loadCCEDICT();
  const simplified = new Map<string, number[]>();
  const traditional = new Map<string, number[]>();
  const longest = new Uint16Array(65536);

  function add(index: Map<string, number[]>, word: string, offsets: number[]) {
    const previous = index.get(word);
    if (previous) previous.push(...offsets);
    else index.set(word, offsets);
    const first = word.charCodeAt(0);
    longest[first] = Math.max(longest[first], word.length);
  }

  // Consecutive readings of a headword form one group. Like hanzi, share
  // that group between new simplified and traditional keys. Later variants
  // append to existing groups, which affects the order of tied readings.
  for (let i = 0; i < source.length;) {
    if (source[i] === "#" || source[i] === "\n") {
      const next = source.indexOf("\n", i);
      if (next < 0) break;
      i = next + 1;
      continue;
    }
    const space = source.indexOf(" ", i);
    const end = source.indexOf(" ", space + 1);
    if (space < i || end < space || source[end + 1] !== "[") throw Error("Invalid CC-CEDICT entry");
    const key = source.slice(i, end + 1);
    const offsets = [i];
    let next = source.indexOf("\n", i) + 1;
    while (next && source.startsWith(key, next)) {
      offsets.push(next);
      next = source.indexOf("\n", next) + 1;
    }
    add(simplified, source.slice(space + 1, end), offsets);
    add(traditional, source.slice(i, space), offsets);
    if (!next) break;
    i = next;
  }

  function entry(offset: number): DefinitionEntry {
    const end = source.indexOf("\n", offset);
    const line = source.slice(offset, end < 0 ? undefined : end);
    const [traditional, simplified] = line.split(" ", 2);
    return {
      traditional, simplified,
      pinyin: line.slice(line.indexOf("[") + 1, line.indexOf("]")),
      definition: line.slice(line.indexOf("/") + 1, line.lastIndexOf("/")),
    };
  }

  function definitionLookup(word: string) {
    return (simplified.get(word) ?? traditional.get(word))?.map(entry);
  }

  function longestMatch(text: string, start: number) {
    const limit = Math.min(text.length, start + longest[text.charCodeAt(start)]);
    for (let end = limit; end > start + 1; end--) {
      const word = text.slice(start, end);
      if (simplified.has(word) || traditional.has(word)) return word;
    }
    return text[start];
  }

  return { definitionLookup, longestMatch };
}

// Instrumentation, pages and API routes can live in separate Next bundles.
const runtime = globalThis as typeof globalThis & { readerDictionary?: ReturnType<typeof indexDictionary> };

export function ensureDictionary() {
  return runtime.readerDictionary ??= indexDictionary();
}
