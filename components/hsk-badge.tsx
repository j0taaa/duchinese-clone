import type { HskLevel } from "@/lib/stories";
import { cn } from "@/lib/utils";

export function HskBadge({ level, label, className }: { level: HskLevel; label?: string; className?: string }) {
  return (
    <span className={cn("inline-flex h-6 shrink-0 items-center rounded-full bg-muted px-2.5 text-xs font-medium text-ink-soft", className)}>
      {label ?? `HSK ${level}`}
    </span>
  );
}
