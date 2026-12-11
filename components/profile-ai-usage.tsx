import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";

import { EmptyState, SectionHeader } from "@/components/page";
import type { AiQuota } from "@/lib/ai-quota";
import {
  DEFAULT_OPENROUTER_CHAT_URL,
  DEFAULT_OPENROUTER_MODEL,
  getOpenRouterChatUrl,
  getOpenRouterModel,
} from "@/lib/openrouter-config";
import type { AiUsageProfileRow, AiUsageProfileSummary } from "@/lib/story-service";

function formatInt(value: number | null) {
  return value?.toLocaleString() ?? "—";
}

export function ProfileAiUsage({
  summary,
  recent,
  quota,
}: {
  summary: AiUsageProfileSummary;
  recent: AiUsageProfileRow[];
  quota: AiQuota;
}) {
  const model = getOpenRouterModel();
  const chatUrl = getOpenRouterChatUrl();
  const showDefaultsHint =
    model === DEFAULT_OPENROUTER_MODEL && chatUrl === DEFAULT_OPENROUTER_CHAT_URL;

  const stats = [
    { label: "Available today", value: `${quota.remaining} / ${quota.userLimit}` },
    { label: "Total tokens", value: formatInt(summary.totalTokens) },
    {
      label: "Prompt / completion tokens",
      value: `${formatInt(summary.totalPromptTokens)} / ${formatInt(summary.totalCompletionTokens)}`,
    },
    { label: "OpenRouter credits", value: summary.totalCostCredits?.toString() ?? "—" },
  ];

  return (
    <section id="ai-usage" className="min-w-0 scroll-mt-20">
      <SectionHeader
        title="AI generation"
        description="HanziLane records the tokens and credits OpenRouter reports for your generations. The project covers the cost."
      />

      <div className="space-y-6 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6">
        <dl className="grid grid-cols-2 gap-3">
          {stats.map(({ label, value }) => (
            <div key={label} className="min-w-0 rounded-xl bg-surface-sunken p-3 sm:p-4">
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 wrap-break-word text-xl font-semibold tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>

        <p className="text-sm text-muted-foreground">Daily generation limits reset at midnight UTC.</p>

        <div className="min-w-0 border-t border-border pt-5">
          <h3 className="text-base font-semibold">Active model</h3>
          <p className="mt-2 wrap-break-word font-mono text-sm">{model}</p>
          <p className="mt-1 wrap-break-word font-mono text-xs text-muted-foreground">{chatUrl}</p>
          {showDefaultsHint ? (
            <p className="mt-3 wrap-break-word text-xs text-muted-foreground">
              The server uses OpenRouter defaults. Set <code>OPENROUTER_MODEL</code> or{" "}
              <code>OPENROUTER_CHAT_URL</code> to change them.
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-8 space-y-3">
        <h3 className="text-base font-semibold">Recent activity</h3>
        {recent.length ? (
          <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4 shadow-card sm:px-5">
            {recent.map((row) => (
              <li key={row.id} className="py-4">
                <div className="flex flex-wrap items-center justify-between gap-x-4">
                  {row.story ? (
                    <Link
                      href={`/stories/${row.story.slug}`}
                      prefetch={false}
                      className="inline-flex min-h-9 min-w-0 items-center py-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                    >
                      <span className="wrap-break-word">{row.story.titleTranslation}</span>
                    </Link>
                  ) : (
                    <p className="text-sm font-medium">Provider request</p>
                  )}
                  <time dateTime={row.createdAt.toISOString()} className="text-xs tabular-nums text-muted-foreground">
                    {row.createdAt.toLocaleString()}
                  </time>
                </div>
                <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm">
                  <div>
                    <dt className="text-xs text-muted-foreground">Total tokens</dt>
                    <dd className="tabular-nums">{formatInt(row.totalTokens)}</dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">Prompt / completion</dt>
                    <dd className="tabular-nums">{formatInt(row.promptTokens)} / {formatInt(row.completionTokens)}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Credits</dt>
                    <dd className="wrap-break-word tabular-nums">{row.costCredits?.toString() ?? "—"}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Sparkles />}
            title="No generations recorded yet"
            action={
              <Link
                href="/generate"
                prefetch={false}
                className="inline-flex h-9 items-center gap-2 rounded-full border border-border bg-surface px-4 text-sm font-medium transition-colors hover:bg-muted"
              >
                Generate a lesson <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            }
          />
        )}
      </div>
    </section>
  );
}
