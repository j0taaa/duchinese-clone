import { ensureDictionary } from "@/lib/reader-dictionary";

export { ensureDictionary };

// Match only within the BMP runs supported by the dictionary. Preserve
// punctuation, Latin text and supplementary characters as whole code points.
export function segmentText(text: string): string[] {
  const dictionary = ensureDictionary();
  const tokens: string[] = [];
  for (const [run] of text.matchAll(/[\u3400-\u9fff\uf900-\ufaff]+|[^\u3400-\u9fff\uf900-\ufaff]+/gu)) {
    if (!/^[\u3400-\u9fff\uf900-\ufaff]/u.test(run)) {
      for (const character of run) tokens.push(character);
      continue;
    }
    let start = 0;
    while (start < run.length) {
      const token = dictionary.longestMatch(run, start);
      tokens.push(token);
      start += token.length;
    }
  }
  return tokens;
}
