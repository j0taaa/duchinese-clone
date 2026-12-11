import "server-only";

import { AiGenerationError, aiGenerationTimeout } from "@/lib/ai-generation-error";
import { requireOpenRouterApiKey } from "@/lib/openrouter-config";
import { prisma } from "@/lib/prisma";

const QUOTA_LOCK = 1_872_400_101;
const LEASE_GRACE_MS = 30_000;

export type AiGeneration = {
  id: string;
  userId: string;
  apiKey: string;
  signal: AbortSignal;
  modelsWithoutStructuredOutput: Set<string>;
};

export type AiQuota = {
  remaining: number;
  userLimit: number;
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
  const userLimit = readLimit(process.env.AI_USER_DAILY_GENERATIONS, 15);
  const globalLimit = readLimit(process.env.AI_GLOBAL_DAILY_GENERATIONS, 150);
  const createdAt = { gte: start, lt: reset };
  const [userCount, globalCount] = await Promise.all([
    db.aiGenerationRequest.count({ where: { userId, createdAt } }),
    db.aiGenerationRequest.count({ where: { createdAt } }),
  ]);
  return { userCount, globalCount, userLimit, globalLimit, reset };
}

export async function getAiQuota(userId: string): Promise<AiQuota> {
  const { userCount, globalCount, userLimit, globalLimit } =
    await readDailyQuota(prisma, userId, new Date());
  return {
    remaining: Math.max(0, Math.min(userLimit - userCount, globalLimit - globalCount)),
    userLimit,
  };
}

export async function withAiGeneration<T>(
  userId: string,
  run: (generation: AiGeneration) => Promise<T>,
): Promise<T> {
  const apiKey = requireOpenRouterApiKey();
  const timeoutMs = readLimit(process.env.AI_GENERATION_TIMEOUT_MS, 120_000, 300_000);

  // Serialize admissions across app instances, then release the transaction
  // before doing any external work.
  const { id, deadline } = await prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(${QUOTA_LOCK}::bigint)`;
    const now = new Date();
    const active = await tx.aiGenerationRequest.findFirst({
      where: { userId, activeUntil: { gt: now } },
      select: { activeUntil: true },
    });
    if (active?.activeUntil) {
      throw new AiGenerationError(
        429,
        "You already have a generation running. Try again when it finishes.",
        active.activeUntil,
      );
    }

    const { userCount, globalCount, userLimit, globalLimit, reset } =
      await readDailyQuota(tx, userId, now);
    if (userCount >= userLimit || globalCount >= globalLimit) {
      throw new AiGenerationError(
        429,
        userCount >= userLimit
          ? "You’ve used your daily generations. Try again after midnight UTC."
          : "HanziLane has reached its daily generation limit. Try again after midnight UTC.",
        reset,
      );
    }

    const deadline = now.getTime() + timeoutMs;
    const reservation = await tx.aiGenerationRequest.create({
      data: { userId, createdAt: now, activeUntil: new Date(deadline + LEASE_GRACE_MS) },
      select: { id: true },
    });
    return { id: reservation.id, deadline };
  }, { isolationLevel: "ReadCommitted" });

  try {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw aiGenerationTimeout();
    return await run({
      id,
      userId,
      apiKey,
      signal: AbortSignal.timeout(remaining),
      modelsWithoutStructuredOutput: new Set(),
    });
  } finally {
    try {
      await prisma.aiGenerationRequest.update({ where: { id }, data: { activeUntil: null } });
    } catch (error) {
      // The lease expires even if the database is temporarily unavailable.
      console.error("Could not release AI generation reservation", error);
    }
  }
}
