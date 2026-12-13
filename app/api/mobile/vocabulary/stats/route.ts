import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { serializeVocabularyStats } from "@/lib/mobile-serialization";
import { getRequestSession } from "@/lib/session";
import { getVocabularyReadStatsForUser } from "@/lib/story-service";

export const OPTIONS = mobileOptions;

export async function GET(request: Request) {
  const session = await getRequestSession(request);
  if (!session) return mobileJson(request, { error: "Session expired. Sign in again." }, { status: 401 });
  const stats = await getVocabularyReadStatsForUser(session.user.id);
  return mobileJson(request, serializeVocabularyStats(stats));
}
