import { prisma } from "@/lib/prisma";
import { getServerSession } from "@/lib/session";
import { visibleStoriesWhere } from "@/lib/story-visibility";

export async function GET(request: Request) {
  const term = new URL(request.url).searchParams.get("term");
  if (!term || !/^\p{Script=Han}{1,128}$/u.test(term)) return new Response(null, { status: 400 });
  const session = await getServerSession();
  const stories = await prisma.story.findMany({
    where: { ...visibleStoriesWhere(session?.user.id), hanziTerms: { some: { term } } },
    select: { slug: true, titleTranslation: true, hskLevel: true },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 5,
  });
  return Response.json(stories, { headers: { "Cache-Control": "private, no-store" } });
}
