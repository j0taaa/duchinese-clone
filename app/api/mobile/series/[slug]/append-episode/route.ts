import { mobileJson, mobileOptions, withMobileCors } from "@/lib/mobile-api";
import { handleSeriesAppend } from "@/lib/series-generation";
import { getRequestSession } from "@/lib/session";

export function OPTIONS(request: Request) {
  return mobileOptions(request);
}

export async function POST(request: Request, context: { params: Promise<{ slug: string }> }) {
  const session = await getRequestSession(request);
  if (!session) {
    return mobileJson(request, { error: "Unauthorized" }, { status: 401 });
  }
  const { slug } = await context.params;
  return withMobileCors(request, await handleSeriesAppend(request, slug, session.user.id));
}
