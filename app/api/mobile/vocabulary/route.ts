import { createHash } from "node:crypto";
import { NextResponse } from "next/server";

import { mobileOptions, withMobileCors } from "@/lib/mobile-api";
import { serializeVocabularyLevels } from "@/lib/mobile-serialization";
import { getVocabularyLevelGroups } from "@/lib/vocabulary";

export const OPTIONS = mobileOptions;

let catalog: { json: string; etag: string } | undefined;

// Never include account activity in this public, reusable representation.
export function GET(request: Request) {
  if (!catalog) {
    const json = JSON.stringify(serializeVocabularyLevels(getVocabularyLevelGroups()));
    catalog = { json, etag: '"' + createHash("sha256").update(json).digest("hex") + '"' };
  }
  const unchanged = request.headers.get("If-None-Match") === catalog.etag;
  return withMobileCors(request, new NextResponse(unchanged ? null : catalog.json, {
    status: unchanged ? 304 : 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=0, must-revalidate",
      ETag: catalog.etag,
    },
  }));
}
