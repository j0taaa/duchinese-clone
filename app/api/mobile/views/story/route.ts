import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { getRequestSession } from "@/lib/session";
import { storyIdBodySchema } from "@/lib/story-activity";
import { trackView } from "@/lib/view-buffer";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  const parsed = storyIdBodySchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return mobileJson(request, { error: "Invalid request." }, { status: 400 });
  }

  const session = await getRequestSession(request);
  if (!await trackView(parsed.data.storyId, session?.user.id)) {
    return mobileJson(request, { error: "Story not found." }, { status: 404 });
  }

  return mobileJson(request, { ok: true });
}
