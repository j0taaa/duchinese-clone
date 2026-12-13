import "server-only";

import { z } from "zod";

import { OPENROUTER_COMPLETION_LIMITS, type ModelTokenRates } from "@/lib/ai-spend";
import { DEFAULT_OPENROUTER_MODEL } from "@/lib/openrouter-config";
import type { AiTierOption } from "@/shared/ai-tiers";

const aiTiers = z.enum(["free", "standard", "premium"]);
export const aiTierSchema = aiTiers.default("free");

const tiers = {
  free: {
    label: "Free",
    modelName: "Muse Ember 1.1",
    model: "meta/muse-ember-1.1:free",
    prices: { story: 0, series: 0 },
  },
  standard: {
    label: "Standard",
    modelName: "Qwen4 Max",
    model: "qwen/qwen4-max",
    prices: { story: 3, series: 10 },
  },
  premium: {
    label: "Premium",
    modelName: "Claude Opus 5.5",
    model: "anthropic/claude-opus-5.5",
    prices: { story: 12, series: 40 },
  },
} as const;

const modelTokenRates: Readonly<Partial<Record<string, ModelTokenRates>>> = {
  [tiers.free.model]: { promptUsdPerMillion: 0, completionUsdPerMillion: 0 },
  [tiers.standard.model]: { promptUsdPerMillion: 1.425, completionUsdPerMillion: 4.275 },
  [tiers.premium.model]: { promptUsdPerMillion: 4, completionUsdPerMillion: 20 },
  [DEFAULT_OPENROUTER_MODEL]: { promptUsdPerMillion: 0.25, completionUsdPerMillion: 1.5 },
};

export function getModelTokenRates(model: string) {
  return Object.hasOwn(modelTokenRates, model) ? modelTokenRates[model] : undefined;
}

const freeCompletionLimits = { lesson: 10_000, series: 24_000, premise: 2_000 };
const opusInitialCompletionLimits = { lesson: 8_000, series: 20_000, premise: 380 };

export function getModelCompletionLimit(
  model: string,
  tier: AiTierOption["id"],
  kind: keyof typeof OPENROUTER_COMPLETION_LIMITS,
  requiredLesson: boolean,
) {
  if (tier === "free") return freeCompletionLimits[kind];
  // The initial Opus lesson needs headroom for mandatory reasoning.
  // Keep optional revisions at the paid allowance to fit the spend check.
  if (model === tiers.premium.model && requiredLesson) return opusInitialCompletionLimits[kind];
  return OPENROUTER_COMPLETION_LIMITS[kind];
}

export function getModelPlanningInstruction(model: string) {
  return model === tiers.premium.model ? " Keep internal planning brief and return the JSON directly." : "";
}

export function getModelControls(model: string, isFree: boolean, temperature: number) {
  const controls: { temperature?: number; reasoning?: { effort: "low" } | { enabled: false } } = {};
  // Opus 5.5 endpoints reject custom sampling temperatures.
  if (model !== tiers.premium.model) controls.temperature = temperature;

  if (isFree || model === tiers.premium.model) {
    controls.reasoning = { effort: "low" };
  } else if (model === tiers.standard.model) {
    // Qwen enables optional reasoning by default.
    controls.reasoning = { enabled: false };
  }
  return controls;
}

export function getAiTier(tier: AiTierOption["id"]) {
  const config = tiers[tier];
  const override = process.env[`AI_MODEL_${tier.toUpperCase()}`]?.trim();
  return {
    id: tier,
    label: config.label,
    modelName: override && override !== config.model ? override : config.modelName,
    model: override || config.model,
    prices: config.prices,
  };
}

export function getAiTierOptions(): AiTierOption[] {
  return aiTiers.options.map((id) => {
    const { label, model, modelName, prices } = getAiTier(id);
    const available = id === "free" || Boolean(getModelTokenRates(model));
    return { id, label, modelName, prices, available };
  });
}
