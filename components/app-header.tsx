import Link from "next/link";
import { BookOpenText, Coins, Infinity as InfinityIcon, LibraryBig, Sparkles } from "lucide-react";

import { NavLinks, type NavItem } from "@/components/app-nav";
import { ThemeToggle } from "@/components/theme-toggle";
import { UserMenu } from "@/components/user-menu";
import { getCoinBalance } from "@/lib/coins";
import { getServerSession } from "@/lib/session";

export type AppSection =
  | "library"
  | "vocabulary"
  | "my-library"
  | "generate"
  | "profile"
  | "auth"
  | "infinite"
  | "coins";

type AppHeaderProps = {
  active: AppSection;
  /** Show the fixed bottom tab bar on small screens (disable on immersive pages like the reader). */
  mobileTabs?: boolean;
};

export function BrandMark({ className = "" }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={`inline-flex size-8 items-center justify-center rounded-[0.6rem] bg-primary font-reading text-[1.05rem] font-semibold leading-none text-primary-foreground shadow-[inset_0_-2px_0_oklch(0_0_0/0.15)] ${className}`}
    >
      汉
    </span>
  );
}

export async function AppHeader({ active, mobileTabs = true }: AppHeaderProps) {
  const session = await getServerSession();
  const balance = session ? await getCoinBalance(session.user.id) : null;

  const navItems: NavItem[] = [
    { href: "/", label: "Library", key: "library", icon: <LibraryBig /> },
    { href: "/infinite", label: "Infinite", key: "infinite", icon: <InfinityIcon /> },
    {
      href: "/vocabulary",
      label: "Vocabulary",
      key: "vocabulary",
      icon: <span className="font-reading text-[1.05em] font-semibold leading-none">字</span>,
    },
    ...(session
      ? [
          { href: "/my-library", label: "My stories", key: "my-library", icon: <BookOpenText /> },
          { href: "/generate", label: "Generate", key: "generate", icon: <Sparkles /> },
        ]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/70 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
        <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-2 px-4 sm:px-6 lg:gap-4 md:h-16">
          <Link
            href="/"
            aria-label="HanziLane home"
            prefetch={false}
            className="flex min-h-9 items-center shrink-0 gap-2.5 rounded-lg pr-1 text-[1.05rem] font-semibold tracking-tight"
          >
            <BrandMark />
            <span className="md:hidden lg:inline">HanziLane</span>
          </Link>

          <nav aria-label="Main" className="hidden flex-1 justify-center md:flex">
            <NavLinks items={navItems} active={active} variant="top" />
          </nav>

          <div className="ml-auto flex items-center gap-1.5 md:ml-0">
            {balance !== null ? (
              <Link
                href="/coins"
                prefetch={false}
                aria-current={active === "coins" ? "page" : undefined}
                aria-label={`${balance.toLocaleString()} coins. Buy coins`}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-accent px-3 text-sm font-medium tabular-nums text-accent-foreground hover:bg-primary/15"
              >
                <Coins aria-hidden="true" className="size-4 shrink-0" />
                {balance.toLocaleString()}
              </Link>
            ) : null}
            <ThemeToggle />
            {session ? (
              <UserMenu name={session.user.name} active={active === "profile"} />
            ) : (
              <div className="flex items-center gap-1">
                <Link
                  href="/sign-in"
                  prefetch={false}
                  className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-muted hover:text-foreground"
                >
                  Sign in
                </Link>
                <Link
                  href="/sign-up"
                  prefetch={false}
                  className="hidden h-9 items-center rounded-full bg-foreground px-4 text-sm font-medium text-background transition-opacity hover:opacity-90 sm:inline-flex"
                >
                  Get started
                </Link>
              </div>
            )}
          </div>
        </div>
      </header>

      {mobileTabs ? (
        <nav
          aria-label="Main"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/85 backdrop-blur-xl md:hidden"
        >
          <NavLinks items={navItems} active={active} variant="tabs" />
        </nav>
      ) : null}
    </>
  );
}
