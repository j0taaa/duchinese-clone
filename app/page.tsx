import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { InfiniteFeed } from "@/components/infinite-feed";
import { sceneKey } from "@/lib/feed/model";
import { getServerSession } from "@/lib/session";
import { hskLevelValues } from "@/lib/stories";
import { loadFeed, readMemory } from "@/lib/feed/server";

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
  const snapshot = preferences.get(sceneKey(level, userId))?.value;
  const history = readMemory(snapshot);
  const start = typeof params.story === "string" && params.story ? params.story : true;
  const initial = await loadFeed(level, history, userId, [], start);

  return (
    <main className="flex h-dvh flex-col pt-[env(safe-area-inset-top)]">
      <AppHeader active="infinite" />
      <h1 className="sr-only">Feed</h1>
      <InfiniteFeed key={sceneKey(level, userId) + (snapshot ?? "") + start} snapshot={snapshot} userId={userId} initialLevel={level}
        initial={initial} history={history} restoreLegacyLevel={!requested && !saved} />
    </main>
  );
}
