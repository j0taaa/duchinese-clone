import { Suspense } from "react";

import { AppHeader } from "@/components/app-header";
import { InfiniteFeed } from "@/components/infinite-feed";
import { PageContainer, PageHeader } from "@/components/page";
import { getServerSession } from "@/lib/session";

export default async function InfinitePage() {
  const session = await getServerSession();

  return (
    <main className="flex-1">
      <AppHeader active="infinite" />
      <PageContainer width="narrow">
        <Suspense fallback={<PageHeader title="Infinite" description="Loading Infinite…" />}>
          <InfiniteFeed signedIn={Boolean(session)} />
        </Suspense>
      </PageContainer>
    </main>
  );
}
