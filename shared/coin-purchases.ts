export type CoinPurchaseStatus = "pending" | "paid" | "expired" | "canceled";

export type CoinPackOption = {
  id: string;
  label: string;
  coins: number;
  amountCents: number;
};

export type PurchaseDetails = {
  id: string;
  packId: string;
  retryPayerName?: string;
  coins: number;
  status: CoinPurchaseStatus;
  amountExactCents: number | null;
  brcode: string | null;
  checkoutUrl: string | null;
  qrCodeUrl: string | null;
  expiresAt: string | null;
};

const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const packBrl = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  minimumFractionDigits: 0,
});

export function formatBrl(cents: number) {
  return brl.format(cents / 100);
}

export function formatPackPrice(cents: number) {
  return packBrl.format(cents / 100);
}
