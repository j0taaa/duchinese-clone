import { buildReaderStory } from "@/lib/dictionary";
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { serializeStory } from "@/lib/mobile-serialization";
import { getRequestSession } from "@/lib/session";
import { getAccessibleStoryBySlug } from "@/lib/story-service";

export const OPTIONS = mobileOptions;

export async function GET(request: Request, context: { params: Promise<{ slug: string }> }) {
  const [{ slug }, session] = await Promise.all([context.params, getRequestSession(request)]);
  if (!session && request.headers.has("authorization")) {
    return mobileJson(request, { error: "Session expired. Sign in again." }, { status: 401 });
  }

  const story = await getAccessibleStoryBySlug(slug, session?.user.id);
  if (!story) return mobileJson(request, { error: "Lesson not found." }, { status: 404 });

  return mobileJson(request, {
    story: { ...serializeStory(story), sections: buildReaderStory(story).tokenizedSections },
  });
}
