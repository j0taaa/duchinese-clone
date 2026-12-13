import { createHmac, timingSafeEqual } from "node:crypto";

import { billingErrorResponse, billingResponse } from "@/lib/billing-http";
import { processJaymoneyWebhook, webhookEventSchema } from "@/lib/coin-billing";
import { readRequestBody } from "@/lib/request-body";

function verifySignature(secret: string, raw: Buffer, header: string) {
  const { t, v1 } = Object.fromEntries(header.split(",").map((value) => value.trim().split("=")));
  if (!/^\d{1,12}$/.test(t ?? "") || !/^[\da-f]{64}$/i.test(v1 ?? "")) return false;
  if (Math.abs(Date.now() / 1_000 - Number(t)) > 300) return false;

  const expected = createHmac("sha256", secret).update(`${t}.`).update(raw).digest();
  return timingSafeEqual(expected, Buffer.from(v1, "hex"));
}

export async function POST(request: Request) {
  const secret = process.env.JAYMONEY_WEBHOOK_SECRET?.trim();
  if (!secret) return billingResponse({ error: "Pix webhook is unavailable." }, 503);

  try {
    const raw = await readRequestBody(request, 16_384);
    if (!verifySignature(secret, raw, request.headers.get("JayMoney-Signature") ?? "")) {
      return billingResponse({ error: "Invalid webhook signature." }, 401);
    }

    const event = webhookEventSchema.safeParse(JSON.parse(raw.toString("utf8")));
    if (!event.success) return billingResponse({ error: "Invalid webhook event." }, 400);

    await processJaymoneyWebhook(event.data);
    return billingResponse({ ok: true });
  } catch (error) {
    if (error instanceof SyntaxError) return billingResponse({ error: "Invalid webhook body." }, 400);
    return billingErrorResponse(error);
  }
}
