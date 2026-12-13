import { NextResponse } from "next/server";
import { z } from "zod";

import { generateSeriesNextEpisodeWithModel } from "@/lib/ai";
import { AiGenerationError } from "@/lib/ai-generation-error";
import { generationErrorResponse, readGenerationJson } from "@/lib/ai-generation-http";
import { aiTierSchema } from "@/lib/ai-tiers";
import { withAiGeneration } from "@/lib/ai-quota";
import {
  appendGeneratedSeriesEpisode,
  getAccessibleSeriesBySlug,
  getAccessibleStoryBySlug,
} from "@/lib/story-service";
import { mapHskLevelToStoryLevel, type AppStory } from "@/lib/stories";

const appendSchema = z.object({ tier: aiTierSchema }).default({ tier: "free" });

const PRIOR_CONTEXT_MAX_CHARS = 14_000;

function buildPriorEpisodesContext(stories: AppStory[]): string {
  const sorted = [...stories].sort(
    (a, b) => (a.seriesEpisode ?? 0) - (b.seriesEpisode ?? 0),
  );
  const blocks = sorted.map((s) => {
    const n = s.seriesEpisode ?? 0;
    const en = s.englishTranslation ?? "";
    const cap = 2000;
    const body =
      en.length > cap ? `${en.slice(0, cap)}\n[... remainder omitted ...]` : en;
    return `## Episode ${n}: ${s.titleTranslation} (${s.title})\nSummary: ${s.summary}\nEnglish translation:\n${body}`;
  });
  let combined = blocks.join("\n\n---\n\n");
  if (combined.length > PRIOR_CONTEXT_MAX_CHARS) {
    combined =
      "…Earlier material truncated. Below is the latest episode text for continuity.\n\n" +
      combined.slice(combined.length - PRIOR_CONTEXT_MAX_CHARS);
  }
  return combined;
}

export async function handleSeriesAppend(request: Request, slug: string, userId: string) {
  try {
    const parsed = appendSchema.safeParse(await readGenerationJson(request, true));
    if (!parsed.success) {
      throw new AiGenerationError(400, "Invalid episode generation request.");
    }
    const series = await getAccessibleSeriesBySlug(slug, userId);

    if (!series || series.stories.length === 0) {
      throw new AiGenerationError(404, "Series not found.");
    }

    if (series.stories.some((story) => story.authorUserId !== userId || story.isSeeded)) {
      throw new AiGenerationError(403, "Only the author of this series can add episodes.");
    }

    const story = await withAiGeneration(userId, {
      tier: parsed.data.tier,
      action: "series",
      requestKey: request.headers.get("Idempotency-Key"),
      input: { kind: "append", slug },
    }, async (generation) => {
      // Refresh the context in case an earlier append finished before admission.
      const current = await getAccessibleSeriesBySlug(slug, userId);
      const stories = current?.stories ?? [];
      const anchor = stories[0];
      if (!current || !anchor) {
        throw new AiGenerationError(404, "Series not found.");
      }
      if (stories.some((story) => story.authorUserId !== userId || story.isSeeded)) {
        throw new AiGenerationError(403, "Only the author of this series can add episodes.");
      }

      const seriesTitle = anchor.seriesTitle ?? current.title;
      const seriesTitleTranslation = anchor.seriesTitleTranslation ?? current.titleTranslation;
      const seriesSummary = anchor.seriesSummary ?? current.summary;
      const length = anchor.lessonLength ?? "medium";
      const nextEpisodeNumber = stories.reduce(
        (last, story) => Math.max(last, story.seriesEpisode ?? 0),
        0,
      ) + 1;

      const episode = await generateSeriesNextEpisodeWithModel(generation, {
        hskLevel: anchor.hskLevel,
        type: anchor.type,
        length,
        nextEpisodeNumber,
        seriesTitle,
        seriesTitleTranslation,
        seriesSummary,
        priorEpisodesContext: buildPriorEpisodesContext(stories),
      });

      return appendGeneratedSeriesEpisode({
        userId,
        seriesGroupSlug: slug,
        seriesTitle,
        seriesTitleTranslation,
        seriesSummary,
        episode,
        type: anchor.type,
        hskLevel: anchor.hskLevel,
        level: mapHskLevelToStoryLevel(anchor.hskLevel),
        lessonLength: length,
        generationRequestId: generation.id,
      });
    }, async (savedSlug) => {
      const saved = await getAccessibleStoryBySlug(savedSlug, userId);
      if (!saved || saved.authorUserId !== userId || saved.seriesGroupSlug !== slug) {
        throw new AiGenerationError(404, "Episode no longer available.");
      }
      return saved;
    });

    return NextResponse.json({
      ok: true,
      story: {
        id: story.id,
        slug: story.slug,
        titleTranslation: story.titleTranslation,
        episode: story.seriesEpisode,
      },
    });
  } catch (error) {
    return generationErrorResponse(error, "Failed to generate an episode. Please try again.");
  }
}
