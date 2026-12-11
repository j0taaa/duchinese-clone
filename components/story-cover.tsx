import { getStoryArtwork } from "@/lib/story-art";
import { cn } from "@/lib/utils";

/** Soft generated cover with the story's emoji and a large watermark hanzi from its title. */
export function StoryCover({
  seed,
  emoji,
  title,
  className,
  children,
}: {
  seed: string;
  emoji?: string | null;
  title: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const art = getStoryArtwork(seed);
  const glyph = Array.from(title.replace(/[^㐀-鿿]/g, ""))[0] ?? "读";

  return (
    <div
      className={cn("relative isolate overflow-hidden dark:brightness-[0.82] dark:saturate-[0.9]", className)}
      style={{ backgroundImage: art.surface }}
    >
      <div className="absolute inset-0 -z-10" style={{ backgroundImage: art.glow }} />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[0.18em] -right-[0.06em] -z-10 select-none font-reading text-[7rem] font-bold leading-none opacity-[0.16]"
        style={{ color: art.ink }}
      >
        {glyph}
      </span>
      {emoji ? (
        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[2.1rem] leading-none tracking-[0.08em] drop-shadow-sm">
          {emoji}
        </span>
      ) : null}
      {children}
    </div>
  );
}
