"use client";

import { ArrowUpRight, Copy } from "lucide-react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { Button, buttonVariants } from "@/components/ui/button";
import { formatBrl, formatPackPrice, type CoinPackOption, type PurchaseDetails } from "@/shared/coin-purchases";

type PurchaseResponse = { purchase?: PurchaseDetails; error?: string };

export function CoinCheckout({
  enabled,
  packs,
  payerName,
  pending,
}: {
  enabled: boolean;
  packs: readonly CoinPackOption[];
  payerName: string;
  pending: PurchaseDetails | null;
}) {
  const router = useRouter();
  const [purchase, setPurchase] = useState(pending);
  const [selected, setSelected] = useState<CoinPackOption | null>(null);
  const [name, setName] = useState(payerName);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const pendingId = purchase?.status === "pending" ? purchase.id : null;

  useEffect(() => {
    if (!enabled || !pendingId) return;

    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;

    async function poll() {
      try {
        const res = await fetch(`/api/billing/purchases/${pendingId}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = (await res.json()) as PurchaseResponse;
        if (!res.ok || !data.purchase) throw new Error("Could not check Pix status. Retrying…");
        if (controller.signal.aborted) return;

        setPollError(null);
        setPurchase(data.purchase);
        if (data.purchase.status !== "pending") {
          router.refresh();
          return;
        }
      } catch {
        if (controller.signal.aborted) return;
        setPollError("Could not check Pix status. Retrying…");
      }
      timer = setTimeout(poll, 5_000);
    }

    void poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [enabled, pendingId, router]);

  async function startPurchase(packId: string) {
    if (creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/billing/purchases", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, payerName: name }),
      });
      const data = (await res.json()) as PurchaseResponse;
      if (!res.ok || !data.purchase) {
        setError(data.error ?? "Could not start the Pix purchase.");
        return;
      }
      setSelected(null);
      setPurchase(data.purchase);
      router.refresh();
    } catch {
      setError("Could not start the Pix purchase. Please try again.");
    } finally {
      setCreating(false);
    }
  }

  if (!enabled) {
    return <p className="rounded-2xl border border-border bg-card p-4 text-sm text-muted-foreground">Coin purchases are currently unavailable.</p>;
  }

  return (
    <div className="space-y-4">
      {purchase?.status === "pending" ? (
        <div className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6">
          <h3 className="text-lg font-semibold">{purchase.coins.toLocaleString()} coins via Pix</h3>
          {purchase.brcode && purchase.amountExactCents !== null && purchase.expiresAt ? (
            <PixPayment purchase={purchase} />
          ) : (
            <>
              <p className="text-sm text-muted-foreground">Your Pix payment is being set up. If the code isn’t ready, retry setup to continue the same purchase.</p>
              <Button
                variant="outline"
                disabled={creating}
                onClick={() => void startPurchase(purchase.packId)}
              >
                {creating ? "Setting up…" : "Retry Pix setup"}
              </Button>
            </>
          )}
          {pollError ? <p role="status" className="text-sm text-muted-foreground">{pollError}</p> : null}
        </div>
      ) : (
        <>
          {purchase ? (
            <p role="status" className="rounded-xl bg-surface-sunken p-3 text-sm">
              {purchase.status === "paid"
                ? `Payment confirmed. ${purchase.coins.toLocaleString()} coins added.`
                : `Your Pix purchase was ${purchase.status}. Choose a pack to start again.`}
            </p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-3">
            {packs.map((pack) => (
              <button
                key={pack.id}
                type="button"
                aria-pressed={selected?.id === pack.id}
                disabled={creating}
                onClick={() => { setSelected(pack); setError(null); }}
                className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-4 gap-y-1 rounded-2xl border border-border bg-card p-4 text-left shadow-card transition-colors hover:border-primary/60 aria-pressed:border-primary aria-pressed:bg-accent sm:flex-col"
              >
                <span className="w-full text-xs font-medium text-muted-foreground">{pack.label}</span>
                <span className="text-lg font-semibold tabular-nums">{pack.coins.toLocaleString()} coins</span>
                <span className="text-sm font-medium tabular-nums">{formatPackPrice(pack.amountCents)}</span>
              </button>
            ))}
          </div>
          {selected ? (
            <form
              className="space-y-3 rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6"
              onSubmit={(event) => { event.preventDefault(); void startPurchase(selected.id); }}
            >
              <label htmlFor="pix-payer" className="block text-sm font-medium">Pix account holder’s full name</label>
              <input
                id="pix-payer"
                autoComplete="name"
                aria-describedby="pix-payer-hint"
                minLength={3}
                maxLength={120}
                required
                disabled={creating}
                value={name}
                onChange={(event) => setName(event.target.value)}
                className="min-h-10 w-full rounded-full border border-input bg-surface-sunken px-4 outline-none focus:border-ring focus:ring-4 focus:ring-ring/20"
              />
              <p id="pix-payer-hint" className="text-sm text-muted-foreground">
                Enter the full name shown on the bank account that will make the Pix payment.
              </p>
              <Button type="submit" disabled={creating}>
                {creating ? "Creating payment…" : `Buy ${selected.coins.toLocaleString()} coins with Pix`}
              </Button>
            </form>
          ) : null}
        </>
      )}
      {error ? <p role="alert" className="rounded-xl bg-destructive/10 p-3 text-sm text-destructive">{error}</p> : null}
    </div>
  );
}

function PixPayment({ purchase }: { purchase: PurchaseDetails }) {
  const [now, setNow] = useState<number | null>(null);
  const [copyStatus, setCopyStatus] = useState<string | null>(null);

  useEffect(() => {
    const update = () => setNow(Date.now());
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 1_000);
    return () => { clearTimeout(first); clearInterval(timer); };
  }, []);

  const expiresAt = purchase.expiresAt ? Date.parse(purchase.expiresAt) : null;
  const seconds = expiresAt !== null && now !== null ? Math.max(0, Math.ceil((expiresAt - now) / 1_000)) : null;
  if (seconds === 0) {
    return <p role="status" className="text-sm text-muted-foreground">Payment window ended. Checking the final Pix status…</p>;
  }

  async function copyCode() {
    if (!purchase.brcode) return;
    try {
      await navigator.clipboard.writeText(purchase.brcode);
      setCopyStatus("Pix code copied.");
    } catch {
      setCopyStatus("Select and copy the code above.");
    }
  }

  return (
    <div className="grid gap-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-start">
      {purchase.qrCodeUrl ? (
        <Image
          src={purchase.qrCodeUrl}
          alt="Pix payment QR code"
          width={144}
          height={144}
          unoptimized
          className="rounded-xl border border-border"
        />
      ) : null}
      <div className="min-w-0 space-y-2">
        <p className="text-lg font-semibold tabular-nums">Pay exactly {formatBrl(purchase.amountExactCents ?? 0)}</p>
        <p className="text-sm text-muted-foreground">
          The Pix amount may be a few cents below the pack price to identify your payment.
        </p>
        <p className="text-sm text-muted-foreground">
          Scan the QR code or paste the Pix code into your bank app. Your coins appear when the payment is confirmed.
        </p>
        <label htmlFor="pix-code" className="sr-only">Pix copy and paste code</label>
        <input
          id="pix-code"
          className="w-full rounded-xl border border-input bg-surface-sunken px-3 py-2 font-mono text-xs"
          readOnly
          onFocus={(event) => event.target.select()}
          value={purchase.brcode ?? ""}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={() => void copyCode()}>
            <Copy aria-hidden="true" /> Copy Pix code
          </Button>
          {purchase.checkoutUrl ? (
            <a
              href={purchase.checkoutUrl}
              target="_blank"
              rel="noreferrer"
              className={buttonVariants({ variant: "ghost" })}
            >
              Open Pix checkout <ArrowUpRight aria-hidden="true" className="size-4" />
            </a>
          ) : null}
        </div>
        {copyStatus ? <p role="status" className="text-sm text-muted-foreground">{copyStatus}</p> : null}
        {seconds !== null ? (
          <p className="text-sm tabular-nums text-muted-foreground">
            Expires in {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
          </p>
        ) : null}
      </div>
    </div>
  );
}
