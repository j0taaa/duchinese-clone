import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/session";
import { storyIdBodySchema } from "@/lib/story-activity";
import { markStoryRead } from "@/lib/story-service";

export async function POST(request: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const parsed = storyIdBodySchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid body." },
      { status: 400 },
    );
  }

  if (!await markStoryRead(session.user.id, parsed.data.storyId)) {
    return NextResponse.json({ ok: false, error: "Story not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
