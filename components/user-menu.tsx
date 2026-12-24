import Link from "next/link";

import { cn } from "@/lib/utils";

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function UserMenu({ name, active = false }: { name: string; active?: boolean }) {
  return (
    <Link
      href="/profile"
      prefetch={false}
      aria-label={`Profile: ${name}`}
      className={cn(
        "inline-flex h-9 items-center gap-2 rounded-full pl-1 pr-1 transition-colors hover:bg-muted sm:max-md:pr-3 xl:pr-3",
        active && "bg-muted",
      )}
    >
      <span className="inline-flex size-7 items-center justify-center rounded-full bg-accent text-xs font-semibold text-accent-foreground">
        {initials(name)}
      </span>
      <span className="hidden max-w-[8rem] truncate text-sm font-medium sm:max-md:inline xl:inline">{name}</span>
    </Link>
  );
}
