import "server-only";

import { generateStoryIdeaWithModel } from "@/lib/ai";
import { AiSpendBudgetError } from "@/lib/ai-spend";
import type { AiGeneration } from "@/lib/ai-quota";
import { pickIdeaSeedWords } from "@/lib/story-idea-word-bank";
import type { HskLevel } from "@/lib/stories";

const MAX_IDEA_ROUNDS = 3;

function fallbackTopicFromSeeds(words: string[]): string {
  const slice = words.slice(0, 4);
  if (slice.length === 0) {
    return "An everyday slice-of-life scene with clear, learner-friendly Chinese.";
  }
  return `A short slice-of-life scene; optional background flavor may echo: ${slice.join(", ")}. The plot does not need to center on these words.`;
}

/** Two-step topic path: word bank → idea LLM (with resample cap) → English topic string for story generation. */
export async function buildStoryTopicViaWordBankAndLlm(
  generation: AiGeneration,
  hskLevel: HskLevel,
): Promise<string> {
  let words = pickIdeaSeedWords(5);

  const maxRounds = generation.tier === "free" ? 1 : MAX_IDEA_ROUNDS;
  for (let round = 0; round < maxRounds; round += 1) {
    try {
      const out = await generateStoryIdeaWithModel(generation, { hskLevel, seedWords: words });
      if (out.status === "idea") return out.text;
    } catch (error) {
      if (error instanceof AiSpendBudgetError && round > 0) break;
      throw error;
    }

    words = pickIdeaSeedWords(5);
  }

  return fallbackTopicFromSeeds(words);
}
