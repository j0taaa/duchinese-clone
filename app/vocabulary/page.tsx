import { SearchX } from "lucide-react";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { EmptyState, PageContainer, PageHeader } from "@/components/page";
import { VocabularyFilters } from "@/components/vocabulary/vocabulary-filters";
import { SavedWords } from "@/components/vocabulary/saved-words";
import { prisma } from "@/lib/prisma";
import { matchesPinyin } from "@/shared/pinyin";
import { VocabularyGroup } from "@/components/vocabulary/vocabulary-group";
import { getServerSession } from "@/lib/session";
import { getVocabularyReadStatsForUser } from "@/lib/story-service";
import { getVocabularyLevelGroups, mergeVocabularyReadStats } from "@/lib/vocabulary";

type VocabularyPageProps = {
  searchParams?: Promise<{
    level?: string | string[];
    q?: string | string[];
  }>;
};

export default async function VocabularyPage({ searchParams }: VocabularyPageProps) {
  const [params, session] = await Promise.all([searchParams, getServerSession()]);
  const baseLevels = getVocabularyLevelGroups();
  const selectedLevel = baseLevels.find((level) => level.key === params?.level)?.key ?? "all";
  const query = (Array.isArray(params?.q) ? params.q[0] : params?.q)?.trim() ?? "";
  const normalizedQuery = query.toLowerCase();
  const [stats, cards, total] = session ? await Promise.all([
    getVocabularyReadStatsForUser(session.user.id),
    prisma.savedWord.findMany({
      where: { userId: session.user.id },
      orderBy: [{ dueAt: "asc" }, { id: "asc" }],
      select: { id: true, word: true, pinyin: true, definition: true, sentence: true, dueAt: true },
      take: 20,
    }),
    prisma.savedWord.count({ where: { userId: session.user.id } }),
  ]) : [null, [], 0] as const;
  const levels = stats ? mergeVocabularyReadStats(baseLevels, stats) : baseLevels;

  const allCharacters = new Set<string>();
  const readCharacters = new Set<string>();
  for (const level of levels) {
    for (const entry of level.characters) {
      allCharacters.add(entry.hanzi);
      if (entry.readCount > 0) readCharacters.add(entry.hanzi);
    }
  }

  const visibleLevels = levels
    .filter((level) => selectedLevel === "all" || level.key === selectedLevel)
    .map((level) => ({
      ...level,
      characters: normalizedQuery
        ? level.characters.filter(({ hanzi, pinyin, definition }) =>
            matchesPinyin(pinyin, normalizedQuery) || [hanzi, definition].some((value) => value?.toLowerCase().includes(normalizedQuery)),
          )
        : level.characters,
    }))
    .filter((level) => level.characters.length > 0);

  return (
    <main className="flex-1">
      <AppHeader active="vocabulary" />
      <PageContainer>
        <PageHeader
          title="Vocabulary"
          description="Browse HSK characters by level or look up a reading or meaning."
          actions={
            <p className="rounded-full bg-muted px-4 py-2 text-sm tabular-nums text-ink-soft">
              {session ? (
                <>
                  <span className="font-semibold text-foreground">{readCharacters.size.toLocaleString()}</span>
                  {" of "}{allCharacters.size.toLocaleString()} characters read
                </>
              ) : (
                <>{allCharacters.size.toLocaleString()} characters across {levels.length} levels</>
              )}
            </p>
          }
        />

        {session ? <SavedWords cards={[...cards]} now={new Date().getTime()} total={total} /> : null}

        <VocabularyFilters
          options={[
            { value: "all", label: "All levels" },
            ...levels.map((level) => ({ value: level.key, label: level.title })),
          ]}
          selectedLevel={selectedLevel}
          query={query}
        />

        <div className="flex flex-col gap-12 pb-8">
          {visibleLevels.map((level) => (
            <VocabularyGroup
              key={JSON.stringify([level.key, selectedLevel, query])}
              level={level}
              signedIn={Boolean(session)}
              initialCount={selectedLevel === "all" ? 12 : 24}
            />
          ))}
          {visibleLevels.length === 0 ? (
            <EmptyState
              icon={<SearchX aria-hidden="true" />}
              title="No matching characters"
              description="Try a different search or HSK level."
              action={
                <Link
                  href="/vocabulary"
                  prefetch={false}
                  className="inline-flex h-9 items-center rounded-full border border-border bg-surface px-4 text-sm font-medium hover:bg-muted"
                >
                  Clear filters
                </Link>
              }
            />
          ) : null}
        </div>
      </PageContainer>
    </main>
  );
}
