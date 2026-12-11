"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { AiTierPicker, canAffordTier, GenerationIssueMessage, type GenerationIssue } from "@/components/ai-tier-picker";
import { Button } from "@/components/ui/button";

import type { AiTier } from "@/lib/generated/prisma/enums";
import type { GenerationOptions } from "@/shared/ai-tiers";

export function SeriesAppendNextEpisode({ seriesSlug, generationOptions }: {
  seriesSlug: string;
  generationOptions: GenerationOptions;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<GenerationIssue | null>(null);
  const [tier, setTier] = useState<AiTier>("free");
  const canGenerate = canAffordTier(generationOptions, tier, "series") &&
    (tier !== "free" || generationOptions.quota.remaining > 0);

  async function onGenerate() {
    if (loading || !canGenerate) return;
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/series/${encodeURIComponent(seriesSlug)}/append-episode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tier }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string; neededCoins?: number };

      if (!res.ok || !data.ok) {
        setError({ message: data.error ?? "Could not generate the episode.", neededCoins: data.neededCoins });
        router.refresh();
        return;
      }

      router.refresh();
    } catch {
      setError({ message: "Network error. Try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 rounded-2xl border border-border bg-surface-sunken p-4 sm:p-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h3 className="font-semibold tracking-tight">
            Continue the series
          </h3>
          <p className="text-sm text-muted-foreground">
            Generate a new episode using the earlier episodes as context.
          </p>
        </div>
        <Button
          type="button"
          size="lg"
          variant="outline"
          disabled={loading || !canGenerate}
          aria-busy={loading}
          onClick={() => void onGenerate()}
          className="self-start sm:self-auto"
        >
          {loading ? (
            <>
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
              Generating…
            </>
          ) : (
            <>
              <Sparkles aria-hidden="true" className="size-4 text-primary" />
              Generate next episode
            </>
          )}
        </Button>
      </div>
      <div className="mt-4">
        <AiTierPicker options={generationOptions} action="series" tier={tier} onChange={setTier} disabled={loading} />
      </div>
      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          <GenerationIssueMessage issue={error} />
        </p>
      ) : null}
    </div>
  );
}
