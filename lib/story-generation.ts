import { NextResponse } from "next/server";
import { z } from "zod";

import { generateSeriesWithModel, generateStoryWithModel } from "@/lib/ai";
import { AiGenerationError } from "@/lib/ai-generation-error";
import { generationErrorResponse, readGenerationJson } from "@/lib/ai-generation-http";
import { aiTierSchema } from "@/lib/ai-tiers";
import { withAiGeneration } from "@/lib/ai-quota";
import { buildStoryTopicViaWordBankAndLlm } from "@/lib/story-topic-pipeline";
import {
  createGeneratedSeries,
  createGeneratedStory,
  newSeriesGroupSlug,
  validateSuggestedReviewCharactersForUser,
} from "@/lib/story-service";
import {
  hskLevelValues,
  mapHskLevelToStoryLevel,
  storyTypeValues,
  storyVisibilityValues,
} from "@/lib/stories";
import { slugify } from "@/shared/content-utils";
import { MAX_GENERATION_TOPIC_LENGTH } from "@/shared/generation-limits";

const generateSchema = z.object({
  tier: aiTierSchema,
  creationMode: z.enum(["story", "series"]).optional().default("story"),
  topic: z.string().trim()
    .max(MAX_GENERATION_TOPIC_LENGTH, `Topics can be up to ${MAX_GENERATION_TOPIC_LENGTH} characters long.`)
    .optional().default(""),
  hskLevel: z.enum(hskLevelValues),
  type: z.enum(storyTypeValues),
  length: z.enum(["short", "medium", "long"]),
  useVocabularyTargets: z.boolean().optional().default(false),
  reviewCharacters: z.array(z.string().trim().min(1)).max(4).optional().default([]),
  visibility: z.enum(storyVisibilityValues).refine(
    (value) => value !== "public_seeded",
    "Seed visibility is reserved for starter stories.",
  ),
});

export async function handleStoryGeneration(request: Request, userId: string) {
  try {
    const parsed = generateSchema.safeParse(await readGenerationJson(request));
    if (!parsed.success) {
      throw new AiGenerationError(400, parsed.error.issues[0]?.message ?? "Invalid story request.");
    }
    const input = parsed.data;

    // Check vocabulary targets before spending a quota slot.
    const focusCharacters = !input.topic && input.useVocabularyTargets
      ? await validateSuggestedReviewCharactersForUser({
          userId,
          hskLevel: input.hskLevel,
          selectedCharacters: input.reviewCharacters,
        })
      : [];

    return await withAiGeneration(userId, { tier: input.tier, action: input.creationMode }, async (generation) => {
      const topic = input.topic || await buildStoryTopicViaWordBankAndLlm(generation, input.hskLevel);
      const storyLevel = mapHskLevelToStoryLevel(input.hskLevel);

      if (input.creationMode === "series") {
        const {
          seriesTitle,
          seriesTitleTranslation,
          seriesSummary,
          episodes,
        } = await generateSeriesWithModel(generation, {
          topic,
          hskLevel: input.hskLevel,
          type: input.type,
          length: input.length,
          focusCharacters,
        });

        const seriesGroupSlug = newSeriesGroupSlug();

        const result = await createGeneratedSeries({
          userId,
          seriesGroupSlug,
          seriesTitle,
          seriesTitleTranslation,
          seriesSummary,
          episodes,
          type: input.type,
          hskLevel: input.hskLevel,
          level: storyLevel,
          visibility: input.visibility,
          lessonLength: input.length,
          generationRequestId: generation.id,
        });

        return NextResponse.json({
          ok: true,
          kind: "series" as const,
          series: {
            slug: result.seriesSlug,
            titleTranslation: seriesTitleTranslation,
          },
          firstStory: {
            slug: result.firstStory.slug,
            titleTranslation: result.firstStory.titleTranslation,
          },
        });
      }

      const generated = await generateStoryWithModel(generation, {
        topic,
        hskLevel: input.hskLevel,
        type: input.type,
        length: input.length,
        focusCharacters,
      });

      const baseSlug =
        slugify(generated.titleTranslation) ||
        slugify(generated.title) ||
        `story-${Date.now()}`;

      const story = await createGeneratedStory({
        userId,
        slug: `${baseSlug}-${Date.now().toString().slice(-5)}`,
        title: generated.title,
        titleTranslation: generated.titleTranslation,
        summary: generated.summary,
        excerpt: generated.excerpt,
        hanziText: generated.hanziText,
        pinyinText: generated.pinyinText,
        englishTranslation: generated.englishTranslation,
        sections: generated.sections,
        type: input.type,
        hskLevel: input.hskLevel,
        level: storyLevel,
        visibility: input.visibility,
        lessonLength: input.length,
        generationRequestId: generation.id,
      });

      return NextResponse.json({
        ok: true,
        kind: "story" as const,
        story: {
          id: story.id,
          slug: story.slug,
          title: story.title,
          titleTranslation: story.titleTranslation,
        },
      });
    });
  } catch (error) {
    return generationErrorResponse(error, "Failed to generate a story. Please try again.");
  }
}
