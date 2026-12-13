import "server-only";

import { createHash } from "node:crypto";

import { AiGenerationError, aiGenerationTimeout } from "@/lib/ai-generation-error";
import { refundFailedGeneration, sweepExpiredGenerationDebits } from "@/lib/ai-generation-lease";
import { createGenerationSpend, type GenerationSpend } from "@/lib/ai-spend";
import { getAiTier, getAiTierOptions, getModelCompletionLimit, getModelTokenRates } from "@/lib/ai-tiers";
import { applyCoinChange, getCoinBalance } from "@/lib/coins";
import type { AiTier } from "@/lib/generated/prisma/enums";
import { requireOpenRouterApiKey } from "@/lib/openrouter-config";
import { prisma } from "@/lib/prisma";

import type { GenerationAction, GenerationOptions } from "@/shared/ai-tiers";

const QUOTA_LOCK = 1_872_400_101;
const LEASE_GRACE_MS = 30_000;

export type AiGeneration = {
  id: string;
  userId: string;
  apiKey: string;
  tier: AiTier;
  model: string;
  signal: AbortSignal;
  spend: GenerationSpend | null;
  freeTransportRetriesRemaining: number;
  modelsWithoutStructuredOutput: Set<string>;
};

function readLimit(value: string | undefined, fallback: number, max = Number.MAX_SAFE_INTEGER) {
  if (!value?.trim()) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= max ? parsed : fallback;
}

function dailyWindow(now: Date) {
  const start = new Date(now);
  start.setUTCHours(0, 0, 0, 0);
  const reset = new Date(start);
  reset.setUTCDate(start.getUTCDate() + 1);
  return { start, reset };
}

async function readDailyQuota(db: Pick<typeof prisma, "aiGenerationRequest">, userId: string, now: Date) {
  const { start, reset } = dailyWindow(now);
  const userLimit = readLimit(process.env.AI_USER_DAILY_GENERATIONS, 5);
  const globalLimit = readLimit(process.env.AI_GLOBAL_DAILY_GENERATIONS, 150);
  const createdAt = { gte: start, lt: reset };
  const [userCount, globalCount] = await Promise.all([
    db.aiGenerationRequest.count({ where: { userId, createdAt, tier: "free" } }),
    db.aiGenerationRequest.count({ where: { createdAt, tier: "free" } }),
  ]);
  return { userCount, globalCount, userLimit, globalLimit, reset };
}

async function getAiQuota(userId: string): Promise<GenerationOptions["quota"]> {
  const { userCount, globalCount, userLimit, globalLimit } =
    await readDailyQuota(prisma, userId, new Date());
  return {
    remaining: Math.max(0, Math.min(userLimit - userCount, globalLimit - globalCount)),
    userLimit,
  };
}

export async function getGenerationOptions(userId: string): Promise<GenerationOptions> {
  const [coinBalance, quota] = await Promise.all([
    prisma.$transaction(async (tx) => {
      await sweepExpiredGenerationDebits(tx, userId, new Date());
      return getCoinBalance(userId, tx);
    }),
    getAiQuota(userId),
  ]);
  return { available: Boolean(process.env.OPENROUTER_API_KEY?.trim()), coinBalance, quota, tiers: getAiTierOptions() };
}

