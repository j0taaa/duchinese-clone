import { z } from "zod";
import { isDatabaseUnavailable } from "@/lib/db-availability";
import { alignPinyin, buildReaderStory, tokenizeChineseTextWithPinyin } from "@/lib/dictionary";
import { bySlug, otherRoute, readingEdition } from "@/lib/feed/episodes";
import type { History, Lesson } from "@/lib/feed/model";
import { profile, selectBatch } from "@/lib/feed/selection";
import { prisma } from "@/lib/prisma";
import { getFallbackSeedStories, mapStory } from "@/lib/story-catalog";
import { hskLevelValues, type AppStory, type HskLevel } from "@/lib/stories";
import { visibleStoriesWhere } from "@/lib/story-visibility";

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,128}$/);
const cue = z.object({ id, part: z.int().min(0).max(10000), answers: z.array(z.union([z.literal(0), z.literal(1)])).max(64) });
const memory = z.object({
  recent: z.array(id).max(32),
  liked: z.array(id).max(6),
  skipped: z.array(id).max(6),
  focus: z.array(z.string().regex(/^\p{Script=Han}{1,10}$/u)).max(5).optional(),
  cue: cue.optional(),
  paused: z.array(cue).max(3).optional(),
});
export const batchRequest = z.object({
  level: z.enum(hskLevelValues),
  history: memory,
  ahead: z.array(id).max(4).default([]),
  resume: z.boolean().default(false),
  nextOf: id.optional(),
});

export function readMemory(cookie?: string): History {
  if (cookie) {
    try { return memory.parse(JSON.parse(cookie)); } catch { /* Ignore outdated preferences. */ }
  }
  return { recent: [], liked: [], skipped: [] };
}

function lesson(story: AppStory, history: History, completed: Set<string>, nextId?: string): Lesson {
  const episode = story.isSeeded ? bySlug.get(story.slug) : undefined;
  const { tone, format } = profile(story);
  // Both branches must come from the same edition during a seed rollout.
  const source = episode ? { ...story, sections: readingEdition(episode) } : story;
  const sections = [...buildReaderStory(source).tokenizedSections];
  if (episode) {
    for (const line of otherRoute(episode)) {
      sections.push({ ...line, tokens: tokenizeChineseTextWithPinyin(line.hanzi, line.pinyin) });
    }
  }
  // Keep the authored pronunciation (neutral tones and tone changes included).
  const prepared = sections.map(section => {
    const sounds = alignPinyin(section.hanzi, section.pinyin);
    let offset = 0;
    const tokens = section.tokens.map(token => {
      const count = token.text.match(/\p{Script=Han}/gu)?.length ?? 0;
      const pinyin = sounds.slice(offset, offset + count).join(" ").replace(/ r$/, "r");
      offset += count;
      return pinyin ? { ...token, pinyin } : token;
    });
    return { ...section, tokens };
  });
  return {
    id: story.id, slug: story.slug, label: story.titleTranslation, title: story.title,
    author: story.authorName, level: story.hskLevel,
    completed: completed.has(story.id), replay: history.recent.includes(story.id) || completed.has(story.id),
    sections: prepared, rounds: episode?.rounds.length ?? 0, callback: !!episode?.ending, format, tone, nextId,
  };
}

const catalogFields = {
  id: true, slug: true, title: true, summary: true, excerpt: true, isSeeded: true,
  type: true, seriesGroupSlug: true, seriesEpisode: true,
} as const;

export async function loadFeed(level: HskLevel, history: History, userId?: string, ahead: string[] = [], resume: boolean | string = false, nextOf?: string) {
  // Never add the viewer to this visibility predicate. Even the author's
  // unpublished lessons and later private episodes must stay out of this feed.
  const where = { ...visibleStoriesWhere(), hskLevel: level };
  try {
    // Bound ranking work without making an older bookmark or a sequel
    // disappear when the recent public catalog fills up.
    const rows = await prisma.story.findMany({
      where, select: catalogFields, orderBy: [{ isSeeded: "desc" }, { createdAt: "desc" }, { id: "asc" }], take: 400,
    });
    const full = rows.length === 400;
    if (full) {
      const missing = [nextOf, history.cue?.id, ...(history.paused ?? []).map(c => c.id)]
        .filter((id): id is string => !!id && !rows.some(r => r.id === id));
      if (missing.length) rows.push(...await prisma.story.findMany({
        where: { ...where, id: { in: missing } }, select: catalogFields,
      }));
    }
    async function sequel(id: string) {
      const row = rows.find(r => r.id === id);
      if (!row?.seriesGroupSlug || !row.seriesEpisode || row.isSeeded) return;
      const seriesGroupSlug = row.seriesGroupSlug;
      const seriesEpisode = row.seriesEpisode + 1;
      const found = rows.find(r => r.seriesGroupSlug === seriesGroupSlug && r.seriesEpisode === seriesEpisode);
      if (found || !full) return found?.id;
      const older = await prisma.story.findFirst({
        where: { ...where, seriesGroupSlug, seriesEpisode }, select: catalogFields,
      });
      if (older) rows.push(older);
      return older?.id;
    }
    const next = nextOf && await sequel(nextOf);
    const completed = new Set(userId ? (await prisma.storyRead.findMany({
      where: { userId, completedAt: { not: null }, storyId: { in: rows.map(r => r.id) } }, select: { storyId: true },
    })).map(r => r.storyId) : []);
    const ids = nextOf ? (next ? [next] : []) : selectBatch(rows, history, ahead, completed, 2, resume);
    const stories = await prisma.story.findMany({
      where: { ...where, id: { in: ids } }, include: { author: { select: { name: true } } },
    });
    const following = await Promise.all(ids.map(sequel));
    return ids.flatMap((id, index) => {
      const story = stories.find(s => s.id === id);
      return story ? [lesson(mapStory(story), history, completed, following[index])] : [];
    });
  } catch (error) {
    if (userId || nextOf || !isDatabaseUnavailable(error)) throw error;
    const rows = getFallbackSeedStories().filter(s => s.hskLevel === level);
    return selectBatch(rows, history, ahead, new Set(), 2, resume)
      .map(id => lesson(rows.find(r => r.id === id)!, history, new Set()));
  }
}
