import type { DictionaryToken } from "@/lib/dictionary";
import { cn } from "@/lib/utils";

export type ReaderWord = {
  token: DictionaryToken;
  position: string;
};

export type ReaderTokenHandlers = {
  activeWord: ReaderWord | null;
  selectedWord: ReaderWord | null;
  onPreviewWord: (word: ReaderWord | null) => void;
  onSelectWord: (word: ReaderWord) => void;
};

export function ReaderTokenLine({
  tokens,
  sectionIndex,
  tokenStart = 0,
  largeText = false,
  extraSpacing = false,
  showPinyin,
  showCharacters,
  handlers,
}: {
  tokens: DictionaryToken[];
  sectionIndex: number;
  tokenStart?: number;
  largeText?: boolean;
  extraSpacing?: boolean;
  showPinyin: boolean;
  showCharacters: boolean;
  handlers: ReaderTokenHandlers;
}) {
  if (!showPinyin && !showCharacters) return null;

  // Inline buttons are atomic line boxes. Group trailing punctuation with
  // the word while preserving each original token index for saved words.
  const groups: { token: DictionaryToken; index: number; suffix: string }[] = [];
  tokens.forEach((token, index) => {
    const previous = groups.at(-1);
    if (showCharacters && previous && !token.interactive && /^[，。！？；：、…）》】」』”’.,!?;:]+$/u.test(token.text)) {
      previous.suffix += token.text;
    } else {
      groups.push({ token, index, suffix: "" });
    }
  });

  return (
    <p lang="zh-Hans" className={cn("font-reading", largeText ? "text-4xl sm:text-5xl" : "text-2xl sm:text-3xl", extraSpacing ? "leading-[2.6]" : "leading-loose")}>
      {groups.map(({ token, index, suffix }) => {
        const pinyin = showPinyin ? token.pinyin : null;
        if (!showCharacters && !pinyin) return null;

        const text = pinyin && showCharacters ? (
          <ruby>
            {token.text}
            <rt lang="zh-Latn-pinyin" className={cn("font-sans leading-tight text-muted-foreground", largeText ? "text-base" : "text-xs sm:text-sm")}>{pinyin}</rt>
          </ruby>
        ) : showCharacters ? token.text : (
          <span lang="zh-Latn-pinyin" className="font-sans text-base leading-normal sm:text-lg">{pinyin}</span>
        );

        const position = `${sectionIndex}:${tokenStart + index}`;

        const word = token.interactive ? (
          <button
            key={index}
            type="button"
            data-token-button="true"
            aria-pressed={handlers.selectedWord?.position === position}
            onPointerEnter={(event) => {
              if (event.pointerType === "mouse") handlers.onPreviewWord({ token, position });
            }}
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse") handlers.onPreviewWord(null);
            }}
            onClick={() => handlers.onSelectWord({ token, position })}
            className={cn(
              "inline-block min-h-9 min-w-9 max-w-full touch-manipulation rounded-md px-0.5 align-baseline wrap-anywhere transition-colors hover:bg-accent/70 focus-visible:bg-accent/70",
              !showCharacters && "mx-0.5 px-1.5",
              handlers.activeWord?.position === position && "bg-accent text-accent-foreground",
            )}
          >
            {text}
          </button>
        ) : (
          <span key={index} className="wrap-anywhere">{text}</span>
        );
        return suffix ? <span key={index} className="inline-block max-w-full">{word}{suffix}</span> : word;
      })}
    </p>
  );
}
