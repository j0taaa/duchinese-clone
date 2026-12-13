import { NextResponse } from "next/server";

import { AiGenerationError } from "@/lib/ai-generation-error";

import { readRequestBody, RequestBodyTooLarge } from "@/lib/request-body";

const MAX_BODY_BYTES = 8 * 1024;

export async function readGenerationJson(request: Request, allowEmpty = false): Promise<unknown> {
  try {
    const body = await readRequestBody(request, MAX_BODY_BYTES);
    return allowEmpty && !body.length ? undefined : JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(body));
  } catch (error) {
    if (error instanceof RequestBodyTooLarge) {
      throw new AiGenerationError(413, "Generation request is too large.");
    }
    throw new AiGenerationError(400, "The request body must be valid JSON.");
  }
}

export function generationErrorResponse(error: unknown, fallback: string, extra = {}) {
  if (!(error instanceof AiGenerationError)) {
    console.error("AI generation failed", error);
    return NextResponse.json({ ...extra, error: fallback }, { status: 500 });
  }

  const headers = new Headers();
  if (error.status !== 429) headers.set("X-Generation-Status", "failed");
  if (error.resetAt) {
    headers.set("Retry-After", error.resetAt.toUTCString());
  }
  return NextResponse.json(
    {
      ...extra,
      error: error.message,
      ...(error.resetAt && { resetAt: error.resetAt.toISOString() }),
      ...(error.neededCoins !== undefined && { neededCoins: error.neededCoins }),
    },
    { status: error.status, headers },
  );
}
