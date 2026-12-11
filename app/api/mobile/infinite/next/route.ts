import { NextResponse } from "next/server";
import { z } from "zod";

import { AiGenerationError } from "@/lib/ai-generation-error";
import { generationErrorResponse, readGenerationJson } from "@/lib/ai-generation-http";
import { aiTierSchema } from "@/lib/ai-tiers";
import { resolveNextInfiniteStory } from "@/lib/infinite-feed";
import { mobileOptions, withMobileCors } from "@/lib/mobile-api";
import { serializeStory } from "@/lib/mobile-serialization";
import { getRequestSession } from "@/lib/session";
import { hskLevelValues } from "@/lib/stories";

const bodySchema = z.object({
  tier: aiTierSchema,
  hskLevel: z.enum(hskLevelValues),
});

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await readGenerationJson(request);
  } catch (error) {
    const response = generationErrorResponse(error, "Could not read the generation request.", { ok: false });
    return withMobileCors(request, response);
  }

  const parsed = bodySchema.safeParse(body);

  if (!parsed.success) {
    return withMobileCors(
      request,
      NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid body." },
        { status: 400 },
      ),
    );
  }

  const session = await getRequestSession(request);
  const result = await resolveNextInfiniteStory({
    userId: session?.user.id ?? null,
    hskLevel: parsed.data.hskLevel,
    tier: parsed.data.tier,
  });

  if (!result.ok) {
    const status = result.status ?? (result.code === "NO_STORIES" ? 404 : result.code === "INVALID_HSK" ? 400 : 503);
    const response = generationErrorResponse(
      new AiGenerationError(status, result.error, result.resetAt, result.neededCoins),
      result.error,
      { ok: false, code: result.code },
    );
    return withMobileCors(request, response);
  }

  return withMobileCors(
    request,
    NextResponse.json({
      ok: true,
      mode: result.mode,
      targetHanzi: result.targetHanzi,
      story: serializeStory(result.story),
    }),
  );
}
