import { isDatabaseUnavailable } from "@/lib/db-availability";
import { Prisma } from "@/lib/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { STORY_ACTIVITY_WINDOW_MS } from "@/lib/story-activity";
import { visibleStoriesWhere } from "@/lib/story-visibility";

const FLUSH_INTERVAL_MS = 60_000;
const SHUTDOWN_FLUSH_DELAY_MS = 5_000;
const FLUSH_BATCH_SIZE = 16;
const MAX_RECENT_VIEWS = 10_000;

type ViewBuffer = {
  counts: Map<string, number>;
  recentViews: Map<string, number>;
  timer?: ReturnType<typeof setInterval>;
  flush?: Promise<void>;
};

declare global {
  var __hanzilaneViewBuffer: ViewBuffer | undefined;
}

const buffer: ViewBuffer = globalThis.__hanzilaneViewBuffer ??= {
  counts: new Map(),
  recentViews: new Map(),
};

function isRetryable(error: unknown) {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError)) return true;
  if (error.code === "P2010") {
    // Prisma's Postgres adapter nests the SQLSTATE in the driver error.
    const driverError = error.meta?.driverAdapterError;
    const cause = driverError instanceof Error ? driverError.cause : undefined;
    const code = cause && typeof cause === "object" && "originalCode" in cause
      ? cause.originalCode
      : error.meta?.code;

    if (typeof code === "string") {
      return ["08", "40", "53"].includes(code.slice(0, 2)) ||
        ["55P03", "57014", "57P01", "57P02", "57P03"].includes(code);
    }
  }
  return !["P2000", "P2002", "P2003", "P2004", "P2011", "P2020", "P2025"].includes(error.code);
}

function incrementView(storyId: string, count: number) {
  buffer.counts.set(storyId, (buffer.counts.get(storyId) ?? 0) + count);
}

async function flushSnapshot() {
  const pending = [...buffer.counts];
  const failed: typeof pending = [];
  buffer.counts.clear();

  for (let start = 0; start < pending.length; start += FLUSH_BATCH_SIZE) {
    const batch = pending.slice(start, start + FLUSH_BATCH_SIZE);
    const results = await Promise.allSettled(batch.map(([storyId, count]) =>
      prisma.$executeRaw`
        INSERT INTO "story_view" (id, "storyId", "viewCount", "updatedAt")
        SELECT gen_random_uuid()::text, id, ${count}, NOW()
        FROM "story" WHERE id = ${storyId}
        FOR KEY SHARE
        ON CONFLICT ("storyId")
        DO UPDATE SET "viewCount" = "story_view"."viewCount" + EXCLUDED."viewCount", "updatedAt" = NOW()
      `
    ));

    results.forEach((result, index) => {
      if (result.status === "fulfilled") return;
      const retryable = isRetryable(result.reason);
      if (retryable) failed.push(batch[index]!);
      console.error(`[view-buffer] Failed to persist views. Retry: ${retryable}`, result.reason);
    });
  }

  for (const [storyId, count] of failed) {
    incrementView(storyId, count);
  }
}

function flushToDatabase() {
  if (buffer.counts.size === 0 || buffer.flush) return buffer.flush;

  buffer.flush = flushSnapshot().finally(() => {
    buffer.flush = undefined;
  });
  return buffer.flush;
}

function startFlushTimer() {
  if (buffer.timer) return;
  buffer.timer = setInterval(flushToDatabase, FLUSH_INTERVAL_MS);
  buffer.timer.unref();
  process.once("SIGTERM", gracefulShutdown);
  process.once("SIGINT", gracefulShutdown);
}

export async function trackView(storyId: string, userId?: string): Promise<boolean> {
  const story = await prisma.story.findFirst({
    where: { id: storyId, ...visibleStoriesWhere(userId) },
    select: { id: true },
  });
  if (!story) return false;

  if (userId) {
    const now = Date.now();
    const cutoff = now - STORY_ACTIVITY_WINDOW_MS;
    const key = JSON.stringify([userId, storyId]);
    const recent = buffer.recentViews;
    if ((recent.get(key) ?? 0) > cutoff) return true;

    recent.delete(key);
    recent.set(key, now);
    for (const [oldestKey, timestamp] of recent) {
      if (timestamp > cutoff && recent.size <= MAX_RECENT_VIEWS) break;
      recent.delete(oldestKey);
    }
  }

  incrementView(storyId, 1);
  startFlushTimer();
  return true;
}

export async function getViewCount(storyId: string): Promise<number> {
  const counts = await getViewCounts([storyId]);
  return counts.get(storyId) ?? 0;
}

export async function getViewCounts(storyIds: string[]): Promise<Map<string, number>> {
  if (!storyIds.length) return new Map<string, number>();
  const records = await prisma.storyView.findMany({
    where: { storyId: { in: storyIds } },
    select: { storyId: true, viewCount: true },
  }).catch((error) => {
    if (!isDatabaseUnavailable(error)) throw error;
    return [];
  });

  const persisted = new Map(records.map(({ storyId, viewCount }) => [storyId, viewCount]));
  return new Map(storyIds.map((id) => [
    id,
    (persisted.get(id) ?? 0) + (buffer.counts.get(id) ?? 0),
  ]));
}

async function gracefulShutdown() {
  clearInterval(buffer.timer);
  const timeout = new Promise((resolve) => setTimeout(resolve, SHUTDOWN_FLUSH_DELAY_MS));
  await Promise.race([
    (async () => {
      await buffer.flush;
      await flushToDatabase();
    })(),
    timeout,
  ]);
}
