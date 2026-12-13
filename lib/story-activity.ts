import { z } from "zod";

export const STORY_ACTIVITY_WINDOW_MS = 5 * 60_000;

export const storyIdBodySchema = z.object({
  storyId: z.string().max(128).trim().min(1).refine((id) => !id.includes("\0")),
});

export const storyProgressSchema = storyIdBodySchema.extend({
  sectionIndex: z.int().nonnegative().optional(),
  completed: z.boolean().optional(),
});
