"use client";

import {
  ArrowRight,
  BookOpenText,
  Layers3,
  Loader2,
  RefreshCw,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";

import { useGenerationRequest } from "@/components/use-generation-request";
import { AiTierPicker, canAffordTier, GenerationIssueMessage, type GenerationIssue } from "@/components/ai-tier-picker";
import { StoryCover } from "@/components/story-cover";
import { HskBadge } from "@/components/hsk-badge";
import { EmptyState, SectionHeader } from "@/components/page";
import { Button, buttonVariants } from "@/components/ui/button";
import type { AiTier } from "@/lib/generated/prisma/enums";
import { getHskLabel, hskLevelValues, type AppStory, type HskLevel } from "@/lib/stories";
import { cn } from "@/lib/utils";
import type { GenerationOptions } from "@/shared/ai-tiers";
import { MAX_GENERATION_TOPIC_LENGTH } from "@/shared/generation-limits";

const promptSuggestions = [
  { label: "Study café", prompt: "Two classmates trying to find a quiet cafe to study in." },
  {
    label: "Breakfast before work",
    prompt: "A neighborhood morning where someone buys breakfast before work.",
  },
  { label: "Subway ride", prompt: "A journal entry about taking the subway home after Chinese class." },
  { label: "Weekend by the river", prompt: "Three friends planning a weekend walk by the river." },
];

const creationModes = [
  { value: "story", label: "Single story", description: "One standalone lesson.", icon: BookOpenText },
  { value: "series", label: "Series", description: "Three connected episodes.", icon: Layers3 },
] as const;

const lessonTypes = [
  { value: "dialogue", label: "Dialogue", description: "A back-and-forth conversation." },
  { value: "story", label: "Narrative", description: "A short scene or event." },
  { value: "journal", label: "Journal", description: "A first-person reflection." },
] as const;

const hskOptions = hskLevelValues.map((value) => ({ value, label: getHskLabel(value) }));

const lengthOptions = [
  { value: "short", label: "Short" },
  { value: "medium", label: "Medium" },
  { value: "long", label: "Long" },
] as const;

const visibilityOptions = [
  { value: "private_user", label: "Private" },
  { value: "public_user", label: "Public" },
] as const;

const topicOptions = [
  { value: "random", label: "Surprise me" },
  { value: "custom", label: "Custom topic" },
] as const;

type ReviewCharacter = {
  hanzi: string;
  pinyin: string | null;
  definition: string | null;
  hskLevel: HskLevel;
};

type ReviewResult = { nonce: number; characters: ReviewCharacter[]; error?: string };

export function GenerateStudio({
  recentStories,
  generationOptions,
}: {
  recentStories: Pick<AppStory, "id" | "slug" | "hskLevel" | "title" | "titleTranslation" | "visibility">[];
  generationOptions: GenerationOptions;
}) {
  const router = useRouter();
  const generate = useGenerationRequest();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<GenerationIssue | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [topicMode, setTopicMode] = useState<"random" | "custom">("random");
  const [hskLevel, setHskLevel] = useState<HskLevel>("2");
  const [type, setType] = useState<(typeof lessonTypes)[number]["value"]>("dialogue");
  const [length, setLength] = useState<(typeof lengthOptions)[number]["value"]>("short");
  const [visibility, setVisibility] =
    useState<(typeof visibilityOptions)[number]["value"]>("private_user");
  const [creationMode, setCreationMode] =
    useState<(typeof creationModes)[number]["value"]>("story");
  const [tier, setTier] = useState<AiTier>("free");
  const [useVocabularyTargets, setUseVocabularyTargets] = useState(false);
  const [reviewResult, setReviewResult] = useState<ReviewResult | null>(null);
  const [reviewNonce, setReviewNonce] = useState(0);

  const includesReview = topicMode === "random" && useVocabularyTargets;
  const currentReview = includesReview && reviewResult?.nonce === reviewNonce ? reviewResult : null;
  const isLoadingReview = includesReview && !currentReview;
  const isSeries = creationMode === "series";
  const canGenerate = !isLoadingReview && !currentReview?.error && canAffordTier(generationOptions, tier, creationMode) &&
    (tier !== "free" || generationOptions.quota.remaining > 0);
  const lessonType = lessonTypes.find((option) => option.value === type);

  function requestNewReview() {
    setReviewNonce((current) => current + 1);
  }

  useEffect(() => {
    if (!includesReview) return;

    const controller = new AbortController();
    const fallbackError = "Could not load overdue vocabulary suggestions.";

    async function loadReviewCharacters() {
      try {
        const response = await fetch(`/api/stories/review-characters?hskLevel=${hskLevel}`, {
          method: "GET",
          signal: controller.signal,
          cache: "no-store",
        });
        const data = (await response.json()) as {
          error?: string;
          characters?: ReviewCharacter[];
        };

        if (!controller.signal.aborted) {
          setReviewResult({
            nonce: reviewNonce,
            characters: response.ok ? (data.characters ?? []) : [],
            error: response.ok ? undefined : (data.error ?? fallbackError),
          });
        }
      } catch (fetchError) {
        if (!controller.signal.aborted) {
          setReviewResult({
            nonce: reviewNonce,
            characters: [],
            error: fetchError instanceof Error ? fetchError.message : fallbackError,
          });
        }
      }
    }

    void loadReviewCharacters();
    return () => controller.abort();
  }, [hskLevel, includesReview, reviewNonce]);

  function submitGeneration() {
    if (!canGenerate || isPending) return;
    setError(null);
    setSuccess(null);

    startTransition(async () => {
      try {
        const response = await generate("/api/stories/generate", {
          creationMode,
          tier,
          topic: topicMode === "custom" ? topic : "",
          hskLevel,
          type,
          length,
          visibility,
          useVocabularyTargets: includesReview,
          reviewCharacters: currentReview?.characters.map((entry) => entry.hanzi) ?? [],
        });

        const data = (await response.json()) as {
          error?: string;
          neededCoins?: number;
          kind?: "story" | "series";
          story?: { slug: string; titleTranslation: string };
          series?: { slug: string; titleTranslation: string };
        };

        if (!response.ok) {
          setError({ message: data.error ?? "Failed to generate.", neededCoins: data.neededCoins });
          router.refresh();
          return;
        }

        if (data.kind === "series" && data.series?.slug) {
          setSuccess(`Saved series "${data.series.titleTranslation}".`);
          router.push(`/series/${data.series.slug}`);
          router.refresh();
          return;
        }

        if (data.story?.slug) {
          setSuccess(`Saved "${data.story.titleTranslation ?? "your story"}".`);
          router.push(`/stories/${data.story.slug}`);
          router.refresh();
          return;
        }

        setError({ message: "HanziLane didn’t receive a story to open." });
        router.refresh();
      } catch {
        setError({ message: "Could not complete the generation request. Please try again." });
        router.refresh();
      }
    });
  }

  function clearTopic() {
    setTopic("");
    setTopicMode("random");
    setUseVocabularyTargets(false);
    setReviewResult(null);
    requestNewReview();
    setError(null);
    setSuccess(null);
  }

  return (
    <div className="flex flex-col gap-12 pb-12">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          submitGeneration();
        }}
      >
        <fieldset
          disabled={isPending}
          className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_20rem]"
        >
          <legend className="sr-only">Generation options</legend>
          <div className="min-w-0 divide-y divide-border rounded-2xl border border-border bg-card shadow-card">
            <div className="space-y-5 p-4 sm:p-6">
              <RadioOptions
                label="Format"
                name="creation-mode"
                options={creationModes}
                value={creationMode}
                onChange={setCreationMode}
                cards
              />
              <AiTierPicker options={generationOptions} action={creationMode} tier={tier} onChange={setTier} />
              <RadioOptions
                label="HSK level"
                name="hsk-level"
                options={hskOptions}
                value={hskLevel}
                onChange={(value) => {
                  setHskLevel(value);
                  requestNewReview();
                }}
              />
              <div className="grid gap-5 sm:grid-cols-2">
                <RadioOptions
                  label="Lesson style"
                  name="lesson-type"
                  options={lessonTypes}
                  value={type}
                  onChange={setType}
                  description={lessonType?.description}
                />
                <RadioOptions
                  label={isSeries ? "Episode length" : "Length"}
                  name="lesson-length"
                  options={lengthOptions}
                  value={length}
                  onChange={setLength}
                />
              </div>
            </div>

            <div className="space-y-4 p-4 sm:p-6">
              <RadioOptions
                label="Topic"
                name="topic-mode"
                options={topicOptions}
                value={topicMode}
                onChange={(value) => {
                  setTopicMode(value);
                  requestNewReview();
                }}
              />

              {topicMode === "custom" ? (
                <div className="space-y-3">
                  <label htmlFor="story-topic" className="block text-sm font-medium">
                    What should the {isSeries ? "series" : "story"} be about?
                  </label>
                  <textarea
                    id="story-topic"
                    maxLength={MAX_GENERATION_TOPIC_LENGTH}
                    value={topic}
                    onChange={(event) => setTopic(event.target.value)}
                    placeholder="Describe a scene, setting, or subject…"
                    aria-describedby="topic-hint"
                    className="min-h-28 w-full resize-y rounded-xl border border-input bg-surface-sunken px-4 py-3 text-base outline-none transition-[border-color,box-shadow] placeholder:text-muted-foreground focus:border-ring focus:ring-4 focus:ring-ring/20 disabled:opacity-60"
                  />
                  <p id="topic-hint" className="text-sm text-muted-foreground">
                    Leave it blank for a random idea, or start with a suggestion.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {promptSuggestions.map(({ label, prompt }) => (
                      <Button
                        key={label}
                        type="button"
                        variant="outline"
                        className="max-w-full whitespace-normal"
                        onClick={() => setTopic(prompt)}
                      >
                        {label}
                      </Button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <label className="flex min-h-9 cursor-pointer items-start gap-3 rounded-xl bg-surface-sunken px-3 py-3 has-disabled:cursor-default has-disabled:opacity-60">
                    <input
                      type="checkbox"
                      checked={useVocabularyTargets}
                      onChange={(event) => {
                        setUseVocabularyTargets(event.target.checked);
                        requestNewReview();
                      }}
                      aria-describedby="review-hint"
                      className="mt-0.5 size-4 shrink-0 accent-primary"
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-medium">Use overdue vocabulary</span>
                      <span id="review-hint" className="mt-0.5 block text-sm text-muted-foreground">
                        Include characters you haven’t seen in a while, at HSK {hskLevel} or below.
                      </span>
                    </span>
                  </label>

                  {includesReview ? (
                    <div className="space-y-3 rounded-xl border border-border p-3 sm:p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-medium">Chosen characters</p>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={isLoadingReview}
                          onClick={requestNewReview}
                        >
                          <RefreshCw aria-hidden="true" className={cn(isLoadingReview && "animate-spin")} />
                          Pick another set
                        </Button>
                      </div>
                      {isLoadingReview ? (
                        <p role="status" className="text-sm text-muted-foreground">
                          Loading vocabulary picks…
                        </p>
                      ) : currentReview?.error ? (
                        <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                          {currentReview.error}
                        </p>
                      ) : currentReview?.characters.length ? (
                        <ul className="grid grid-cols-2 gap-2 lg:gap-3">
                          {currentReview.characters.map((entry) => (
                            <li key={entry.hanzi} className="min-w-0 rounded-xl bg-surface-sunken p-3">
                              <div className="flex flex-wrap items-center gap-2">
                                <span lang="zh" className="font-reading text-2xl font-semibold">
                                  {entry.hanzi}
                                </span>
                                <HskBadge level={entry.hskLevel} />
                              </div>
                              <p className="mt-1 wrap-break-word text-sm font-medium text-primary">
                                {entry.pinyin ?? "No pinyin"}
                              </p>
                              <p className="wrap-break-word text-sm text-muted-foreground">
                                {entry.definition ?? "No definition available."}
                              </p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p role="status" className="text-sm text-muted-foreground">
                          No overdue characters are available for this HSK range yet.
                        </p>
                      )}
                    </div>
                  ) : null}
                </div>
              )}
            </div>

            <div className="p-4 sm:p-6">
              <RadioOptions
                label="Visibility"
                name="story-visibility"
                options={visibilityOptions}
                value={visibility}
                onChange={setVisibility}
                description={
                  visibility === "private_user"
                    ? "Only you can read it in My stories."
                    : "Other readers can find it in the community library."
                }
              />
            </div>
          </div>

          <aside
            aria-labelledby="generation-summary"
            className="min-w-0 space-y-4 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6 lg:sticky lg:top-20"
          >
            <h2 id="generation-summary" className="text-xl font-semibold tracking-tight">
              {isSeries ? "Your series" : "Your story"}
            </h2>
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Level</dt>
                <dd><HskBadge level={hskLevel} /></dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Style</dt>
                <dd className="font-medium">{lessonType?.label}</dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted-foreground">Format</dt>
                <dd className="text-right font-medium">
                  <span className="capitalize">{length}</span> {isSeries ? "· 3 episodes" : "· 1 story"}
                </dd>
              </div>
            </dl>
            <div className="space-y-2 border-t border-border pt-4">
              <Button type="submit" size="lg" disabled={isPending || !canGenerate} className="h-11 w-full hover:opacity-90">
                {isPending ? (
                  <Loader2 className="animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles aria-hidden="true" />
                )}
                {isPending ? "Generating…" : isSeries ? "Generate series" : "Generate story"}
              </Button>
              {isPending ? (
                <p role="status" className="text-sm text-muted-foreground">
                  {isSeries ? "Writing three connected episodes. This may take a moment." : "Writing your story. This may take a moment."}
                </p>
              ) : null}
              {error ? (
                <p role="alert" className="wrap-break-word rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
                  <GenerationIssueMessage issue={error} />
                </p>
              ) : null}
              {success ? (
                <p role="status" className="wrap-break-word rounded-xl bg-success/10 p-3 text-sm text-success">
                  {success}
                </p>
              ) : null}
              {!isPending ? (
                <Button type="button" variant="ghost" className="w-full text-muted-foreground" onClick={clearTopic}>
                  Clear topic and review picks
                </Button>
              ) : null}
            </div>
          </aside>
        </fieldset>
      </form>

      <section>
        <SectionHeader title="Recent generated stories" />
        {recentStories.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recentStories.map((story) => (
              <Link
                key={story.id}
                href={`/stories/${story.slug}`}
                prefetch={false}
                className="flex min-w-0 gap-3 rounded-2xl border border-border bg-card p-4 shadow-card transition-colors hover:border-primary/35"
              >
                <StoryCover title={story.title} />
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <HskBadge level={story.hskLevel} />
                    <span className="text-xs text-muted-foreground">
                      {story.visibility === "public_user" ? "Public" : "Private"}
                    </span>
                  </div>
                  <h3 lang="zh" className="wrap-break-word font-reading text-lg font-semibold">
                    {story.title}
                  </h3>
                  <p className="wrap-break-word text-sm text-ink-soft">{story.titleTranslation}</p>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <EmptyState icon={<BookOpenText />} title="No generated stories yet" />
        )}
        {recentStories.length ? (
          <Link
            href="/my-library"
            prefetch={false}
            className={buttonVariants({ variant: "ghost", className: "mt-3" })}
          >
            View all stories <ArrowRight aria-hidden="true" />
          </Link>
        ) : null}
      </section>
    </div>
  );
}

function RadioOptions<T extends string>({
  label,
  name,
  options,
  value,
  onChange,
  cards,
  description,
}: {
  label: string;
  name: string;
  options: ReadonlyArray<{ value: T; label: string; description?: string; icon?: LucideIcon }>;
  value: T;
  onChange: (value: T) => void;
  cards?: boolean;
  description?: string;
}) {
  const descriptionId = `${name}-description`;

  return (
    <fieldset className="min-w-0" aria-describedby={description ? descriptionId : undefined}>
      <legend className="mb-2 text-sm font-semibold">{label}</legend>
      <div className={cards ? "grid gap-2 sm:grid-cols-2" : "flex flex-wrap gap-2"}>
        {options.map((option) => {
          const Icon = option.icon;

          return (
            <label key={option.value} className="relative block min-w-0">
              <input
                className="peer sr-only"
                type="radio"
                name={name}
                value={option.value}
                checked={value === option.value}
                onChange={() => onChange(option.value)}
              />
              <span
                className={cn(
                  "flex min-h-9 cursor-pointer items-center gap-3 border border-border bg-surface px-3 text-sm font-medium text-ink-soft transition-colors hover:bg-muted peer-checked:border-primary/35 peer-checked:bg-accent peer-checked:text-accent-foreground peer-focus-visible:border-ring peer-focus-visible:ring-4 peer-focus-visible:ring-ring/20 peer-disabled:cursor-default peer-disabled:opacity-60",
                  cards ? "rounded-xl p-3" : "rounded-full py-1",
                )}
              >
                {Icon ? <Icon className="size-5 shrink-0" aria-hidden="true" /> : null}
                <span>
                  <span className="block">{option.label}</span>
                  {cards && option.description ? (
                    <span className="block text-sm font-normal opacity-85">{option.description}</span>
                  ) : null}
                </span>
              </span>
            </label>
          );
        })}
      </div>
      {description ? <p id={descriptionId} className="mt-2 text-sm text-muted-foreground">{description}</p> : null}
    </fieldset>
  );
}
