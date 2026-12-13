-- CreateEnum
CREATE TYPE "AiTier" AS ENUM ('free', 'standard', 'premium');

-- CreateEnum
CREATE TYPE "CoinLedgerReason" AS ENUM ('purchase', 'generation_debit', 'generation_refund', 'admin_adjustment');

-- CreateEnum
CREATE TYPE "CoinPurchaseStatus" AS ENUM ('pending', 'paid', 'expired', 'canceled');

-- AlterTable
ALTER TABLE "user" ADD COLUMN     "coinBalance" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "ai_generation_request" ADD COLUMN     "coinsCharged" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "tier" "AiTier" NOT NULL DEFAULT 'free';

-- CreateTable
CREATE TABLE "coin_ledger_entry" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" "CoinLedgerReason" NOT NULL,
    "balanceAfter" INTEGER NOT NULL,
    "note" TEXT,
    "generationRequestId" TEXT,
    "coinPurchaseId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "coin_ledger_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "coin_purchase" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "packId" TEXT NOT NULL,
    "coins" INTEGER NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "amountExactCents" INTEGER,
    "payerName" TEXT NOT NULL,
    "jaymoneyChargeId" TEXT,
    "project" TEXT NOT NULL,
    "livemode" BOOLEAN NOT NULL,
    "status" "CoinPurchaseStatus" NOT NULL DEFAULT 'pending',
    "brcode" TEXT,
    "checkoutUrl" TEXT,
    "qrCodeUrl" TEXT,
    "expiresAt" TIMESTAMP(3),
    "paidAt" TIMESTAMP(3),
    "creditedAt" TIMESTAMP(3),
    "nameMismatch" BOOLEAN,
    "lastCreateAttemptAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "coin_purchase_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jaymoney_webhook_event" (
    "id" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jaymoney_webhook_event_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "coin_ledger_entry_coinPurchaseId_key" ON "coin_ledger_entry"("coinPurchaseId");

-- CreateIndex
CREATE INDEX "coin_ledger_entry_userId_createdAt_idx" ON "coin_ledger_entry"("userId", "createdAt" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "coin_ledger_entry_generationRequestId_reason_key" ON "coin_ledger_entry"("generationRequestId", "reason");

-- CreateIndex
CREATE UNIQUE INDEX "coin_purchase_jaymoneyChargeId_key" ON "coin_purchase"("jaymoneyChargeId");

-- CreateIndex
CREATE INDEX "coin_purchase_userId_createdAt_idx" ON "coin_purchase"("userId", "createdAt" DESC);

-- CreateIndex
CREATE INDEX "ai_generation_request_tier_createdAt_idx" ON "ai_generation_request"("tier", "createdAt");

-- AddForeignKey
ALTER TABLE "coin_ledger_entry" ADD CONSTRAINT "coin_ledger_entry_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coin_ledger_entry" ADD CONSTRAINT "coin_ledger_entry_generationRequestId_fkey" FOREIGN KEY ("generationRequestId") REFERENCES "ai_generation_request"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coin_ledger_entry" ADD CONSTRAINT "coin_ledger_entry_coinPurchaseId_fkey" FOREIGN KEY ("coinPurchaseId") REFERENCES "coin_purchase"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coin_purchase" ADD CONSTRAINT "coin_purchase_userId_fkey" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Keep balances nonnegative, including writes outside the app.
ALTER TABLE "user" ADD CONSTRAINT "user_coin_balance_nonnegative" CHECK ("coinBalance" >= 0);

-- A reservation is pending while JayMoney creates the charge, too.
CREATE UNIQUE INDEX "coin_purchase_one_pending_per_user" ON "coin_purchase"("userId")
WHERE "status" = 'pending';
