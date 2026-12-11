BEGIN;

CREATE TABLE "ai_generation_request" (
  "id" TEXT NOT NULL,
  "userId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "activeUntil" TIMESTAMP(3),

  CONSTRAINT "ai_generation_request_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "ai_generation_request_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "ai_generation_request_createdAt_idx"
  ON "ai_generation_request"("createdAt");
CREATE INDEX "ai_generation_request_userId_createdAt_idx"
  ON "ai_generation_request"("userId", "createdAt");
CREATE INDEX "ai_generation_request_userId_activeUntil_idx"
  ON "ai_generation_request"("userId", "activeUntil");

ALTER TABLE "ai_usage_event" ADD COLUMN "generationRequestId" TEXT;
ALTER TABLE "ai_usage_event" ADD CONSTRAINT "ai_usage_event_generationRequestId_fkey"
  FOREIGN KEY ("generationRequestId") REFERENCES "ai_generation_request"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE INDEX "ai_usage_event_generationRequestId_idx"
  ON "ai_usage_event"("generationRequestId");

COMMIT;
