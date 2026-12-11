BEGIN;

-- Keep the earliest copy at each episode number and move later copies
-- to unused numbers after the end of their series.
LOCK TABLE "story" IN SHARE ROW EXCLUSIVE MODE;

WITH ranked AS (
  SELECT "id", "seriesGroupSlug", "seriesEpisode",
         ROW_NUMBER() OVER (
           PARTITION BY "seriesGroupSlug", "seriesEpisode"
           ORDER BY "createdAt", "id"
         ) AS copy,
         MAX("seriesEpisode") OVER (PARTITION BY "seriesGroupSlug") AS last_episode
  FROM "story"
  WHERE "seriesGroupSlug" IS NOT NULL AND "seriesEpisode" IS NOT NULL
), renumbered AS (
  SELECT "id", last_episode + ROW_NUMBER() OVER (
    PARTITION BY "seriesGroupSlug"
    ORDER BY "seriesEpisode", copy
  ) AS episode
  FROM ranked
  WHERE copy > 1
)
UPDATE "story"
SET "seriesEpisode" = renumbered.episode
FROM renumbered
WHERE "story"."id" = renumbered."id";

DROP INDEX "story_seriesGroupSlug_seriesEpisode_idx";
CREATE UNIQUE INDEX "story_seriesGroupSlug_seriesEpisode_key"
  ON "story"("seriesGroupSlug", "seriesEpisode");

COMMIT;
