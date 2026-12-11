import { NextResponse } from "next/server";

import { handleSeriesAppend } from "@/lib/series-generation";
import { getServerSession } from "@/lib/session";

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const session = await getServerSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { slug } = await context.params;
  return handleSeriesAppend(request, slug, session.user.id);
}
