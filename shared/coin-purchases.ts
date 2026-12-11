import type { CoinPurchaseStatus } from "@/lib/generated/prisma/enums";

export type CoinPackOption = {
  id: string;
  label: string;
  coins: number;
  amountCents: number;
};

export type PurchaseDetails = {
  id: string;
  packId: string;
  coins: number;
  status: CoinPurchaseStatus;
  amountExactCents: number | null;
  brcode: string | null;
  checkoutUrl: string | null;
  qrCodeUrl: string | null;
  expiresAt: string | null;
};

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

export function formatBrl(cents: number) {
  return brl.format(cents / 100);
}
