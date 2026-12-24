import "server-only";

import { generateStoryWithModel } from "@/lib/ai";
import { AiGenerationError } from "@/lib/ai-generation-error";
import type { AiTier } from "@/lib/generated/prisma/enums";
import { withAiGeneration } from "@/lib/ai-quota";
import { buildStoryTopicViaWordBankAndLlm } from "@/lib/story-topic-pipeline";
import { lookupWord } from "@/lib/dictionary";
import { type HskLevel, mapHskLevelToStoryLevel, type AppStory } from "@/lib/stories";
import { newStorySlug } from "@/lib/story-slug";
import {
  createGeneratedStory,
  findFeedLesson,
  getAccessibleStoryBySlug,
  rankVocabularyByStaleness,
  getVocabularyReadStatsForUser,
} from "@/lib/story-service";
import { getVocabularyCharactersUpToLevel } from "@/lib/vocabulary";

const STALE_POOL_SIZE = 40;
const VOCAB_MATCH_ATTEMPTS = 8;

function shuffleInPlace<T>(items: T[]) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j]!, items[i]!];
  }
  return items;
}

export type InfiniteFeedMode = "vocab" | "random" | "generated";

async function generatePrivateStory(input: {
  userId: string;
  hskLevel: HskLevel;
  tier: AiTier;
  requestKey?: string | null;
}): Promise<AppStory> {
  const stats = await getVocabularyReadStatsForUser(input.userId);
  const ranked = rankVocabularyByStaleness(
    getVocabularyCharactersUpToLevel(input.hskLevel),
    stats,
  );
  const pool = ranked.slice(0, Math.min(STALE_POOL_SIZE, ranked.length));
  shuffleInPlace(pool);
  let three = pool.slice(0, 3);
  if (three.length < 3) {
    const extra = ranked.slice(pool.length, pool.length + 20);
    for (const e of extra) {
      if (three.length >= 3) break;
      if (!three.some((t) => t.hanzi === e.hanzi)) {
        three = [...three, e];
      }
    }
  }
  if (three.length < 3) {
    throw new Error("Not enough vocabulary entries to build focus characters.");
  }

  const focusCharacters = three.slice(0, 3).map((entry) => {
    const looked = lookupWord(entry.hanzi);
    return {
      hanzi: entry.hanzi,
      pinyin: looked.pinyin,
      definition: looked.definition,
    };
  });

  return withAiGeneration(input.userId, {
    tier: input.tier, action: "story", requestKey: input.requestKey,
    input: { kind: "infinite", hskLevel: input.hskLevel },
  }, async (generation) => {
    const topic = await buildStoryTopicViaWordBankAndLlm(generation, input.hskLevel);
    const generated = await generateStoryWithModel(generation, {
      topic,
      hskLevel: input.hskLevel,
      type: "story",
      length: "short",
      focusCharacters,
    });

    return createGeneratedStory({
      userId: input.userId,
      slug: newStorySlug(generated.titleTranslation, generated.title),
      title: generated.title,
      titleTranslation: generated.titleTranslation,
      summary: generated.summary,
      excerpt: generated.excerpt,
      hanziText: generated.hanziText,
      pinyinText: generated.pinyinText,
      englishTranslation: generated.englishTranslation,
      sections: generated.sections,
      type: "story",
      hskLevel: input.hskLevel,
      level: mapHskLevelToStoryLevel(input.hskLevel),
      visibility: "private_user",
      lessonLength: "short",
      generationRequestId: generation.id,
    });
  }, async (slug) => {
    const story = await getAccessibleStoryBySlug(slug, input.userId);
    if (!story) throw new AiGenerationError(404, "Lesson no longer available.");
    return story;
  });
}

export async function resolveNextInfiniteStory(input: {
  userId: string | null;
  hskLevel: HskLevel;
  tier: AiTier;
  generate?: boolean;
  requestKey?: string | null;
  excludeIds?: string[];
  continuous?: boolean;
}): Promise<{ mode: InfiniteFeedMode; story: AppStory; completed?: boolean; targetHanzi?: string } | null> {
  if (input.generate) {
    if (!input.userId) throw new AiGenerationError(401, "Sign in to generate a lesson.");
    return { mode: "generated", story: await generatePrivateStory({ ...input, userId: input.userId }) };
  }

  const terms = input.userId ? shuffleInPlace(rankVocabularyByStaleness(
    getVocabularyCharactersUpToLevel(input.hskLevel),
    await getVocabularyReadStatsForUser(input.userId),
  ).slice(0, STALE_POOL_SIZE)).slice(0, VOCAB_MATCH_ATTEMPTS).map((entry) => entry.hanzi) : [];
  const match = await findFeedLesson({ ...input, terms });
  return match ? { ...match, mode: match.targetHanzi ? "vocab" : "random" } : null;
}
