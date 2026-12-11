import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { SignOutButton } from "@/components/sign-out-button";
import { requireServerSession } from "@/lib/session";

export default async function SettingsPage() {
  const { user } = await requireServerSession();

  return (
    <main className="flex-1">
      <AppHeader active="profile" />

      <PageContainer width="narrow">
        <PageHeader title="Settings" />
        <div className="flex flex-col gap-12 pb-12">
          <section>
            <SectionHeader title="Account" />
            <div className="rounded-2xl border border-border bg-card p-5 shadow-card sm:p-6">
              <dl className="grid gap-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">Name</dt>
                  <dd className="mt-1 wrap-break-word font-medium">{user.name}</dd>
                </div>
                <div className="min-w-0">
                  <dt className="text-sm text-muted-foreground">Email</dt>
                  <dd className="mt-1 wrap-break-word font-medium">{user.email}</dd>
                </div>
              </dl>
              <div className="mt-5 border-t border-border pt-4">
                <SignOutButton />
              </div>
            </div>
          </section>
          <section>
            <SectionHeader title="Story generation" description="View the active model and your generation history." />
            <Link
              href="/profile#ai-usage"
              prefetch={false}
              className="inline-flex h-10 items-center gap-2 rounded-full border border-border bg-surface px-5 text-sm font-medium transition-colors hover:bg-muted"
            >
              Model and usage <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </section>
        </div>
      </PageContainer>
    </main>
  );
}
