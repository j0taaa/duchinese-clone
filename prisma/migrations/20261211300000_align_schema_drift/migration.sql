-- Align hand-written constraint names, a redundant index, and timestamp
-- precision with what prisma/schema.prisma expects. No data changes.

-- story_view: Prisma-style FK name, ON UPDATE CASCADE, millisecond timestamp.
-- The UNIQUE ("storyId") constraint already indexes storyId.
ALTER TABLE "story_view" DROP CONSTRAINT "story_view_storyId_story_id_fk";
DROP INDEX "story_view_storyId_idx";
ALTER TABLE "story_view" ALTER COLUMN "updatedAt" SET DATA TYPE TIMESTAMP(3);
ALTER TABLE "story_view" ADD CONSTRAINT "story_view_storyId_fkey"
  FOREIGN KEY ("storyId") REFERENCES "story"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ai_usage_event: Prisma-style FK names.
ALTER TABLE "ai_usage_event" RENAME CONSTRAINT "ai_usage_event_storyId_story_id_fk" TO "ai_usage_event_storyId_fkey";
ALTER TABLE "ai_usage_event" RENAME CONSTRAINT "ai_usage_event_userId_user_id_fk" TO "ai_usage_event_userId_fkey";