export async function withAiGeneration<T>(
  userId: string,
  options: { tier: AiTier; action: GenerationAction; requestKey?: string | null; input: object },
  run: (generation: AiGeneration) => Promise<T>,
  replay: (slug: string) => Promise<T>,
): Promise<T> {
  const { tier, action, requestKey } = options;
  if (requestKey != null && !/^[A-Za-z0-9._:-]{8,128}$/.test(requestKey)) {
    throw new AiGenerationError(400, "Invalid generation request ID.");
  }
  if (tier !== "free" && !requestKey) {
    throw new AiGenerationError(400, "Please refresh to start a paid generation with a request ID.");
  }
  const inputHash = requestKey
    ? createHash("sha256").update(JSON.stringify([tier, action, options.input])).digest("hex")
    : null;
  const { model, prices } = getAiTier(tier);
  const coinsCharged = prices[action];
  const timeoutMs = readLimit(process.env.AI_GENERATION_TIMEOUT_MS, 120_000, 300_000);

  // Serialize admissions across app instances, then release the transaction
  // before doing any external work.
  const admission = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(${QUOTA_LOCK}::bigint)`;
    const now = new Date();
    await sweepExpiredGenerationDebits(tx, userId, now);

    // Return admission failures so that expired debit refunds still commit.
    if (requestKey) {
      const previous = await tx.aiGenerationRequest.findUnique({
        where: { userId_requestKey: { userId, requestKey } },
        select: { inputHash: true, activeUntil: true, resultSlug: true },
      });
      if (previous) {
        if (previous.inputHash !== inputHash) {
          return { error: new AiGenerationError(409, "This request ID belongs to different generation settings.") };
        }
        if (previous.resultSlug) return { resultSlug: previous.resultSlug };
        if (previous.activeUntil && previous.activeUntil > now) {
          return { error: new AiGenerationError(429, "This generation is still running.", previous.activeUntil) };
        }
        return { error: new AiGenerationError(409, "This generation did not complete. Start a new request.") };
      }
    }
    let apiKey: string;
    try {
      apiKey = requireOpenRouterApiKey();
    } catch (error) {
      return { error };
    }
    if (coinsCharged && !getModelTokenRates(model)) {
      return { error: new AiGenerationError(503, "This tier has no configured model pricing.") };
    }

    const active = await tx.aiGenerationRequest.findFirst({
      where: { userId, activeUntil: { gt: now } },
      select: { activeUntil: true },
    });
    if (active?.activeUntil) {
      return {
        error: new AiGenerationError(
          429,
          "You already have a generation running. Try again when it finishes.",
          active.activeUntil,
        ),
      };
    }

    if (tier === "free") {
      const { userCount, globalCount, userLimit, globalLimit, reset } =
        await readDailyQuota(tx, userId, now);
      if (userCount >= userLimit || globalCount >= globalLimit) {
        return {
          error: new AiGenerationError(
            429,
            userCount >= userLimit
              ? "You’ve used your free generations for today. Try again after midnight UTC."
              : "HanziLane has reached its free generation limit. Try again after midnight UTC.",
            reset,
          ),
        };
      }
    } else {
      const { start, reset } = dailyWindow(now);
      const count = await tx.aiGenerationRequest.count({
        where: { tier: { in: ["standard", "premium"] }, createdAt: { gte: start, lt: reset } },
      });
      if (count >= readLimit(process.env.AI_PAID_GLOBAL_DAILY_GENERATIONS, 1_000)) {
        return {
          error: new AiGenerationError(
            429,
            "HanziLane has reached its paid generation limit. Try again after midnight UTC.",
            reset,
          ),
        };
      }
    }

    if (coinsCharged > 0) {
      const [user] = await tx.$queryRaw<{ coinBalance: number }[]>`
        SELECT "coinBalance" FROM "user" WHERE "id" = ${userId} FOR UPDATE
      `;
      if (!user || user.coinBalance < coinsCharged) {
        return { error: new AiGenerationError(402, "Not enough coins", undefined, coinsCharged) };
      }
    }

    const deadline = now.getTime() + timeoutMs;
    const reservation = await tx.aiGenerationRequest.create({
      data: {
        userId,
        tier,
        coinsCharged,
        requestKey,
        inputHash,
        createdAt: now,
        activeUntil: new Date(deadline + LEASE_GRACE_MS),
      },
      select: { id: true },
    });
    if (coinsCharged > 0) {
      const balance = await applyCoinChange(tx, {
        userId,
        delta: -coinsCharged,
        reason: "generation_debit",
        generationRequestId: reservation.id,
      });
      if (balance === null) {
        throw new Error("Generation debit failed after locking the balance.");
      }
    }
    return { id: reservation.id, deadline, apiKey };
  }, { isolationLevel: "ReadCommitted" });
  if ("error" in admission) throw admission.error;

  if (admission.resultSlug !== undefined) return replay(admission.resultSlug);
  const { id, deadline, apiKey } = admission;
  let failed = false;
  try {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw aiGenerationTimeout();
    return await run({
      id,
      userId,
      apiKey,
      tier,
      model,
      signal: AbortSignal.timeout(remaining),
      spend: coinsCharged > 0
        ? createGenerationSpend(coinsCharged, {
            rates: getModelTokenRates(model),
            // Reserve for a new lesson prompt with its schema and framing, without revision text.
            promptTokens: 8_192,
            maxCompletionTokens: getModelCompletionLimit(model, tier, action === "series" ? "series" : "lesson", true),
          }, process.env.AI_COIN_BUDGET_USD)
        : null,
      freeTransportRetriesRemaining: 1,
      modelsWithoutStructuredOutput: new Set(),
    });
  } catch (error) {
    failed = true;
    if (coinsCharged > 0) {
      const refund = () => prisma.$transaction((tx) => refundFailedGeneration(tx, userId, id));
      await refund().catch(refund);
    }
    throw error;
  } finally {
    if (!failed || coinsCharged === 0) {
      try {
        await prisma.aiGenerationRequest.updateMany({
          where: { id, activeUntil: { not: null } },
          data: { activeUntil: null },
        });
      } catch (error) {
        // The lease expires even if the database is temporarily unavailable.
        console.error("Could not release AI generation reservation", error);
      }
    }
  }
}
