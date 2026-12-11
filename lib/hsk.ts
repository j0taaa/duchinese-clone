import type { AppStory, HskLevel } from "@/lib/stories";

// NOTE: keep this module dependency-free. It is imported by client components (cards, reader),
// so it must not pull in the `hanzi` dictionary package or the HSK word list.

export function getStoryHskLevel(story: Pick<AppStory, "hskLevel">) {
  return Number.parseInt(story.hskLevel, 10) || 1;
}

export function getStoryHskLabel(story: Pick<AppStory, "hskLevel">) {
  return `HSK${getStoryHskLevel(story)}`;
}

export function getHighestHskLevel(levels: HskLevel[]) {
  return levels.reduce<HskLevel>(
    (highest, current) =>
      Number.parseInt(current, 10) > Number.parseInt(highest, 10) ? current : highest,
    "1",
  );
}
