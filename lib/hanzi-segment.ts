import Hanzi from "hanzi";

// Next can load the page, API and instrumentation in separate bundles.
// The external dictionary itself is shared across those bundles.
const runtime = globalThis as typeof globalThis & { hanziReady?: WeakSet<object> };
const ready = runtime.hanziReady ??= new WeakSet<object>();

export function ensureDictionary() {
  if (!ready.has(Hanzi)) {
    Hanzi.start();
    ready.add(Hanzi);
  }
}

/**
 * Hanzi's longest-prefix matcher tries every prefix of the remaining input.
 * Bound that work, retaining lookahead so words can cross a window boundary.
 * Keep punctuation, Latin text and supplementary characters intact.
 */
export function segmentText(text: string): string[] {
  ensureDictionary();
  const tokens: string[] = [];
  for (const [run] of text.matchAll(/[\u3400-\u9fff\uf900-\ufaff]+|[^\u3400-\u9fff\uf900-\ufaff]+/gu)) {
    if (!/^[\u3400-\u9fff\uf900-\ufaff]/u.test(run)) {
      for (const character of run) tokens.push(character);
      continue;
    }
    let start = 0;
    while (start < run.length) {
      const end = Math.min(start + 96, run.length);
      const until = end === run.length ? end : end - 16;
      const part = run.slice(start, end);
      const segments = Hanzi.segment(part);
      if (!segments.length || segments.join("") !== part) {
        tokens.push(...Array.from(part));
        start = end;
        continue;
      }
      for (const token of segments) {
        tokens.push(token);
        start += token.length;
        if (start >= until) break;
      }
    }
  }
  return tokens;
}
