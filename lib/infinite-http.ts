import { NextResponse } from "next/server";
import { z } from "zod";

import { generationErrorResponse, readGenerationJson } from "@/lib/ai-generation-http";
import { aiTierSchema } from "@/lib/ai-tiers";
import { buildReaderStory } from "@/lib/dictionary";
import { resolveNextInfiniteStory } from "@/lib/infinite-feed";
import { serializeStory } from "@/lib/mobile-serialization";
import { getRequestSession, getServerSession } from "@/lib/session";
import { hskLevelValues } from "@/lib/stories";

const bodySchema = z.object({
  tier: aiTierSchema,
  hskLevel: z.enum(hskLevelValues),
  continuous: z.boolean().default(false),
  generate: z.boolean().default(false),
  excludeIds: z.array(z.string().min(1).max(128).regex(/^[a-zA-Z0-9_-]+$/)).max(40).default([]),
});

export async function infiniteResponse(request: Request, mobile: boolean) {
  try {
    const parsed = bodySchema.safeParse(await readGenerationJson(request));
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid lesson request." }, { status: 400 });
    }
    const session = await (mobile ? getRequestSession(request) : getServerSession());
    const result = await resolveNextInfiniteStory({
      userId: session?.user.id ?? null,
      ...parsed.data,
      requestKey: request.headers.get("Idempotency-Key"),
    });
    if (!result) {
      return NextResponse.json({
        ok: false, code: "NO_STORIES", error: "You’ve reached the end of the unread lessons at this level.",
      }, { status: 404 });
    }
    const { story, mode, targetHanzi } = result;
    return NextResponse.json({
      ok: true, mode, targetHanzi, completed: result.completed ?? false,
      ...(mobile ? { story: { ...serializeStory(story), sections: buildReaderStory(story).tokenizedSections } } : { storyId: story.id, readerStory: buildReaderStory(story) }),
    });
  } catch (error) {
    return generationErrorResponse(error, "Could not load the next lesson.", { ok: false, code: "GENERATION_FAILED" });
  }
}
