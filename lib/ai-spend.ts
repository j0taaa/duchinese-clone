import { AiGenerationError } from "@/lib/ai-generation-error";

export const OPENROUTER_COMPLETION_LIMITS = { lesson: 4_000, series: 12_000, premise: 380 };

export type ModelTokenRates = { promptUsdPerMillion: number; completionUsdPerMillion: number };

type Usage = {
  costCredits: number | null;
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
};

type RequestEstimate = {
  rates?: ModelTokenRates;
  promptTokens: number;
  maxCompletionTokens: number;
};

export type GenerationSpend = {
  limitUsd: number;
  spentUsd: number;
  attempts: number;
  lessonReserveUsd: number;
};

export class AiSpendBudgetError extends AiGenerationError {
  constructor() {
    super(502, "The AI generation reached its spending limit before it could finish.");
    this.name = "AiSpendBudgetError";
  }
}

export function estimateRequestUsd({ rates, promptTokens, maxCompletionTokens }: RequestEstimate) {
  if (!rates) return Infinity;
  return (promptTokens * rates.promptUsdPerMillion +
    maxCompletionTokens * rates.completionUsdPerMillion) / 1_000_000;
}

export function createGenerationSpend(coins: number, lessonReserve: RequestEstimate, configuredRate?: string): GenerationSpend {
  const rate = Number(configuredRate);
  const limit = coins * rate;
  return {
    limitUsd: Number.isFinite(limit) && limit > 0 ? limit : coins * 0.012,
    spentUsd: 0,
    attempts: 0,
    lessonReserveUsd: estimateRequestUsd(lessonReserve),
  };
}

export function checkGenerationSpend(
  spend: GenerationSpend,
  request: RequestEstimate,
  step: { purpose: "premise" | "lesson" | "revision"; firstAttempt: boolean },
) {
  const reserve = step.purpose === "premise" ? spend.lessonReserveUsd : 0;
  const available = spend.limitUsd - spend.spentUsd - reserve;
  if (!request.rates || available <= 0) throw new AiSpendBudgetError();
  if (estimateRequestUsd(request) <= available + 1e-12) return request.maxCompletionTokens;

  // The first required lesson can use a smaller output limit. Never start a paid
  // request with an estimate above the remaining budget, including prompts.
  if (step.purpose === "lesson" && step.firstAttempt && request.rates.completionUsdPerMillion > 0) {
    const promptCost = request.promptTokens * request.rates.promptUsdPerMillion;
    const affordable = Math.floor((available * 1_000_000 - promptCost) / request.rates.completionUsdPerMillion);
    if (affordable >= 512) return affordable;
  }
  throw new AiSpendBudgetError();
}

export function recordGenerationSpend(spend: GenerationSpend, usage: Usage, request: RequestEstimate) {
  const { costCredits, promptTokens, completionTokens, totalTokens } = usage;
  // Use the total to recover one missing component, if the provider supplied it.
  const inferredPrompt = totalTokens !== null && completionTokens !== null
    ? Math.max(0, totalTokens - completionTokens)
    : null;
  const inferredCompletion = totalTokens !== null && promptTokens !== null
    ? Math.max(0, totalTokens - promptTokens)
    : null;

  spend.spentUsd += costCredits ?? estimateRequestUsd({
    rates: request.rates,
    promptTokens: promptTokens ?? inferredPrompt ?? request.promptTokens,
    maxCompletionTokens: completionTokens ?? inferredCompletion ?? request.maxCompletionTokens,
  });
  spend.attempts += 1;
}
