import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { PageContainer } from "@/components/page";
import { InfiniteFeed } from "@/components/infinite-feed";
import { buildReaderStory } from "@/lib/dictionary";
import { getServerSession } from "@/lib/session";
import { hskLevelValues } from "@/lib/stories";
import { findFeedLesson } from "@/lib/story-catalog";

export default async function Home({ searchParams }: PageProps<"/">) {
  const [params, preferences, session] = await Promise.all([searchParams, cookies(), getServerSession()]);
  if (params.q !== undefined || params.after !== undefined) {
    const query = new URLSearchParams();
    for (const name of ["q", "after", "hsk"]) {
      const value = params[name];
      if (typeof value === "string") query.set(name, value);
    }
    redirect("/library?" + query);
  }
  const requested = hskLevelValues.find((level) => level === params.hsk);
  const saved = hskLevelValues.find((level) => level === preferences.get("hanzi-level")?.value);
  const level = requested ?? saved ?? "1";
  const userId = session?.user.id;
  const last = preferences.get("hanzi-last-" + level)?.value;
  const first = await findFeedLesson({
    hskLevel: level, userId, continuous: true,
    excludeIds: last && /^[a-zA-Z0-9_-]{1,128}$/.test(last) ? [last] : [],
  });

  return (
    <main className="flex h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader active="infinite" />
      <PageContainer width="narrow" className="flex min-h-0 flex-1 flex-col pt-3 md:py-6!">
        <h1 className="sr-only">Feed</h1>
        <InfiniteFeed
          key={userId ?? "guest"}
          userId={userId}
          initialLevel={level}
          restoreLegacyLevel={!requested && !saved}
          initialStory={first ? buildReaderStory(first.story) : null}
          completed={first?.completed}
        />
      </PageContainer>
    </main>
  );
}
