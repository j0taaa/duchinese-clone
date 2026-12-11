import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import {
  lookupWordWithPinyin,
  MAX_DICTIONARY_PINYIN_LENGTH,
  MAX_DICTIONARY_WORD_LENGTH,
} from "@/lib/dictionary";

const lookupSchema = z.object({
  word: z.string().max(MAX_DICTIONARY_WORD_LENGTH).trim().min(1),
  pinyin: z.string().max(MAX_DICTIONARY_PINYIN_LENGTH).trim().nullable(),
});

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const parsed = lookupSchema.safeParse({
    word: params.get("word"),
    pinyin: params.get("pinyin"),
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid word or pinyin parameter." },
      { status: 400 },
    );
  }

  const { word, pinyin } = parsed.data;
  return NextResponse.json(lookupWordWithPinyin(word, pinyin || null));
}
