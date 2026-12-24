import { allowFeedRequest } from "@/lib/feed/budget";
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
  const key = session ? "account:" + session.user.id : "guest:" + (request.headers.get("x-real-ip") ?? "local").slice(0, 64);
  if (!allowFeedRequest(key)) {
    return new Response(null, { status: 429, headers: { "Retry-After": "1", "Cache-Control": "no-store" } });
  }
  const { level, history, ahead, resume, nextOf } = input;
  return Response.json(await loadFeed(level, history, session?.user.id, ahead, resume, nextOf), {
    headers: { "Cache-Control": "private, no-store" },
  });
}
