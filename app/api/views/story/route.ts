import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/session";
import { storyIdBodySchema } from "@/lib/story-activity";
import { trackView } from "@/lib/view-buffer";

export async function POST(request: Request) {
  const parsed = storyIdBodySchema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const session = await getServerSession();
  if (!await trackView(parsed.data.storyId, session?.user.id)) {
    return NextResponse.json({ error: "Story not found." }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
