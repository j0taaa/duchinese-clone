import { cn } from "@/lib/utils";

/** The same 田字格 practice square follows a title from the catalog into the reader. */
export function StoryCover({ title, className }: { title: string; className?: string }) {
  const glyph = title.match(/\p{Script=Han}/u)?.[0] ?? "读";
  return (
    <span aria-hidden="true" lang="zh-Hans" className={cn(
      "story-mark relative inline-grid size-12 shrink-0 place-items-center overflow-hidden rounded-lg border border-primary/20 bg-accent/65 font-reading text-[1.75rem] font-semibold leading-none text-accent-foreground",
      className,
    )}>
      <svg className="absolute inset-0 size-full text-primary/25" viewBox="0 0 48 48" fill="none">
        <path d="M0 24H48M24 0V48" stroke="currentColor" strokeDasharray="2 2" />
      </svg>
      <span className="relative -translate-y-[0.06em]">{glyph}</span>
    </span>
  );
}
