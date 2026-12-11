import type { HskLevel } from "@/lib/stories";
import { cn } from "@/lib/utils";

const tone: Record<HskLevel, string> = {
  "1": "bg-hsk-1/10 text-hsk-1 ring-hsk-1/20",
  "2": "bg-hsk-2/10 text-hsk-2 ring-hsk-2/20",
  "3": "bg-hsk-3/10 text-hsk-3 ring-hsk-3/20",
  "4": "bg-hsk-4/10 text-hsk-4 ring-hsk-4/20",
  "5": "bg-hsk-5/10 text-hsk-5 ring-hsk-5/20",
  "6": "bg-hsk-6/10 text-hsk-6 ring-hsk-6/20",
};

/** Small colored HSK level tag. `label` overrides the default "HSK n" text (e.g. "HSK 2–3"). */
export function HskBadge({
  level,
  label,
  className,
}: {
  level: HskLevel;
  label?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center rounded-full px-2 text-[0.7rem] font-semibold tracking-wide ring-1 ring-inset",
        tone[level],
        className,
      )}
    >
      {label ?? `HSK ${level}`}
    </span>
  );
}
