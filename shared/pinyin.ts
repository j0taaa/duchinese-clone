function numberedSyllableToMarked(syllable: string) {
  const match = syllable.match(/^([A-Za-züÜvV:]+)([1-5])$/);

  if (!match) {
    return syllable;
  }

  const [, rawBase, toneNumber] = match;
  let base = rawBase;

  if (toneNumber === "5") {
    return base
      .replace(/u:/gi, "ü")
      .replace(/v/gi, (char) => (char === "V" ? "Ü" : "ü"));
  }

  base = base
    .replace(/u:/gi, "ü")
    .replace(/v/gi, (char) => (char === "V" ? "Ü" : "ü"));

  const lower = base.toLowerCase();
  let targetIndex = -1;

  if (lower.includes("a")) {
    targetIndex = lower.indexOf("a");
  } else if (lower.includes("e")) {
    targetIndex = lower.indexOf("e");
  } else if (lower.includes("ou")) {
    targetIndex = lower.indexOf("o");
  } else {
    for (let i = base.length - 1; i >= 0; i -= 1) {
      if ("aeiouüAEIOUÜ".includes(base[i])) {
        targetIndex = i;
        break;
      }
    }
  }

  if (targetIndex === -1) {
    return base;
  }

  const toneMap: Record<string, string[]> = {
    a: ["a", "ā", "á", "ǎ", "à"],
    e: ["e", "ē", "é", "ě", "è"],
    i: ["i", "ī", "í", "ǐ", "ì"],
    o: ["o", "ō", "ó", "ǒ", "ò"],
    u: ["u", "ū", "ú", "ǔ", "ù"],
    ü: ["ü", "ǖ", "ǘ", "ǚ", "ǜ"],
    A: ["A", "Ā", "Á", "Ǎ", "À"],
    E: ["E", "Ē", "É", "Ě", "È"],
    I: ["I", "Ī", "Í", "Ǐ", "Ì"],
    O: ["O", "Ō", "Ó", "Ǒ", "Ò"],
    U: ["U", "Ū", "Ú", "Ǔ", "Ù"],
    Ü: ["Ü", "Ǖ", "Ǘ", "Ǚ", "Ǜ"],
  };

  const vowel = base[targetIndex];
  const replacement = toneMap[vowel]?.[Number(toneNumber)] ?? vowel;

  return `${base.slice(0, targetIndex)}${replacement}${base.slice(targetIndex + 1)}`;
}

export function numberedPinyinToMarked(pinyin: string | null) {
  if (!pinyin) return null;
  return pinyin.normalize("NFC").replace(/u:/gi, "ü").replace(/v/gi, "ü")
    .replace(/[a-zü]+[1-5]/gi, numberedSyllableToMarked);
}

export function stripToneMarks(pinyin: string) {
  // Retain the diaeresis. Lü and lu are different syllables.
  return pinyin.normalize("NFD").replace(/[\u0300\u0301\u0304\u030c]/gu, "").normalize("NFC");
}

export function matchesPinyin(pinyin: string | null, query: string) {
  if (!pinyin) return false;
  const needle = numberedPinyinToMarked(query.trim().toLowerCase()) ?? "";
  const haystack = numberedPinyinToMarked(pinyin.toLowerCase()) ?? "";
  return needle.length > 0 && (haystack.includes(needle)
    || (stripToneMarks(needle) === needle && stripToneMarks(haystack).includes(needle)));
}
