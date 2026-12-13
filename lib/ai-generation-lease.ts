import { aiGenerationTimeout } from "@/lib/ai-generation-error";
import { applyCoinChange } from "@/lib/coins";
import type { Prisma } from "@/lib/generated/prisma/client";

/** Complete the lease in the same transaction that saves the generated work. */
export async function completeGenerationLease(tx: Prisma.TransactionClient, id: string, userId: string, resultSlug: string) {
  const { count } = await tx.aiGenerationRequest.updateMany({
    where: { id, userId, activeUntil: { gt: new Date() } },
    data: { activeUntil: null, resultSlug },
  });
  if (!count) throw aiGenerationTimeout();
}

async function refundLeases(
  tx: Prisma.TransactionClient,
  userId: string,
  lease: Pick<Prisma.AiGenerationRequestWhereInput, "id" | "activeUntil">,
) {
  const reason = "generation_refund";
  const requests = await tx.aiGenerationRequest.updateManyAndReturn({
    where: {
      ...lease,
      userId,
      coinsCharged: { gt: 0 },
      coinLedger: { none: { reason } },
    },
    data: { activeUntil: null },
    select: { id: true, coinsCharged: true },
  });

  for (const { id, coinsCharged } of requests) {
    const balance = await applyCoinChange(tx, { userId, delta: coinsCharged, reason, generationRequestId: id });
    if (balance === null) throw new Error("Generation owner missing.");
  }
}

export function refundFailedGeneration(tx: Prisma.TransactionClient, userId: string, id: string) {
  return refundLeases(tx, userId, { id, activeUntil: { not: null } });
}

export function sweepExpiredGenerationDebits(tx: Prisma.TransactionClient, userId: string, now: Date) {
  return refundLeases(tx, userId, { activeUntil: { lt: now } });
}
