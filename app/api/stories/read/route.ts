import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/session";
import { storyProgressSchema } from "@/lib/story-activity";
import { markStoryRead } from "@/lib/story-service";

export async function POST(request: Request) {
  const session = await getServerSession();

  if (!session) {
    return NextResponse.json({ ok: true, skipped: true });
  }

  const parsed = storyProgressSchema.safeParse(await request.json().catch(() => ({})));

  if (!parsed.success) {
    return NextResponse.json(
      { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid body." },
      { status: 400 },
    );
  }

  if (!await markStoryRead(session.user.id, parsed.data.storyId, parsed.data)) {
    return NextResponse.json({ ok: false, error: "Story not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
