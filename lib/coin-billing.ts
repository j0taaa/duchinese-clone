import "server-only";

import { z } from "zod";

import { getAiTierOptions } from "@/lib/ai-tiers";
import { applyCoinChange } from "@/lib/coins";
import type { CoinPurchase, Prisma } from "@/lib/generated/prisma/client";
import {
  cancelJaymoneyCharge,
  createJaymoneyCharge,
  getJaymoneyCharge,
  getJaymoneyConfig,
  JaymoneyError,
  type JaymoneyCharge,
} from "@/lib/jaymoney";
import { prisma } from "@/lib/prisma";
import type { CoinPackOption, PurchaseDetails } from "@/shared/coin-purchases";

export const coinPacks = [
  { id: "starter", label: "Starter", coins: 100, amountCents: 1_000 },
  { id: "popular", label: "Popular", coins: 300, amountCents: 2_500 },
  { id: "best", label: "Best value", coins: 650, amountCents: 5_000 },
] as const satisfies readonly CoinPackOption[];

export const createPurchaseSchema = z.object({
  packId: z.enum(coinPacks.map((pack) => pack.id)),
  payerName: z.string().trim()
    .min(3, "Enter the Pix account holder’s full name.")
    .max(120, "The account holder’s name can have up to 120 characters."),
});

const PURCHASE_LOCK = 1_872_400_102;
const CREATE_COOLDOWN_MS = 15_000;
const PURCHASES_PER_HOUR = 5;

export class BillingError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

function requireJaymoneyConfig() {
  const config = getJaymoneyConfig();
  if (!config) throw new BillingError(503, "Coin purchases are currently unavailable.");
  return config;
}

export function checkoutAvailable() {
  return Boolean(getJaymoneyConfig() && process.env.JAYMONEY_WEBHOOK_SECRET?.trim() &&
    process.env.OPENROUTER_API_KEY?.trim() && getAiTierOptions().some(tier => tier.id !== "free" && tier.available));
}

function chargeMatchesPurchase(purchase: CoinPurchase, charge: JaymoneyCharge) {
  return (
    (!purchase.jaymoneyChargeId || charge.id === purchase.jaymoneyChargeId) &&
    charge.project === purchase.project &&
    charge.livemode === purchase.livemode &&
    charge.amount === purchase.amountCents &&
    charge.amount_exact <= charge.amount &&
    (purchase.amountExactCents === null || charge.amount_exact === purchase.amountExactCents) &&
    charge.metadata?.purchase_id === purchase.id &&
    charge.metadata.user_id === purchase.userId &&
    charge.metadata.pack_id === purchase.packId
  );
}

function chargeFields(charge: JaymoneyCharge) {
  return {
    jaymoneyChargeId: charge.id,
    amountExactCents: charge.amount_exact,
    brcode: charge.brcode,
    checkoutUrl: charge.checkout_url,
    qrCodeUrl: charge.qr_code_url,
    expiresAt: new Date(charge.expires_at),
    nameMismatch: charge.name_mismatch,
  };
}

async function applyCharge(tx: Prisma.TransactionClient, purchase: CoinPurchase, charge: JaymoneyCharge) {
  if (!chargeMatchesPurchase(purchase, charge)) {
    throw new BillingError(502, "Could not verify the Pix charge.");
  }
  const fields = chargeFields(charge);

  if (charge.status === "paid") {
    const credit = await tx.coinPurchase.updateMany({
      where: { id: purchase.id, creditedAt: null },
      data: {
        ...fields,
        status: "paid",
        paidAt: charge.paid_at ? new Date(charge.paid_at) : null,
        creditedAt: new Date(),
      },
    });

    if (credit.count) {
      const balance = await applyCoinChange(tx, {
        userId: purchase.userId,
        delta: purchase.coins,
        reason: "purchase",
        coinPurchaseId: purchase.id,
      });
      if (balance === null) throw new Error("Purchase owner missing.");
    }
  } else {
    // A delayed pending response must never overwrite an expired, canceled, or paid purchase.
    await tx.coinPurchase.updateMany({
      where: {
        id: purchase.id,
        status: "pending",
        ...(charge.status === "pending" && { jaymoneyChargeId: null }),
      },
      data: { ...fields, status: charge.status },
    });
  }

  return tx.coinPurchase.findUniqueOrThrow({ where: { id: purchase.id } });
}

