import { NextResponse } from "next/server";

import { AiGenerationError } from "@/lib/ai-generation-error";

const MAX_BODY_BYTES = 8 * 1024;

export async function readGenerationJson(request: Request, allowEmpty = false): Promise<unknown> {
  if (Number(request.headers.get("content-length")) > MAX_BODY_BYTES) {
    throw new AiGenerationError(413, "Generation request is too large.");
  }

  const reader = request.body?.getReader();
  let bytes = 0;
  let body = "";
  const decoder = new TextDecoder("utf-8", { fatal: true });

  try {
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > MAX_BODY_BYTES) {
          void reader.cancel().catch(() => undefined);
          throw new AiGenerationError(413, "Generation request is too large.");
        }
        body += decoder.decode(value, { stream: true });
      }
      body += decoder.decode();
    }
    return allowEmpty && bytes === 0 ? undefined : JSON.parse(body);
  } catch (error) {
    if (error instanceof AiGenerationError) throw error;
    throw new AiGenerationError(400, "The request body must be valid JSON.");
  } finally {
    reader?.releaseLock();
  }
}

export function generationErrorResponse(error: unknown, fallback: string, extra = {}) {
  if (!(error instanceof AiGenerationError)) {
    console.error("AI generation failed", error);
    return NextResponse.json({ ...extra, error: fallback }, { status: 500 });
  }

  const headers = new Headers();
  if (error.resetAt) {
    headers.set("Retry-After", error.resetAt.toUTCString());
  }
  return NextResponse.json(
    { ...extra, error: error.message, ...(error.resetAt && { resetAt: error.resetAt.toISOString() }) },
    { status: error.status, headers },
  );
}
