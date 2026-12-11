import { z } from "zod";

import type { LessonLength } from "@/lib/story-length-standards";
import { getHskLabel as getSharedHskLabel } from "@/shared/content-utils";
import {
  hskLevelValues,
  storyLevelValues,
  storyTypeValues,
  type HskLevel,
  type StoryLevel,
  type StoryType,
} from "@/shared/content-types";

export { storyTypeValues, storyLevelValues, hskLevelValues };
export const storyVisibilityValues = [
  "public_seeded",
  "private_user",
  "public_user",
] as const;

export type { StoryType, StoryLevel, HskLevel };
export type StoryVisibility = (typeof storyVisibilityValues)[number];
const storyLevelRank: Record<StoryLevel, number> = {
  beginner: 1,
  elementary: 2,
  intermediate: 3,
};

export const storySectionSchema = z.object({
  hanzi: z.string().min(1),
  pinyin: z.string().min(1),
  english: z.string().min(1),
});

export const storySectionsSchema = z.array(storySectionSchema).min(1);

export type StorySection = z.infer<typeof storySectionSchema>;

export type AppStory = {
  id: string;
  slug: string;
  title: string;
  titleTranslation: string;
  emojiTitle: string;
  summary: string;
  excerpt: string;
  hanziText: string;
  pinyinText: string;
  englishTranslation: string;
  sections: StorySection[];
  type: StoryType;
  hskLevel: HskLevel;
  level: StoryLevel;
  visibility: StoryVisibility;
  isSeeded: boolean;
  authorUserId: string | null;
  authorName: string | null;
  seriesGroupSlug: string | null;
  seriesEpisode: number | null;
  seriesTitle: string | null;
  seriesTitleTranslation: string | null;
  seriesSummary: string | null;
  /** Target length when the story was AI-generated; null for seeds and older rows. */
  lessonLength: LessonLength | null;
  createdAt: Date | string;
  updatedAt: Date | string;
};

export type StorySummary = Pick<AppStory,
  | "id"
  | "slug"
  | "title"
  | "titleTranslation"
  | "emojiTitle"
  | "summary"
  | "excerpt"
  | "hskLevel"
  | "isSeeded"
  | "authorName"
  | "seriesGroupSlug"
  | "seriesEpisode"
  | "seriesTitle"
  | "seriesTitleTranslation"
  | "seriesSummary"
  | "createdAt"
>;

export type SeedStory = Omit<
  AppStory,
  | "id"
  | "visibility"
  | "isSeeded"
  | "authorUserId"
  | "authorName"
  | "seriesGroupSlug"
  | "seriesEpisode"
  | "seriesTitle"
  | "seriesTitleTranslation"
  | "seriesSummary"
  | "lessonLength"
  | "createdAt"
  | "updatedAt"
  | "emojiTitle"
>;

export const storyLevelMeta: Record<
  StoryLevel,
  { label: string; dotClass: string; chipClass: string; hsk: string }
> = {
  beginner: {
    label: "Beginner",
    dotClass: "bg-hsk-1",
    chipClass: "border-hsk-1/25 bg-hsk-1/10 text-hsk-1",
    hsk: "HSK1",
  },
  elementary: {
    label: "Elementary",
    dotClass: "bg-hsk-3",
    chipClass: "border-hsk-3/25 bg-hsk-3/10 text-hsk-3",
    hsk: "HSK2",
  },
  intermediate: {
    label: "Intermediate",
    dotClass: "bg-hsk-5",
    chipClass: "border-hsk-5/25 bg-hsk-5/10 text-hsk-5",
    hsk: "HSK3",
  },
};

export const hskLevelMeta: Record<
  HskLevel,
  { label: string; dotClass: string; chipClass: string }
> = {
  "1": {
    label: "HSK 1",
    dotClass: "bg-hsk-1",
    chipClass: "border-hsk-1/25 bg-hsk-1/10 text-hsk-1",
  },
  "2": {
    label: "HSK 2",
    dotClass: "bg-hsk-2",
    chipClass: "border-hsk-2/25 bg-hsk-2/10 text-hsk-2",
  },
  "3": {
    label: "HSK 3",
    dotClass: "bg-hsk-3",
    chipClass: "border-hsk-3/25 bg-hsk-3/10 text-hsk-3",
  },
  "4": {
    label: "HSK 4",
    dotClass: "bg-hsk-4",
    chipClass: "border-hsk-4/25 bg-hsk-4/10 text-hsk-4",
  },
  "5": {
    label: "HSK 5",
    dotClass: "bg-hsk-5",
    chipClass: "border-hsk-5/25 bg-hsk-5/10 text-hsk-5",
  },
  "6": {
    label: "HSK 6",
    dotClass: "bg-hsk-6",
    chipClass: "border-hsk-6/25 bg-hsk-6/10 text-hsk-6",
  },
};

export function getLevelLabel(level: StoryLevel) {
  return storyLevelMeta[level].label;
}

export function getHskLabel(hskLevel: HskLevel) {
  return getSharedHskLabel(hskLevel);
}

export function compareStoryLevels(left: StoryLevel, right: StoryLevel) {
  return storyLevelRank[left] - storyLevelRank[right];
}

export function getHighestStoryLevel(levels: StoryLevel[]) {
  return levels.reduce<StoryLevel>(
    (highest, current) =>
      compareStoryLevels(current, highest) > 0 ? current : highest,
    "beginner",
  );
}

export function mapHskLevelToStoryLevel(hskLevel: HskLevel): StoryLevel {
  if (hskLevel === "1" || hskLevel === "2") {
    return "beginner";
  }

  if (hskLevel === "3" || hskLevel === "4") {
    return "elementary";
  }

  return "intermediate";
}
