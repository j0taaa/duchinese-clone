import "server-only";

import { z } from "zod";

const defaultApiUrl = "https://money.jaypussy.site/v1";

export function getJaymoneyConfig() {
  const apiKey = process.env.JAYMONEY_API_KEY?.trim();
  if (!apiKey || !/^sk_(test|live)_.+/.test(apiKey)) return null;
  return {
    apiKey,
    livemode: apiKey.startsWith("sk_live_"),
    project: process.env.JAYMONEY_PROJECT?.trim() || "duchinese-clone",
    apiUrl: (process.env.JAYMONEY_API_URL?.trim() || defaultApiUrl).replace(/\/+$/, ""),
  };
}

type JaymoneyConfig = NonNullable<ReturnType<typeof getJaymoneyConfig>>;
const httpsUrl = z.url({ protocol: /^https$/ });
const chargeSchema = z.object({
  id: z.string().startsWith("ch_"),
  status: z.enum(["pending", "paid", "expired", "canceled"]),
  livemode: z.boolean(),
  project: z.string(),
  amount: z.int().positive(),
  amount_exact: z.int().positive(),
  metadata: z.record(z.string(), z.unknown()).nullish(),
  brcode: z.string().nullish(),
  checkout_url: httpsUrl.nullish(),
  qr_code_url: httpsUrl.nullish(),
  expires_at: z.iso.datetime({ offset: true }),
  paid_at: z.iso.datetime({ offset: true }).nullish(),
  name_mismatch: z.boolean().nullish(),
});

export type JaymoneyCharge = z.infer<typeof chargeSchema>;

export class JaymoneyError extends Error {
  constructor(readonly status?: number, readonly code?: string) {
    super("JayMoney could not complete the request.");
  }
}

const errorSchema = z.object({ error: z.object({ code: z.string() }) });

async function requestCharge(config: JaymoneyConfig, path: string, init?: RequestInit) {
  let response: Response;
  try {
    response = await fetch(`${config.apiUrl}${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${config.apiKey}`, ...init?.headers },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    throw new JaymoneyError();
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    throw new JaymoneyError(response.status, errorSchema.safeParse(body).data?.error.code);
  }
  const parsed = chargeSchema.safeParse(body);
  if (!parsed.success) throw new JaymoneyError();
  const charge = parsed.data;
  if (charge.status === "pending" && (!charge.brcode || !charge.checkout_url || !charge.qr_code_url)) {
    throw new JaymoneyError();
  }
  return charge;
}

export function createJaymoneyCharge(config: JaymoneyConfig, purchase: {
  id: string;
  userId: string;
  packId: string;
  payerName: string;
  coins: number;
  amountCents: number;
}) {
  return requestCharge(config, "/charges", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Idempotency-Key": purchase.id },
    body: JSON.stringify({
      amount: purchase.amountCents,
      payer_name: purchase.payerName,
      description: `HanziLane · ${purchase.coins} coins`,
      project: config.project,
      metadata: { user_id: purchase.userId, purchase_id: purchase.id, pack_id: purchase.packId },
      expires_in: 1_800,
    }),
  });
}

export function getJaymoneyCharge(config: JaymoneyConfig, chargeId: string) {
  return requestCharge(config, `/charges/${encodeURIComponent(chargeId)}`);
}

export function cancelJaymoneyCharge(config: JaymoneyConfig, chargeId: string) {
  return requestCharge(config, `/charges/${encodeURIComponent(chargeId)}/cancel`, { method: "POST" });
}
