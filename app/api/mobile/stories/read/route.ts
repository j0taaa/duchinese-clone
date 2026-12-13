
import { mobileJson, mobileOptions } from "@/lib/mobile-api";
import { getRequestSession } from "@/lib/session";
import { storyProgressSchema } from "@/lib/story-activity";
import { markStoryRead } from "@/lib/story-service";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  const session = await getRequestSession(request);

  if (!session) {
    return mobileJson(request, { ok: true, skipped: true });
  }

  const parsed = storyProgressSchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return mobileJson(
      request,
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid body." },
      { status: 400 },
    );
  }

  if (!await markStoryRead(session.user.id, parsed.data.storyId, parsed.data)) {
    return mobileJson(request, { ok: false, error: "Story not found." }, { status: 404 });
  }
  return mobileJson(request, { ok: true });
}
