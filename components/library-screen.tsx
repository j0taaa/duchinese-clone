"use client";

import { ArrowRight, SearchX } from "lucide-react";
import Link from "next/link";
import { useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";

import { EmptyState, PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { CatalogFilters } from "@/components/catalog-filters";
import { SeriesCard } from "@/components/series-card";
import { StoryCard } from "@/components/story-card";
import { partitionStoriesIntoSeriesAndStandalone, type AppSeries } from "@/lib/series";
import { type StorySummary, getHskLabel, hskLevelValues } from "@/lib/stories";
const filterOptions = ["all", ...hskLevelValues] as const;

export function LibraryScreen({
  publicStories,
  filters, next, resume,
  publicSeries,
  latestUserStories,
  readStoryIds,
  signedIn,
  storyViewCounts,
}: {
  filters: { q: string; level?: (typeof hskLevelValues)[number]; after: string };
  next?: string;
  resume: ReactNode;
  publicStories: StorySummary[];
  publicSeries: AppSeries<StorySummary>[];
  latestUserStories: StorySummary[];
  readStoryIds: string[];
  signedIn: boolean;
  storyViewCounts?: Map<string, number>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [query, setQuery] = useState(filters.q);
  const filter = filters.level ?? "all";
  function href(q: string, level: string, after?: string) {
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (level !== "all") params.set("hsk", level);
    if (after) params.set("after", after);
    return params.size ? "/library?" + params : "/library";
  }
  function search(q: string, level: string) {
    startTransition(() => router.push(href(q, level)));
  }
  const { series: filteredLatestUserSeries, standalone: filteredLatestStandalone } =
    partitionStoriesIntoSeriesAndStandalone(latestUserStories);
  const showLatestUserSection = signedIn && latestUserStories.length > 0;
  const filteredStories = publicStories;
  const filteredSeries = publicSeries;

  const starterStories = filteredStories.filter((story) => story.isSeeded);
  const communityStories = filteredStories.filter((story) => !story.isSeeded);

  const filterPillOptions = filterOptions.map((option) => ({
    value: option,
    label: option === "all" ? "All levels" : getHskLabel(option),
  }));
  const nothingMatches =
    !filteredSeries.length && !filteredStories.length && !showLatestUserSection;

  return (
    <PageContainer>
      <PageHeader title="Library" />
      {resume}
      <CatalogFilters label="Search the library" placeholder="Search stories" query={query}
        pending={pending} onQuery={setQuery} onSearch={() => search(query, filter)}
        options={filterPillOptions} value={filter} onLevel={level => search(query, level)} />

      <div className="flex flex-col gap-8 pb-12">
        {showLatestUserSection ? (
          <>
            {filteredLatestUserSeries.length ? (
              <SeriesSection
                title="Your series"
                description="Multi-part lessons you generated."
                series={filteredLatestUserSeries}
                readStoryIds={readStoryIds}
                storyViewCounts={storyViewCounts}
              />
            ) : null}
            {filteredLatestStandalone.length ? (
              <LibrarySection
                title="Your latest stories"
                description="Fresh lessons generated on your account."
                stories={filteredLatestStandalone}
                readStoryIds={readStoryIds}
                storyViewCounts={storyViewCounts}
                action={
                  <Link
                    href="/my-library"
                    prefetch={false}
                    className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
                  >
                    See all <ArrowRight className="size-4" />
                  </Link>
                }
              />
            ) : null}
          </>
        ) : null}

        {filteredSeries.length ? (
          <SeriesSection
            title="Series"
            description="Short collections that follow the same characters and theme."
            series={filteredSeries}
            readStoryIds={readStoryIds}
            storyViewCounts={storyViewCounts}
          />
        ) : null}

        {starterStories.length ? (
          <LibrarySection
            title="Starter stories"
            stories={starterStories}
            readStoryIds={readStoryIds}
            storyViewCounts={storyViewCounts}
          />
        ) : null}

        {communityStories.length ? (
          <LibrarySection
            title="From the community"
            stories={communityStories}
            readStoryIds={readStoryIds}
            storyViewCounts={storyViewCounts}
          />
        ) : null}

        {next || filters.after ? (
          <nav className="flex justify-between gap-4 text-sm font-medium text-primary" aria-label="Library pages">
            {filters.after ? <Link className="py-3" href={href(filters.q, filter)}>First page</Link> : null}
            {next ? <Link className="ml-auto py-3" href={href(filters.q, filter, next)}>More lessons →</Link> : null}
          </nav>
        ) : null}

        {nothingMatches ? (
          <EmptyState
            icon={<SearchX />}
            title="Nothing matches"
            description="Try a different search or level."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  search("", "all");
                }}
                className="text-sm font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            }
          />
        ) : null}

      </div>
    </PageContainer>
  );
}

function SeriesSection({
  title,
  description,
  series,
  readStoryIds,
  storyViewCounts,
}: {
  title: string;
  description?: string;
  series: AppSeries<StorySummary>[];
  readStoryIds: string[];
  storyViewCounts?: Map<string, number>;
}) {
  const readSet = new Set(readStoryIds);
  return (
    <section>
      <SectionHeader title={title} description={description} />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {series.map((entry) => {
          const totalViews = entry.stories.reduce(
            (sum, story) => sum + (storyViewCounts?.get(story.id) ?? 0),
            0,
          );
          return (
            <SeriesCard
              key={entry.slug}
              series={entry}
              readCount={entry.stories.filter((story) => readSet.has(story.id)).length}
              totalViews={totalViews}
            />
          );
        })}
      </div>
    </section>
  );
}

function LibrarySection({
  title,
  description,
  stories,
  readStoryIds,
  storyViewCounts,
  action,
}: {
  title: string;
  description?: string;
  stories: StorySummary[];
  readStoryIds: string[];
  storyViewCounts?: Map<string, number>;
  action?: React.ReactNode;
}) {
  const readSet = new Set(readStoryIds);
  return (
    <section>
      <SectionHeader title={title} description={description} action={action} />
      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {stories.map((story) => (
          <StoryCard
            key={story.id}
            story={story}
            isRead={readSet.has(story.id)}
            viewCount={storyViewCounts?.get(story.id)}
          />
        ))}
      </div>
    </section>
  );
}
