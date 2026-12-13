export type AiTier = "free" | "standard" | "premium";

export type GenerationAction = "story" | "series";

export type AiTierOption = {
  id: AiTier;
  label: string;
  modelName: string;
  available: boolean;
  prices: Record<GenerationAction, number>;
};

export type GenerationOptions = {
  available: boolean;
  coinBalance: number;
  quota: { remaining: number; userLimit: number };
  tiers: AiTierOption[];
};
