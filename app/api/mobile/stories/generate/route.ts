import { mobileJson, mobileOptions, withMobileCors } from "@/lib/mobile-api";
import { getRequestSession } from "@/lib/session";
import { handleStoryGeneration } from "@/lib/story-generation";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  const session = await getRequestSession(request);
  if (!session) {
    return mobileJson(request, { error: "Unauthorized" }, { status: 401 });
  }
  return withMobileCors(request, await handleStoryGeneration(request, session.user.id));
}
