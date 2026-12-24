import { batchRequest, loadFeed } from "@/lib/feed/server";
import { readRequestBody, RequestBodyTooLarge } from "@/lib/request-body";
import { getServerSession } from "@/lib/session";

export async function POST(request: Request) {
  let input;
  try {
    input = batchRequest.parse(JSON.parse((await readRequestBody(request, 12288)).toString()));
  } catch (error) {
    return new Response(null, { status: error instanceof RequestBodyTooLarge ? 413 : 400 });
  }
  const session = await getServerSession();
  const { level, history, ahead, resume, nextOf } = input;
  return Response.json(await loadFeed(level, history, session?.user.id, ahead, resume, nextOf), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
