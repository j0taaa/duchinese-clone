"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CatalogFilters } from "@/components/catalog-filters";

export function VocabularyFilters({ options, selectedLevel, query }: {
  options: { value: string; label: string }[];
  selectedLevel: string;
  query: string;
}) {
  const router = useRouter();
  const [text, setText] = useState(query);
  const [pending, startTransition] = useTransition();

  function search(level: string) {
    const params = new URLSearchParams();
    if (level !== "all") params.set("level", level);
    if (text.trim()) params.set("q", text.trim());
    startTransition(() => router.push(params.size ? "/vocabulary?" + params : "/vocabulary"));
  }

  return (
    <CatalogFilters label="Search characters by hanzi, pinyin, or meaning" placeholder="Hanzi, pinyin, or meaning"
      query={text} onQuery={setText} pending={pending} onSearch={() => search(selectedLevel)}
      options={options} value={selectedLevel} onLevel={search} />
  );
}
