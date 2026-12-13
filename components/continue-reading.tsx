import { BookOpen } from "lucide-react";
import Link from "next/link";

import { prisma } from "@/lib/prisma";
import { visibleStoriesWhere } from "@/lib/story-visibility";

export async function ContinueReading({ userId }: { userId?: string }) {
  if (!userId) return null;
  const latest = await prisma.storyRead.findFirst({
    where: { userId, completedAt: null, story: visibleStoriesWhere(userId) },
    orderBy: { readAt: "desc" },
    select: { lastSection: true, story: { select: { slug: true, title: true, titleTranslation: true } } },
  });
  if (!latest) return null;

  const section = latest.lastSection + 1;
  return (
    <Link
      href={`/stories/${latest.story.slug}#section-${section}`}
      prefetch={false}
      className="my-5 flex items-center gap-4 rounded-2xl border border-border bg-card px-5 py-4 shadow-card hover:bg-accent"
    >
      <BookOpen aria-hidden="true" className="size-5 shrink-0 text-primary" />
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">Continue reading · Section {section}</p>
        <p className="truncate font-semibold">
          <span lang="zh-Hans" className="font-reading">{latest.story.title}</span>
          {" · "}{latest.story.titleTranslation}
        </p>
      </div>
    </Link>
  );
}
