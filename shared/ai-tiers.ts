import type { AiTier } from "@/lib/generated/prisma/enums";

export type GenerationAction = "story" | "series";

export type AiTierOption = {
  id: AiTier;
  label: string;
  modelName: string;
  prices: Record<GenerationAction, number>;
};

export type GenerationOptions = {
  coinBalance: number;
  quota: { remaining: number; userLimit: number };
  tiers: AiTierOption[];
};
