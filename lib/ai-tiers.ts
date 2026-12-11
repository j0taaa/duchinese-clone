import "server-only";

import { z } from "zod";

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
    const { label, modelName, prices } = getAiTier(id);
    return { id, label, modelName, prices };
  });
}
