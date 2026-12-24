import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function ToolbarToggle({
  icon,
  label,
  active,
  onClick,
  disabled = false,
  opensDialog = false,
}: {
  icon: ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  opensDialog?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-haspopup={opensDialog ? "dialog" : undefined}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-9 min-w-9 touch-manipulation items-center justify-center gap-1 rounded-full px-1.5 text-xs min-[370px]:px-2 font-medium transition-colors disabled:opacity-50 sm:gap-1.5 sm:px-3 sm:text-sm [&_svg]:size-3.5 sm:[&_svg]:size-4",
        active ? "bg-accent text-accent-foreground hover:bg-accent/80" : "text-muted-foreground hover:bg-muted hover:text-foreground",
      )}
    >
      <span aria-hidden="true" className="hidden min-[370px]:inline-flex">{icon}</span>
      {label}
    </button>
  );
}
