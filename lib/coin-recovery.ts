import "server-only";

import { sweepExpiredGenerationDebits } from "@/lib/ai-generation-lease";
import { checkoutAvailable, finishPixSetup, reconcilePurchase } from "@/lib/coin-billing";
import { getJaymoneyConfig } from "@/lib/jaymoney";
import { prisma } from "@/lib/prisma";

const minute = 60_000;
const batchSize = 20;

async function recoverPayments(now: Date) {
  const config = getJaymoneyConfig();
  if (!config) return;

  const due = await prisma.coinPurchase.findMany({
    where: { status: "pending", nextCheckAt: { lte: now }, project: config.project, livemode: config.livemode },
    orderBy: { nextCheckAt: "asc" },
    take: batchSize,
  });

  for (const purchase of due) {
    // Claim the next check across replicas before contacting the provider.
    const age = now.getTime() - purchase.createdAt.getTime();
    const delayed = age > 60 * minute;
    const claimed = await prisma.coinPurchase.updateMany({
      where: { id: purchase.id, status: "pending", nextCheckAt: { lte: now } },
      data: { nextCheckAt: new Date(Date.now() + (delayed ? 15 : 2) * minute) },
    });
    if (!claimed.count) continue;

    try {
      if (purchase.jaymoneyChargeId) {
        const updated = await reconcilePurchase(purchase);
        if (updated.status !== "pending") continue;
      } else if (age > 30 * minute) {
        // No code was issued to this client. Avoid creating a new charge after
        // the original window. A verified late paid webhook can still credit.
        await prisma.coinPurchase.updateMany({
          where: { id: purchase.id, jaymoneyChargeId: null, status: "pending" },
          data: { status: "expired" },
        });
        continue;
      } else if (checkoutAvailable()) {
        await finishPixSetup(purchase);
      }
    } catch (error) {
      console.warn("Pix reconciliation failed", purchase.id, error instanceof Error ? error.name : "unknown");
    }
    if (delayed) console.warn("Pix reconciliation exceeded one hour", purchase.id);
  }
}

export async function recoverBilling(now = new Date()) {
  const expired = await prisma.aiGenerationRequest.findMany({
    where: { coinsCharged: { gt: 0 }, activeUntil: { lt: now }, userId: { not: null } },
    select: { userId: true },
    orderBy: { activeUntil: "asc" },
    take: batchSize,
  });
  for (const userId of new Set(expired.map(entry => entry.userId))) {
    if (userId) await prisma.$transaction(tx => sweepExpiredGenerationDebits(tx, userId, now));
  }
  await recoverPayments(now);
}

declare global {
  var __hanziRecoveryStarted: boolean | undefined;
}

/** Next's long-running Node server owns one non-overlapping worker per process. */
export function startBillingRecovery() {
  if (globalThis.__hanziRecoveryStarted) return;
  globalThis.__hanziRecoveryStarted = true;
  async function tick() {
    try {
      await recoverBilling();
    } catch (error) {
      console.error("Billing recovery failed", error instanceof Error ? error.name : "unknown");
    } finally {
      setTimeout(tick, minute).unref();
    }
  }
  setTimeout(tick, 10_000).unref();
}
