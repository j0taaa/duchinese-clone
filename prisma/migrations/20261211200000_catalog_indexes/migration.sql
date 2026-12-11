-- Narrow the infinite-feed candidate scan by level, standalone status, and visibility.
CREATE INDEX "story_hskLevel_seriesGroupSlug_visibility_idx"
ON "story"("hskLevel", "seriesGroupSlug", "visibility");
