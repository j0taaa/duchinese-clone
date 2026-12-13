import type { ReaderStory } from "@/lib/dictionary";

function escape(value: string) {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Self-contained public lesson. No remote assets, scripts, session data or reader history. */
export function offlineLesson(story: ReaderStory) {
  if (story.visibility === "private_user") throw new Error("Only public lessons can be downloaded.");
  const sections = story.tokenizedSections.map((section, index) => {
    const definitions: string[] = [];
    const text = section.tokens.map((token) => {
      const word = escape(token.text);
      if (!token.pinyin) return word;
      const pinyin = escape(token.pinyin);
      if (!token.definition) return `<ruby>${word}<rt>${pinyin}</rt></ruby>`;
      const id = `term-${index}-${definitions.length}`;
      definitions.push(`<dt id="${id}"><a href="#${id}-text" lang="zh-Hans">${word}</a> · ${pinyin}</dt><dd>${escape(token.definition)}</dd>`);
      return `<a href="#${id}" id="${id}-text"><ruby>${word}<rt>${pinyin}</rt></ruby></a>`;
    }).join("");
    return `<section><p lang="zh-Hans">${text}</p>
      <details><summary>English translation</summary><p>${escape(section.english)}</p></details>
      <dl>${definitions.join("")}</dl></section>`;
  });
  return `<!doctype html><html lang="en"><head><meta charset="utf-8">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escape(story.titleTranslation)} · HanziLane</title>
    <style>html{color-scheme:light dark}body{margin:auto;padding:1rem;max-width:42rem;font:1rem/1.65 system-ui;overflow-wrap:anywhere}
    p[lang]{font:1.75rem/2.6 serif}rt{font:0.9rem sans-serif}a{color:inherit;text-decoration:none}dt,summary{font-weight:600}
    dt{margin-top:.8rem}dd{margin:0}:target,summary:hover{background:Mark;color:MarkText}section{border-top:1px solid;padding-bottom:1rem}</style>
    </head><body><header>HanziLane · HSK ${escape(story.hskLevel)}<h1 lang="zh-Hans">${escape(story.title)}</h1>
    <p>${escape(story.titleTranslation)}</p><p>Choose a word to jump to its definition. Select it again to return.</p></header>
    ${sections.join("")}</body></html>`;
}
