"use client";

import { Loader2, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";

export function SeriesAppendNextEpisode({ seriesSlug }: { seriesSlug: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onGenerate() {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch(`/api/series/${encodeURIComponent(seriesSlug)}/append-episode`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };

      if (!res.ok || !data.ok) {
        setError(data.error ?? "Could not generate the episode.");
        return;
      }

      router.refresh();
    } catch {
      setError("Network error. Try again.");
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
          disabled={loading}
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
      {error ? (
        <p className="mt-3 text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
