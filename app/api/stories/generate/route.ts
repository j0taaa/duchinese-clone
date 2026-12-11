import { NextResponse } from "next/server";

import { getServerSession } from "@/lib/session";
import { handleStoryGeneration } from "@/lib/story-generation";

export async function POST(request: Request) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return handleStoryGeneration(request, session.user.id);
}
