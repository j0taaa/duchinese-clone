import { cookies } from "next/headers";
import { redirect } from "next/navigation";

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
    <InfiniteFeed
      key={userId ?? "guest"}
      userId={userId}
      initialLevel={level}
      restoreLegacyLevel={!requested && !saved}
      initialStory={first ? buildReaderStory(first.story) : null}
      completed={first?.completed}
    />
  );
}
