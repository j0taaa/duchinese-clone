import type { Metadata } from "next";

import { PageContainer, PageHeader } from "@/components/page";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Offline",
};

export default function OfflinePage() {
  return (
    <main className="flex flex-1 items-center">
      <PageContainer width="narrow">
        <PageHeader
          title="You’re offline"
          description="Reconnect to keep reading, then reload this page."
        />
      </PageContainer>
    </main>
  );
}
