import { ArrowLeft } from "lucide-react";
import Link from "next/link";

import { AppHeader, BrandMark } from "@/components/app-header";
import { PageContainer, PageHeader } from "@/components/page";

export default function NotFound() {
  return (
    <main className="flex-1">
      <AppHeader active="library" />

      <PageContainer width="narrow" className="pt-10 sm:pt-20">
        <div className="mx-auto max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-card sm:p-8">
          <BrandMark />
          <PageHeader
            title="Page not found"
            description="This page may have moved or be available only to its author."
            className="justify-center pb-5 pt-4 sm:justify-center sm:pt-4"
          />
          <Link
            href="/library"
            prefetch={false}
            className="inline-flex h-10 items-center gap-2 rounded-full bg-primary px-5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
          >
            <ArrowLeft className="size-4" aria-hidden="true" /> Back to the library
          </Link>
        </div>
      </PageContainer>
    </main>
  );
}
