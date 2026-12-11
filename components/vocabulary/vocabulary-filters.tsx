"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef } from "react";

import { FilterPills } from "@/components/page";

export function VocabularyFilters({
  options,
  selectedLevel,
  query,
}: {
  options: { value: string; label: string }[];
  selectedLevel: string;
  query: string;
}) {
  const router = useRouter();
  const searchRef = useRef<HTMLInputElement>(null);

  function changeLevel(level: string) {
    const params = new URLSearchParams();
    const search = searchRef.current?.value.trim() ?? query;
    if (level !== "all") params.set("level", level);
    if (search) params.set("q", search);
    const suffix = params.toString();
    router.push(suffix ? `/vocabulary?${suffix}` : "/vocabulary");
  }

  return (
    <div className="sticky top-14 z-30 -mx-4 mb-8 border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 md:top-16">
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-center">
        <form action="/vocabulary" role="search" className="flex min-w-0 shrink-0 gap-2 lg:w-80">
          <label className="relative block min-w-0 flex-1">
            <span className="sr-only">Search characters by hanzi, pinyin, or meaning</span>
            <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              key={query}
              ref={searchRef}
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Hanzi, pinyin, or meaning"
              className="h-10 w-full rounded-full border border-input bg-surface pl-10 pr-3 text-sm outline-none placeholder:text-muted-foreground focus:border-ring focus:ring-4 focus:ring-ring/20"
            />
          </label>
          {selectedLevel !== "all" ? <input type="hidden" name="level" value={selectedLevel} /> : null}
          <button
            type="submit"
            className="h-10 rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-muted"
          >
            Search
          </button>
        </form>
        <FilterPills
          options={options}
          value={selectedLevel}
          onChange={changeLevel}
          label="HSK level"
          className="min-w-0 py-1 [&_button]:h-9"
        />
      </div>
    </div>
  );
}
