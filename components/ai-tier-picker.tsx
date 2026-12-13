"use client";

import Link from "next/link";

import type { AiTier } from "@/lib/generated/prisma/enums";
import type { GenerationAction, GenerationOptions } from "@/shared/ai-tiers";

export function canAffordTier(options: GenerationOptions, tier: AiTier, action: GenerationAction) {
  const option = options.tiers.find((option) => option.id === tier);
  return options.available && !!option?.available && options.coinBalance >= option.prices[action];
}

export function AiTierPicker({
  options,
  action,
  tier,
  onChange,
  disabled,
}: {
  options: GenerationOptions;
  action: GenerationAction;
  tier: AiTier;
  onChange: (tier: AiTier) => void;
  disabled?: boolean;
}) {
  const { coinBalance, tiers, quota } = options;

  if (!options.available) {
    return <p role="status" className="text-sm text-muted-foreground">AI generation is offline. You can still read lessons in the library.</p>;
  }

  return (
    <fieldset className="min-w-0" disabled={disabled}>
      <legend className="mb-2 text-sm font-medium">Model tier</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {tiers.map(({ id, label, modelName, prices, available }) => (
          <label
            key={id}
            className="flex min-w-0 cursor-pointer items-start gap-2 rounded-xl border border-border bg-card p-3 text-sm has-checked:border-primary has-checked:bg-accent has-disabled:cursor-default has-disabled:opacity-60"
          >
            <input
              type="radio"
              name="ai-tier"
              className="mt-0.5 size-4 shrink-0 accent-primary"
              checked={tier === id}
              disabled={!available || coinBalance < prices[action]}
              onChange={() => onChange(id)}
            />
            <span className="min-w-0">
              <span className="block font-medium">{label}</span>
              <span className="block wrap-break-word text-xs text-muted-foreground">{modelName}</span>
              <span className="mt-1 block text-xs font-medium tabular-nums">{available ? `${prices[action]} coins` : "Unavailable"}</span>
            </span>
          </label>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 text-xs tabular-nums text-muted-foreground">
        <span>{quota.remaining} of {quota.userLimit} free generations left today</span>
        <span>{coinBalance.toLocaleString()} coins</span>
        <Link href="/coins" className="inline-flex min-h-9 items-center font-medium text-primary hover:underline">Buy coins</Link>
      </p>
    </fieldset>
  );
}

export type GenerationIssue = { message: string; neededCoins?: number };

export function GenerationIssueMessage({ issue }: { issue: GenerationIssue }) {
  return (
    <>
      {issue.message}
      {issue.neededCoins !== undefined ? (
        <>
          {". This generation costs "}{issue.neededCoins} coins.{" "}
          <Link href="/coins" className="font-medium underline underline-offset-4">Buy coins</Link>
        </>
      ) : null}
    </>
  );
}
