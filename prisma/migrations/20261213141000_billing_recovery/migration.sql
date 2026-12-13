ALTER TABLE "ai_generation_request"
    ADD COLUMN "requestKey" TEXT,
    ADD COLUMN "inputHash" TEXT,
    ADD COLUMN "resultSlug" TEXT;
CREATE UNIQUE INDEX "ai_generation_request_userId_requestKey_key" ON "ai_generation_request"("userId", "requestKey");
CREATE INDEX "ai_generation_request_activeUntil_idx" ON "ai_generation_request"("activeUntil");

ALTER TABLE "coin_purchase" ADD COLUMN "nextCheckAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP;
CREATE INDEX "coin_purchase_status_nextCheckAt_idx" ON "coin_purchase"("status", "nextCheckAt");
