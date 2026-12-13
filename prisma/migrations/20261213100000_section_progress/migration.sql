ALTER TABLE "story_read"
    ADD COLUMN "lastSection" INTEGER NOT NULL DEFAULT 0,
    ADD COLUMN "sectionReads" JSONB NOT NULL DEFAULT '{}',
    ADD COLUMN "completedAt" TIMESTAMP(3);

-- Keep the previous library read markers for existing readers.
UPDATE "story_read" SET "completedAt" = "readAt";

CREATE TABLE "saved_word" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL REFERENCES "user"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    "word" TEXT NOT NULL,
    "pinyin" TEXT NOT NULL,
    "definition" TEXT NOT NULL,
    "sentence" TEXT NOT NULL,
    "streak" INTEGER NOT NULL DEFAULT 0,
    "dueAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "saved_word_userId_word_pinyin_key" ON "saved_word"("userId", "word", "pinyin");
CREATE INDEX "saved_word_userId_dueAt_idx" ON "saved_word"("userId", "dueAt");
