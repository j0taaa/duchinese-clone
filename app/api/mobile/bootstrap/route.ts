import { getAiUsageProfileData, getVocabularyReadStatsForUser, listGeneratedStoriesForUser, listPublicStories, listReadStoryIdsForUser } from "@/lib/story-service";
import { getMobileCatalog } from "@/lib/mobile-catalog";
import { prisma } from "@/lib/prisma";
import { getRequestSession } from "@/lib/session";
import { getViewCounts } from "@/lib/view-buffer";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import {
  serializeSeriesFromStories,
  serializeStory,
  serializeUsageRows,
  serializeVocabularyLevels,
} from "@/lib/mobile-serialization";
import { getVocabularyLevelGroups, mergeVocabularyReadStats } from "@/lib/vocabulary";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function GET(request: Request) {
  const session = await getRequestSession(request);
  if (new URL(request.url).searchParams.get("v") === "2") {
    if (!session && (request.headers.has("authorization") || request.headers.has("x-mobile-session-token"))) {
      return mobileJson(request, { error: "Session expired. Sign in again." }, { status: 401 });
    }
    const user = session?.user;
    const [catalog, readStoryIds, usage, generations] = await Promise.all([
      getMobileCatalog(user?.id),
      user ? listReadStoryIdsForUser(user.id) : [],
      user ? getAiUsageProfileData(user.id) : null,
      user ? prisma.aiGenerationRequest.count({ where: { userId: user.id } }) : 0,
    ]);
    return mobileJson(request, {
      ...catalog,
      session: user ? { user: { id: user.id, name: user.name, email: user.email, image: user.image ?? null } } : null,
      readStoryIds,
      usage: serializeUsageRows(usage?.recent ?? []),
      usageSummary: {
        generations,
        totalTokens: usage?.summary.totalTokens ?? 0,
        promptTokens: usage?.summary.totalPromptTokens ?? 0,
        completionTokens: usage?.summary.totalCompletionTokens ?? 0,
        costCredits: usage?.summary.totalCostCredits?.toString() ?? "0",
      },
      generationAvailable: Boolean(process.env.OPENROUTER_API_KEY?.trim()),
    });
  }

  // Older clients require a complete snapshot until they adopt the v2 endpoints.
  const [publicStories, generatedStories, readStoryIds, usageProfile, vocabularyStats] =
    await Promise.all([
      listPublicStories(),
      session ? listGeneratedStoriesForUser(session.user.id) : Promise.resolve([]),
      session ? listReadStoryIdsForUser(session.user.id) : Promise.resolve<string[]>([]),
      session
        ? getAiUsageProfileData(session.user.id)
        : Promise.resolve({ summary: null, recent: [] }),
      session ? getVocabularyReadStatsForUser(session.user.id) : Promise.resolve(new Map()),
    ]);

  const publicSeries = serializeSeriesFromStories(publicStories);
  const generatedSeries = serializeSeriesFromStories(generatedStories);
  const allViewIds = [
    ...new Set([...publicStories.map((story) => story.id), ...generatedStories.map((story) => story.id)]),
  ];
  const viewCounts =
    allViewIds.length > 0 ? await getViewCounts(allViewIds) : new Map<string, number>();

  return mobileJson(request, {
    session: session
      ? {
          user: {
            id: session.user.id,
            name: session.user.name,
            email: session.user.email,
            image: session.user.image ?? null,
          },
        }
      : null,
    publicStories: publicStories.map(serializeStory),
    publicSeries,
    generatedStories: generatedStories.map(serializeStory),
    generatedSeries,
    readStoryIds,
    usage: serializeUsageRows(usageProfile.recent),
    vocabularyLevels: serializeVocabularyLevels(
      mergeVocabularyReadStats(getVocabularyLevelGroups(), vocabularyStats),
    ),
    storyViewCounts: Object.fromEntries(viewCounts),
  });
}
