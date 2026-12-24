import { readingSections } from "@/lib/feed/episodes";
import { z } from "zod";

import { tokenizeChineseTextWithPinyin } from "@/lib/dictionary";
import { prisma } from "@/lib/prisma";
import { readRequestBody, RequestBodyTooLarge } from "@/lib/request-body";
import { getServerSession } from "@/lib/session";
import { storySectionsSchema } from "@/lib/stories";
import { storyIdBodySchema } from "@/lib/story-activity";
import { visibleStoriesWhere } from "@/lib/story-visibility";
import { scheduleReview } from "@/lib/word-review";

const id = z.string().min(1).max(128);
const schema = z.discriminatedUnion("action", [
  storyIdBodySchema.extend({
    action: z.literal("save"),
    section: z.int().nonnegative(),
    index: z.int().nonnegative(),
    word: z.string().min(1).max(128),
  }),
  z.object({ action: z.literal("grade"), id, known: z.boolean() }),
  z.object({ action: z.literal("remove"), id }),
]);

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) return new Response(null, { status: 401 });
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return new Response(null, { status: 415 });
  }
  const userId = session.user.id;
  let input: z.infer<typeof schema>;
  try {
    input = schema.parse(JSON.parse((await readRequestBody(request, 2048)).toString()));
  } catch (error) {
    return new Response(null, { status: error instanceof RequestBodyTooLarge ? 413 : 400 });
  }

  if (input.action === "save") {
    const story = await prisma.story.findFirst({
      where: { id: input.storyId, ...visibleStoriesWhere(userId) },
      select: { sections: true, isSeeded: true, slug: true },
    });
    const section = story && readingSections(story, storySectionsSchema.parse(story.sections))[input.section];
    if (!section) return new Response(null, { status: 404 });
    const token = tokenizeChineseTextWithPinyin(section.hanzi, section.pinyin)[input.index];
    if (!token?.interactive || token.text !== input.word || !token.pinyin || !token.definition) {
      return new Response(null, { status: 409 });
    }
    const key = { userId, word: token.text, pinyin: token.pinyin };
    const context = { definition: token.definition, sentence: section.hanzi };
    await prisma.savedWord.upsert({
      where: { userId_word_pinyin: key },
      create: { ...key, ...context },
      update: context,
    });
  } else if (input.action === "remove") {
    await prisma.savedWord.deleteMany({ where: { id: input.id, userId } });
  } else {
    const card = await prisma.savedWord.findFirst({
      where: { id: input.id, userId, dueAt: { lte: new Date() } },
      select: { id: true, dueAt: true, streak: true },
    });
    if (!card) return new Response(null, { status: 409 });
    const outcome = await prisma.savedWord.updateMany({
      where: { id: card.id, userId, dueAt: card.dueAt },
      data: scheduleReview(card.streak, input.known, Date.now()),
    });
    if (!outcome.count) return new Response(null, { status: 409 });
  }
  return new Response(null, { status: 204 });
}
