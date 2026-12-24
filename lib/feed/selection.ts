import { columns } from "@/lib/feed/shorts";
import { bySlug } from "@/lib/feed/episodes";
import type { History } from "@/lib/feed/model";
import type { AppStory } from "@/lib/stories";

type Candidate = Pick<AppStory, "id" | "slug" | "isSeeded" | "title" | "summary" | "type" | "excerpt" | "seriesGroupSlug" | "seriesEpisode">;

const motifs: Record<string, string> = {
  "who-is-at-home": "animal", "the-missing-minute": "animal",
  "tomorrows-message": "double", "the-wrong-floor": "double",
  "one-more-bowl": "misread", "the-unwritten-review": "double",
  "subway-ride": "directions", "coffee-chat": "invitation",
  "a-borrowed-balcony": "exchange", "what-the-map-omitted": "discovery",
  "learning-to-cook": "first-time", "first-visit-to-the-gym": "first-time",
  "a-different-route": "discovery", "morning-market": "routine",
  "park-lunch": "routine", "late-night-convenience-store": "reflection",
  "weekend-bookshelf": "reflection", "rainy-notes": "reflection",
};

const signals: [RegExp, string][] = [
  [/过去的我|未来的我|另一个我|time travel|future self|doppelg[aä]nger|from tomorrow/i, "double"],
  [/猫|狗|宠物|\b(cat|dog|pet)\b/i, "animal"],
  [/错|误会|wrong|misunderst|mistak/i, "misread"],
  [/邀请|约会|invite|date night/i, "invitation"],
  [/第一次|first time|first day/i, "first-time"],
  [/发现|秘密|mystery|discover|secret/i, "discovery"],
  [/价格|谈判|negotiat|bargain|discount/i, "negotiation"],
  [/交换|借|exchange|borrow/i, "exchange"],
];

const colors = ["indigo", "mint", "berry", "ice", "lime", "sun"];
export function profile(row: Candidate) {
  const episode = row.isSeeded ? bySlug.get(row.slug) : undefined;
  const column = row.isSeeded ? columns.find(c => c.slug === row.slug) : undefined;
  const text = row.title + " " + row.summary + " " + row.excerpt;
  const motif = episode?.motif ?? column?.motif ?? (row.isSeeded ? motifs[row.slug] : undefined)
    ?? signals.find(([pattern]) => pattern.test(text))?.[1] ?? "other";
  const format = episode?.format ?? (motif === "double" ? "mystery" : row.type);
  const tone = episode?.tone ?? column?.tone ?? colors[Array.from(row.slug).reduce((sum, c) => sum + c.charCodeAt(0), 0) % colors.length];
  const plain = (row.title + row.excerpt + row.summary).toLowerCase().replace(/[^\p{L}]/gu, "");
  const pairs = new Set<string>();
  for (let k = 1; k < plain.length; k++) pairs.add(plain.slice(k - 1, k + 1));
  return { id: row.id, format, tone, motif, pairs, group: row.seriesGroupSlug,
    interactive: !!episode, serial: (episode?.rounds.length ?? 0) >= 8,
    sequel: !row.isSeeded && (row.seriesEpisode ?? 0) > 1, community: !row.isSeeded };
}

type Profile = ReturnType<typeof profile>;
function overlap(a: Profile, b: Profile) {
  let shared = 0;
  for (const pair of a.pairs) if (b.pairs.has(pair)) shared++;
  return shared / Math.max(1, Math.min(a.pairs.size, b.pairs.size));
}

export function similarity(a: Profile, b: Profile) {
  if (a.id === b.id) return 1;
  const structure = Number(a.motif !== "other" && a.motif === b.motif) * .48
    + Number(a.format === b.format) * .18 + Number(Boolean(a.group) && a.group === b.group) * .23;
  return Math.min(1, structure + overlap(a, b) * .9);
}

export function selectBatch(
  rows: Candidate[], history: History, ahead: string[], completed: Set<string>,
  count: number, resume: boolean | string = false, random = Math.random,
) {
  const candidates = rows.map(profile);
  const profiles = new Map(candidates.map(p => [p.id, p]));
  const recent = [...history.recent, ...ahead];
  const find = (ids: string[]) => ids.flatMap(id => profiles.get(id) ?? []);
  const liked = find(history.liked);
  const skipped = find(history.skipped);
  const focus = new Set(rows.filter(row => history.focus?.some(word => row.excerpt.includes(word))).map(row => row.id));
  const chosen: string[] = [];
  if (resume) {
    const requested = rows.find(row => row.isSeeded && row.slug === resume);
    const saved = requested ?? [history.cue, ...(history.paused ?? [])].find(cue => cue && !history.skipped.includes(cue.id) && profiles.has(cue.id));
    if (saved) chosen.push(saved.id);
  }
  while (chosen.length < count) {
    const seen = [...recent, ...chosen];
    const last = find(seen).slice(-4).reverse();
    const pool = candidates.filter(c => !c.sequel && !chosen.includes(c.id) && !ahead.includes(c.id));
    if (!pool.length) break;
    const explore = random() < .2;
    const ranked = pool.map(c => {
      const age = seen.lastIndexOf(c.id);
      const fatigue = last.reduce((sum, l, i) => sum + similarity(c, l) * 10 / (1 + i * 2), 0);
      const affinity = (list: Profile[]) => list.reduce((n, p) => n + Number(p.format === c.format) + Number(p.motif === c.motif), 0);
      const score = (age < 0 ? 0 : -50 - age * 3) - fatigue
        - (last[0]?.tone === c.tone ? 4 : 0) - (last[0]?.format === c.format ? 3 : 0)
        - (completed.has(c.id) ? 3 : 0)
        + (explore ? 0 : Math.max(-3, Math.min(3, affinity(liked) - affinity(skipped))))
        + (focus.has(c.id) ? 1.5 : 0)
        + (c.serial && !seen.length ? 30 : 0)
        + (c.community ? 3 : 0) + (c.interactive ? 1 : 0) + random() * 2;
      return { id: c.id, score };
    });
    ranked.sort((a, b) => b.score - a.score);
    chosen.push(ranked[0].id);
  }
  return chosen;
}
