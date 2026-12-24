import Link from "next/link";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export type NavItem = {
  href: string;
  label: string;
  key: string;
  icon: ReactNode;
};

export function NavLinks({
  items,
  active,
  variant,
}: {
  items: NavItem[];
  active: string;
  variant: "top" | "tabs";
}) {
  if (variant === "tabs") {
    return (
      <ul className="mx-auto flex h-16 max-w-md items-stretch justify-around px-2">
        {items.map((item) => {
          const isActive = item.key === active;
          return (
            <li key={item.key} className="flex min-w-0 flex-1">
              <Link
                href={item.href}
                prefetch={false}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex min-w-0 flex-1 flex-col items-center justify-center gap-1 text-[clamp(0.61rem,2.9vw,0.72rem)] font-medium transition-colors [&_svg]:size-5",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <span aria-hidden="true"
                  className={cn(
                    "flex h-7 w-12 items-center justify-center rounded-full text-base transition-colors",
                    isActive && "bg-accent",
                  )}
                >
                  {item.icon}
                </span>
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <ul className="flex items-center gap-1">
      {items.map((item) => {
        const isActive = item.key === active;
        return (
          <li key={item.key}>
            <Link
              href={item.href}
              prefetch={false}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-full px-2 text-sm lg:px-3.5 font-medium transition-all [&_svg]:size-4",
                isActive
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <span aria-hidden="true" className={cn("inline-flex", isActive && "text-primary")}>{item.icon}</span>
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
