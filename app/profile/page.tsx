import { Settings, UserRound } from "lucide-react";
import Link from "next/link";

import { AppHeader } from "@/components/app-header";
import { PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { ProfileAiUsage } from "@/components/profile-ai-usage";
import { SignOutButton } from "@/components/sign-out-button";
import { getGenerationOptions } from "@/lib/ai-quota";
import { requireServerSession } from "@/lib/session";
import {
  getAiUsageProfileData,
  getVocabularyReadStatsForUser,
  listReadStoryIdsForUser,
} from "@/lib/story-service";

export default async function ProfilePage() {
  const session = await requireServerSession();
  const { name, email, id } = session.user;
  const [usage, readStoryIds, vocabularyStats, generationOptions] = await Promise.all([
    getAiUsageProfileData(id),
    listReadStoryIdsForUser(id),
    getVocabularyReadStatsForUser(id),
    getGenerationOptions(id),
  ]);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase();

  return (
    <main className="flex-1">
      <AppHeader active="profile" />

      <PageContainer>
        <PageHeader title="Profile" />
        <div className="grid items-start gap-12 pb-12 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-8">
          <div className="min-w-0 space-y-6">
            <section aria-label="Account" className="rounded-2xl border border-border bg-card p-5 shadow-card">
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent text-lg font-semibold text-accent-foreground"
                >
                  {initials || <UserRound className="size-5" />}
                </div>
                <div className="min-w-0">
                  <h2 className="wrap-break-word text-lg font-semibold tracking-tight">{name}</h2>
                  <p className="wrap-break-word text-sm text-muted-foreground">{email}</p>
                </div>
              </div>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link
                  href="/settings"
                  prefetch={false}
                  className="inline-flex h-10 items-center gap-2 rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <Settings className="size-4" aria-hidden="true" /> Settings
                </Link>
                <SignOutButton />
              </div>
            </section>

            <section>
              <SectionHeader title="Reading activity" />
              <dl className="grid grid-cols-2 gap-3">
                <div className="min-w-0 rounded-xl border border-border bg-card p-3">
                  <dt className="text-sm text-muted-foreground">Stories read</dt>
                  <dd className="mt-1 wrap-break-word text-xl font-semibold tabular-nums">{readStoryIds.length.toLocaleString()}</dd>
                </div>
                <div className="min-w-0 rounded-xl border border-border bg-card p-3">
                  <dt className="text-sm text-muted-foreground">Characters seen</dt>
                  <dd className="mt-1 wrap-break-word text-xl font-semibold tabular-nums">{vocabularyStats.size.toLocaleString()}</dd>
                </div>
              </dl>
            </section>
          </div>

          <ProfileAiUsage summary={usage.summary} recent={usage.recent} generationOptions={generationOptions} />
        </div>
      </PageContainer>
    </main>
  );
}