export async function reconcilePurchase(purchase: CoinPurchase) {
  if (purchase.status !== "pending" || !purchase.jaymoneyChargeId) return purchase;

  const config = requireJaymoneyConfig();
  if (config.project !== purchase.project || config.livemode !== purchase.livemode) {
    throw new BillingError(503, "This Pix purchase is unavailable with the current payment configuration.");
  }
  const charge = await getJaymoneyCharge(config, purchase.jaymoneyChargeId);
  return prisma.$transaction((tx) => applyCharge(tx, purchase, charge));
}

export async function cancelCoinPurchase(purchase: CoinPurchase) {
  if (purchase.status !== "pending") return purchase;
  if (!purchase.jaymoneyChargeId) throw new BillingError(409, "Pix setup must finish before you can cancel.");
  const config = requireJaymoneyConfig();
  if (config.project !== purchase.project || config.livemode !== purchase.livemode) {
    throw new BillingError(503, "This purchase is unavailable with the current payment configuration.");
  }
  try {
    await cancelJaymoneyCharge(config, purchase.jaymoneyChargeId);
  } catch (error) {
    // A payment or expiry can win a race with cancellation. Confirm its final state.
    if (!(error instanceof JaymoneyError)) throw error;
  }
  const current = await reconcilePurchase(purchase);
  if (current.status === "pending") throw new BillingError(409, "Pix cancellation has not been confirmed yet.");
  return current;
}

