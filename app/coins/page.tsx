import { Coins } from "lucide-react";

import { AppHeader } from "@/components/app-header";
import { CoinCheckout } from "@/components/coin-checkout";
import { PageContainer, PageHeader, SectionHeader } from "@/components/page";
import { getAiTierOptions } from "@/lib/ai-tiers";
import { checkoutAvailable, coinPacks, purchaseDetails } from "@/lib/coin-billing";
import { getCoinBalance } from "@/lib/coins";
import type { CoinLedgerReason } from "@/lib/generated/prisma/enums";
import { sweepExpiredGenerationDebits } from "@/lib/ai-generation-lease";
import { prisma } from "@/lib/prisma";
import { requireServerSession } from "@/lib/session";
import { formatBrl } from "@/shared/coin-purchases";

const ledgerLabels: Record<CoinLedgerReason, string> = {
  purchase: "Pix purchase",
  generation_debit: "AI generation",
  generation_refund: "Generation refund",
  admin_adjustment: "Balance adjustment",
};

const dateFormat = new Intl.DateTimeFormat("en", { dateStyle: "medium", timeZone: "UTC" });

export default async function CoinsPage() {
  const { user } = await requireServerSession();
  const userId = user.id;
  await prisma.$transaction(tx => sweepExpiredGenerationDebits(tx, userId, new Date()));
  const [balance, pending, purchases, ledger] = await Promise.all([
    getCoinBalance(userId),
    prisma.coinPurchase.findFirst({ where: { userId, status: "pending" } }),
    prisma.coinPurchase.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.coinLedgerEntry.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
  ]);

  return (
    <main className="flex-1">
      <AppHeader active="coins" />
      <PageContainer width="narrow">
        <PageHeader
          title="Coins"
          description="Buy coins with Pix and use them for Standard and Premium generations."
          actions={
            <div className="inline-flex items-center gap-2 rounded-full bg-accent px-4 py-2 text-sm font-semibold tabular-nums text-accent-foreground">
              <Coins className="size-4" aria-hidden="true" />
              {balance.toLocaleString()} coins
            </div>
          }
        />
        <div className="flex flex-col gap-12 pb-12">
          <section>
            <SectionHeader title="Buy coins" />
            <CoinCheckout
              enabled={checkoutAvailable()}
              packs={coinPacks}
              payerName={user.name}
              pending={pending ? purchaseDetails(pending) : null}
            />
          </section>

          <section>
            <SectionHeader title="Generation costs" />
            <table className="w-full table-fixed rounded-2xl border-separate border-spacing-0 border border-border bg-card text-left text-sm shadow-card">
              <thead className="text-muted-foreground">
                <tr>
                  <th scope="col" className="w-1/2 px-3 py-3 font-medium sm:px-5">Model tier</th>
                  <th scope="col" className="px-2 py-3 font-medium">Story</th>
                  <th scope="col" className="px-2 py-3 font-medium">Series</th>
                </tr>
              </thead>
              <tbody>
                {getAiTierOptions().map(({ id, label, modelName, prices }) => (
                  <tr key={id}>
                    <th scope="row" className="border-t border-border px-3 py-3 font-medium sm:px-5">
                      {label}
                      <span className="block wrap-break-word text-xs font-normal text-muted-foreground">{modelName}</span>
                    </th>
                    <td className="border-t border-border px-2 py-3 tabular-nums">{prices.story} coins</td>
                    <td className="border-t border-border px-2 py-3 tabular-nums">{prices.series} coins</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 text-sm text-muted-foreground">
              Infinite uses the story price when it generates a lesson. Adding an episode uses the series price.
            </p>
          </section>

          <section>
            <SectionHeader title="Recent purchases" />
            {purchases.length ? (
              <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4 shadow-card">
                {purchases.map((purchase) => (
                  <li key={purchase.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                    <div>
                      <p className="font-medium tabular-nums">{purchase.coins.toLocaleString()} coins</p>
                      <time className="text-xs text-muted-foreground" dateTime={purchase.createdAt.toISOString()}>
                        {dateFormat.format(purchase.createdAt)}
                      </time>
                    </div>
                    <p className="tabular-nums text-muted-foreground">
                      {formatBrl(purchase.amountExactCents ?? purchase.amountCents)}
                      {" · "}
                      <span className="capitalize">{purchase.status}</span>
                    </p>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">No purchases yet.</p>}
          </section>

          <section>
            <SectionHeader title="Recent coin activity" />
            {ledger.length ? (
              <ul className="divide-y divide-border rounded-2xl border border-border bg-card px-4 shadow-card">
                {ledger.map((entry) => (
                  <li key={entry.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">{ledgerLabels[entry.reason]}</p>
                      <time className="text-xs text-muted-foreground" dateTime={entry.createdAt.toISOString()}>
                        {dateFormat.format(entry.createdAt)}
                      </time>
                    </div>
                    <div className="text-right tabular-nums">
                      <p className={entry.delta > 0 ? "font-medium text-success" : "font-medium"}>
                        {entry.delta > 0 ? "+" : ""}{entry.delta.toLocaleString()}
                      </p>
                      <p className="text-xs text-muted-foreground">{entry.balanceAfter.toLocaleString()} coins after</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="text-sm text-muted-foreground">No coin activity yet.</p>}
          </section>
        </div>
      </PageContainer>
    </main>
  );
}
