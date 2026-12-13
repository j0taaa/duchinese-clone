import type { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export async function getCoinBalance(userId: string, db: Pick<typeof prisma, "user"> = prisma) {
  const user = await db.user.findUniqueOrThrow({
    where: { id: userId },
    select: { coinBalance: true },
  });
  return user.coinBalance;
}

type CoinChange = {
  userId: string;
  delta: number;
} & (
  | { reason: "purchase"; coinPurchaseId: string }
  | { reason: "generation_debit" | "generation_refund"; generationRequestId: string }
  | { reason: "admin_adjustment"; note: string }
);

/** Applies the change and records its resulting balance in the same transaction. */
export async function applyCoinChange(tx: Prisma.TransactionClient, entry: CoinChange) {
  const [user] = await tx.user.updateManyAndReturn({
    where: {
      id: entry.userId,
      ...(entry.delta < 0 && { coinBalance: { gte: -entry.delta } }),
    },
    data: { coinBalance: { increment: entry.delta } },
    select: { coinBalance: true },
  });

  if (!user) return null;

  await tx.coinLedgerEntry.create({
    data: { ...entry, balanceAfter: user.coinBalance },
  });
  return user.coinBalance;
}