export async function createCoinPurchase(userId: string, input: z.infer<typeof createPurchaseSchema>) {
  const config = requireJaymoneyConfig();
  if (!checkoutAvailable()) throw new BillingError(503, "Coin purchases are currently unavailable.");
  const pack = coinPacks.find(({ id }) => id === input.packId);
  if (!pack) throw new BillingError(400, "Unknown coin pack.");

  for (;;) {
    const { purchase, claimed } = await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(${PURCHASE_LOCK}::int, hashtext(${userId}))`;
      const pending = await tx.coinPurchase.findFirst({ where: { userId, status: "pending" } });
      const now = new Date();

      if (pending) {
        if (pending.project !== config.project || pending.livemode !== config.livemode) {
          throw new BillingError(503, "A Pix purchase is pending under a different payment configuration.");
        }
        if (pending.packId !== pack.id || pending.payerName !== input.payerName) {
          return { purchase: pending, claimed: false };
        }
        const recentlyAttempted = pending.lastCreateAttemptAt &&
          now.getTime() - pending.lastCreateAttemptAt.getTime() < CREATE_COOLDOWN_MS;
        if (pending.jaymoneyChargeId || recentlyAttempted) return { purchase: pending, claimed: false };
        const purchase = await tx.coinPurchase.update({
          where: { id: pending.id },
          data: { lastCreateAttemptAt: now },
        });
        return { purchase, claimed: true };
      }

      const recent = await tx.coinPurchase.count({
        where: { userId, createdAt: { gte: new Date(now.getTime() - 3_600_000) } },
      });
      if (recent >= PURCHASES_PER_HOUR) {
        throw new BillingError(429, "Too many Pix purchases. Please try again later.");
      }

      const purchase = await tx.coinPurchase.create({
        data: {
          userId,
          packId: pack.id,
          coins: pack.coins,
          amountCents: pack.amountCents,
          payerName: input.payerName,
          project: config.project,
          livemode: config.livemode,
          lastCreateAttemptAt: now,
          nextCheckAt: new Date(now.getTime() + 60_000),
        },
      });
      return { purchase, claimed: true };
    });

    if (!claimed) {
      if (!purchase.jaymoneyChargeId) return purchase;

      const reconciled = await reconcilePurchase(purchase);
      if (reconciled.status === "expired" || reconciled.status === "canceled") continue;
      return reconciled;
    }

    return finishPixSetup(purchase);
  }
}

/** Retry only this reservation, always with its original provider idempotency key. */
export async function finishPixSetup(purchase: CoinPurchase) {
  const config = requireJaymoneyConfig();
  if (purchase.project !== config.project || purchase.livemode !== config.livemode) {
    throw new BillingError(503, "The Pix configuration changed.");
  }
  let charge: JaymoneyCharge;
  try {
    charge = await createJaymoneyCharge(config, purchase);
  } catch (error) {
    // JayMoney explicitly rejects these attempts before a charge is created.
    // For ambiguous failures, keep the reservation and retry with the same idempotency key.
    if (error instanceof JaymoneyError && (error.code === "amounts_exhausted" ||
      (error.status !== undefined && [400, 401, 403].includes(error.status)))) {
      await prisma.coinPurchase.updateMany({
        where: { id: purchase.id, status: "pending", jaymoneyChargeId: null },
        data: { status: "canceled" },
      });
    }
    throw error;
  }

  // Creation responses alone never authorize a credit.
  const verified = charge.status === "pending" ? charge : await getJaymoneyCharge(config, charge.id);
  if (verified.id !== charge.id) throw new BillingError(502, "Could not verify the Pix charge.");
  return prisma.$transaction((tx) => applyCharge(tx, purchase, verified));
}

export const webhookEventSchema = z.object({
  id: z.string().startsWith("evt_").max(128),
  type: z.string(),
  livemode: z.boolean(),
  data: z.object({
    project: z.string().nullish(),
    charge_id: z.string().startsWith("ch_").max(128).nullish(),
  }),
});

export async function processJaymoneyWebhook(event: z.infer<typeof webhookEventSchema>) {
  const config = requireJaymoneyConfig();

  if (event.livemode !== config.livemode || event.data.project !== config.project ||
      !event.data.charge_id || (event.type !== "charge.paid" && event.type !== "charge.expired")) return;
  if (await prisma.jaymoneyWebhookEvent.findUnique({ where: { id: event.id } })) return;

  // No transaction or row lock is held across a network request.
  const charge = await getJaymoneyCharge(config, event.data.charge_id);
  if (charge.id !== event.data.charge_id || charge.project !== config.project || charge.livemode !== config.livemode) {
    throw new BillingError(502, "Could not verify the webhook charge.");
  }
  if (charge.status === "pending" || (event.type === "charge.paid" && charge.status !== "paid")) {
    throw new BillingError(503, "The payment status has not been confirmed yet.");
  }

  await prisma.$transaction(async (tx) => {
    const inserted = await tx.jaymoneyWebhookEvent.createMany({
      data: { id: event.id },
      skipDuplicates: true,
    });
    if (!inserted.count) return;
    const purchaseId = charge.metadata?.purchase_id;
    const purchase = typeof purchaseId === "string"
      ? await tx.coinPurchase.findUnique({ where: { id: purchaseId } })
      : null;
    if (purchase) await applyCharge(tx, purchase, charge);
  });
}

export function purchaseDetails(purchase: CoinPurchase): PurchaseDetails {
  return {
    id: purchase.id,
    packId: purchase.packId,
    ...(purchase.status === "pending" && !purchase.jaymoneyChargeId ? { retryPayerName: purchase.payerName } : {}),
    coins: purchase.coins,
    status: purchase.status,
    amountExactCents: purchase.amountExactCents,
    brcode: purchase.brcode,
    checkoutUrl: purchase.checkoutUrl,
    qrCodeUrl: purchase.qrCodeUrl,
    expiresAt: purchase.expiresAt?.toISOString() ?? null,
  };
}
