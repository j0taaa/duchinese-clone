import type { Prisma } from "@/lib/generated/prisma/client";

export const publicStoryVisibilities = ["public_seeded", "public_user"] as const;

export function visibleStoriesWhere(userId?: string | null): Prisma.StoryWhereInput {
  const publicStories = { visibility: { in: [...publicStoryVisibilities] } };
  return userId ? { OR: [publicStories, { authorUserId: userId }] } : publicStories;
}
