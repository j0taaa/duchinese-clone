import { Suspense } from "react";

import { AppHeader } from "@/components/app-header";
import { InfiniteFeed } from "@/components/infinite-feed";
import { PageContainer, PageHeader } from "@/components/page";
import { getGenerationOptions } from "@/lib/ai-quota";
import { getServerSession } from "@/lib/session";

export default async function InfinitePage() {
  const session = await getServerSession();
  const generationOptions = session ? await getGenerationOptions(session.user.id) : null;

  return (
    <main className="flex-1">
      <AppHeader active="infinite" />
      <PageContainer width="narrow">
        <Suspense fallback={<PageHeader title="Infinite" description="Loading Infinite…" />}>
          <InfiniteFeed userId={session?.user.id} generationOptions={generationOptions} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
