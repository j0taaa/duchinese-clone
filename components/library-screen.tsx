"use client";

import { ArrowRight, Search, SearchX } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { EmptyState, FilterPills, PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { SeriesCard } from "@/components/series-card";
import { StoryCard } from "@/components/story-card";
import { partitionStoriesIntoSeriesAndStandalone, type AppSeries } from "@/lib/series";
import { type StorySummary, getHskLabel, hskLevelValues } from "@/lib/stories";
import {
  filterSeriesByQueryAndHsk,
  filterStoriesByQueryAndHsk,
} from "@/shared/content-utils";

const filterOptions = ["all", ...hskLevelValues] as const;

export function filterStoriesByLibraryControls(input: {
  stories: StorySummary[];
  filter: (typeof filterOptions)[number];
  query: string;
}) {
  return filterStoriesByQueryAndHsk(input.stories, input.query, input.filter);
}

export function LibraryScreen({
  publicStories,
  publicSeries,
  latestUserStories,
  readStoryIds,
  signedIn,
  storyViewCounts,
}: {
  publicStories: StorySummary[];
  publicSeries: AppSeries<StorySummary>[];
  latestUserStories: StorySummary[];
  readStoryIds: string[];
  signedIn: boolean;
  storyViewCounts?: Map<string, number>;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof filterOptions)[number]>("all");

  const filteredStories = useMemo(() => {
    return filterStoriesByLibraryControls({
      stories: publicStories,
      filter,
      query,
    });
  }, [filter, publicStories, query]);

  const { series: latestUserSeriesRaw, standalone: latestStandaloneRaw } = useMemo(
    () => partitionStoriesIntoSeriesAndStandalone(latestUserStories),
    [latestUserStories],
  );

  const filteredLatestUserSeries = useMemo(() => {
    return filterSeriesByQueryAndHsk(latestUserSeriesRaw, query, filter);
  }, [filter, latestUserSeriesRaw, query]);

  const filteredLatestStandalone = useMemo(() => {
    return filterStoriesByLibraryControls({
      stories: latestStandaloneRaw,
      filter,
      query,
    });
  }, [filter, latestStandaloneRaw, query]);

  const showLatestUserSection =
    signedIn &&
    (filteredLatestUserSeries.length > 0 || filteredLatestStandalone.length > 0);

  const filteredSeries = useMemo(() => {
    return filterSeriesByQueryAndHsk(publicSeries, query, filter);
  }, [filter, publicSeries, query]);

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
      <PageHeader
        eyebrow={<span className="font-reading">读 · Read</span>}
        title="Library"
        description="Graded stories with tap-to-define words, pinyin, and translations. Pick a level and start reading."
      />

      <div className="sticky top-14 z-30 -mx-4 mb-8 border-b border-border/60 bg-background/85 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6 md:top-16">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block lg:w-80">
            <span className="sr-only">Search the library</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search stories…"
              className="h-10 w-full rounded-full border border-input bg-surface pl-10 pr-4 text-sm outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-ring focus:ring-4 focus:ring-ring/20"
            />
          </label>
          <FilterPills
            label="HSK level"
            options={filterPillOptions}
            value={filter}
            onChange={setFilter}
          />
        </div>
      </div>

      <div className="flex flex-col gap-12 pb-16">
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
            description="Free to read, no account needed."
            stories={starterStories}
            readStoryIds={readStoryIds}
            storyViewCounts={storyViewCounts}
          />
        ) : null}

        {communityStories.length ? (
          <LibrarySection
            title="From the community"
            description="Lessons other readers generated and chose to publish."
            stories={communityStories}
            readStoryIds={readStoryIds}
            storyViewCounts={storyViewCounts}
          />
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
                  setFilter("all");
                }}
                className="text-sm font-medium text-primary hover:underline"
              >
                Clear filters
              </button>
            }
          />
        ) : null}

        {!signedIn ? (
          <section className="relative overflow-hidden rounded-3xl border border-border bg-card p-6 shadow-card sm:p-10">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -right-4 -top-10 select-none font-reading text-[12rem] font-bold leading-none text-primary/[0.07]"
            >
              写
            </span>
            <div className="relative max-w-xl space-y-3">
              <h2 className="text-2xl font-semibold tracking-tight">Stories written for your level</h2>
              <p className="text-muted-foreground">
                Create a free account to track the words you know, get vocabulary-aware picks in
                Infinite mode, and generate your own lessons and series with AI.
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  href="/sign-up"
                  prefetch={false}
                  className="inline-flex h-10 items-center rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
                >
                  Create free account
                </Link>
                <Link
                  href="/sign-in"
                  prefetch={false}
                  className="inline-flex h-10 items-center rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  Sign in
                </Link>
              </div>
            </div>
          </section>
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
  description: string;
  series: AppSeries<StorySummary>[];
  readStoryIds: string[];
  storyViewCounts?: Map<string, number>;
}) {
  const readSet = new Set(readStoryIds);
  return (
    <section>
      <SectionHeader title={title} description={description} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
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
  description: string;
  stories: StorySummary[];
  readStoryIds: string[];
  storyViewCounts?: Map<string, number>;
  action?: React.ReactNode;
}) {
  const readSet = new Set(readStoryIds);
  return (
    <section>
      <SectionHeader title={title} description={description} action={action} />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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
