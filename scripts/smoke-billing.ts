/**
 * Start the dev app with a throwaway JAYMONEY_WEBHOOK_SECRET, then run:
 * JAYMONEY_WEBHOOK_SECRET=<same value> npx tsx scripts/smoke-billing.ts
 * Set BILLING_SMOKE_APP_URL if Next picked another port.
 */
import "dotenv/config";

import assert from "node:assert/strict";
import { createHmac, randomUUID } from "node:crypto";

const devDatabaseUrl = "postgresql://postgres:postgres@127.0.0.1:55432/hanzilane_dev?schema=public";

async function main() {
  const key = process.env.JAYMONEY_API_KEY?.trim();
  assert(key?.startsWith("sk_test_"), "The smoke test requires a JayMoney sk_test_ key.");
  const secret = process.env.JAYMONEY_WEBHOOK_SECRET?.trim();
  assert(secret, "Set the same throwaway JAYMONEY_WEBHOOK_SECRET on the dev server and this script.");

  const origin = new URL(process.env.BILLING_SMOKE_APP_URL || "http://localhost:3000");
  assert(
    origin.protocol === "http:" && ["localhost", "127.0.0.1"].includes(origin.hostname),
    "The smoke test requires a local development server.",
  );
  const authOrigin = new URL(process.env.BETTER_AUTH_URL || "http://localhost:3000").origin;
  const api = (process.env.JAYMONEY_API_URL?.trim() || "https://money.jaypussy.site/v1").replace(/\/+$/, "");
  const project = process.env.JAYMONEY_PROJECT?.trim() || "duchinese-clone";
  process.env.DATABASE_URL = devDatabaseUrl;
  const { prisma } = await import("@/lib/prisma");
  const { applyCoinChange } = await import("@/lib/coins");

  try {
    const email = `billing-smoke-${randomUUID()}@example.test`;
    const name = "HanziLane Test Buyer";
    const signUp = await fetch(new URL("/api/auth/sign-up/email", origin), {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: authOrigin },
      body: JSON.stringify({ email, name, password: randomUUID() }),
      redirect: "error",
    });
    assert(signUp.ok, `Local test signup failed with HTTP ${signUp.status}.`);
    const cookie = signUp.headers.getSetCookie().map((value) => value.split(";")[0]).join("; ");
    assert(cookie, "Signup did not establish a session.");
    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    assert.equal(user.coinBalance, 0);

    function app(path: string, init?: RequestInit) {
      return fetch(new URL(path, origin), {
        ...init,
        headers: { Cookie: cookie, ...init?.headers },
        redirect: "error",
        signal: AbortSignal.timeout(30_000),
      });
    }

    function post(path: string, body: object) {
      return app(path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }

    async function balance() {
      return (await prisma.user.findUniqueOrThrow({ where: { id: user.id } })).coinBalance;
    }

    async function buy(packId: string, expectedCents: number) {
      const response = await post("/api/billing/purchases", { packId, payerName: name });
      assert(response.ok, `Purchase creation failed with HTTP ${response.status}.`);
      const { purchase } = await response.json() as { purchase: { id: string; status: string } };
      assert.equal(purchase.status, "pending");
      const record = await prisma.coinPurchase.findUniqueOrThrow({ where: { id: purchase.id } });
      assert(record.jaymoneyChargeId && record.amountExactCents && record.brcode && record.qrCodeUrl && record.checkoutUrl);
      assert.equal(record.packId, packId);
      assert.equal(record.amountCents, expectedCents);
      assert(record.amountExactCents <= expectedCents);
      assert.equal(record.livemode, false);
      assert.equal(record.project, project);
      return { id: record.id, jaymoneyChargeId: record.jaymoneyChargeId, amountExactCents: record.amountExactCents };
    }

    async function simulate(amount: number, chargeId: string, payer: string) {
      const response = await fetch(`${api}/test/payments`, {
        method: "POST",
        headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
        body: JSON.stringify({ amount, payer_name: payer }),
        redirect: "error",
        signal: AbortSignal.timeout(10_000),
      });
      assert.equal(response.status, 201, "JayMoney test simulation did not return HTTP 201.");
      const result = await response.json() as { id: string; status: string; charge_id?: string };
      assert.equal(result.status, "matched", "JayMoney did not match the simulated payment.");
      assert.equal(result.charge_id, chargeId, "JayMoney matched a different charge.");
      return result.id;
    }

    async function assertCreditedOnce(id: string, amount: number) {
      const entries = await prisma.coinLedgerEntry.findMany({ where: { coinPurchaseId: id } });
      assert.deepEqual(entries.map(({ reason, delta }) => ({ reason, delta })), [{ reason: "purchase", delta: amount }]);
    }

    const page = await app("/coins");
    assert.equal(page.status, 200);
    const catalogue = (await page.text()).replaceAll("<!-- -->", "").replaceAll("\u00a0", " ");
    assert.match(catalogue, /Generation costs/);
    for (const price of ["R$ 10", "R$ 25", "R$ 50"]) {
      assert(catalogue.includes(`>${price}</span>`), `Expected pack price ${price} without cents.`);
    }
    console.log("Authenticated /coins displays all three whole-real pack prices.");

    const first = await buy("starter", 1_000);
    const pendingPage = await app("/coins");
    const checkout = (await pendingPage.text()).replaceAll("<!-- -->", "").replaceAll("\u00a0", " ");
    const exactPrice = (first.amountExactCents / 100).toFixed(2).replace(".", ",");
    assert(checkout.includes(`Pay exactly R$ ${exactPrice}`), "Checkout must show the exact Pix amount with cents.");
    assert.match(checkout, /a few cents below the pack price to identify your payment/);
    const reuse = await post("/api/billing/purchases", { packId: "popular", payerName: name });
    assert.equal(reuse.status, 200);
    assert.equal((await reuse.json()).purchase.id, first.id);

    await simulate(first.amountExactCents, first.jaymoneyChargeId, name);
    for (const reconciled of await Promise.all([
      app(`/api/billing/purchases/${first.id}`),
      app(`/api/billing/purchases/${first.id}`),
    ])) {
      assert.equal(reconciled.status, 200);
      assert.equal((await reconciled.json()).purchase.status, "paid");
    }
    assert.equal(await balance(), 100);
    await assertCreditedOnce(first.id, 100);
    console.log("Purchase reused while pending. Two simultaneous polls credited 100 coins once.");

    const second = await buy("popular", 2_500);
    const paymentId = await simulate(second.amountExactCents, second.jaymoneyChargeId, "Different Pix Payer");
    const timestamp = Math.floor(Date.now() / 1_000);
    const eventId = `evt_${randomUUID()}`;
    const raw = JSON.stringify({
      id: eventId,
      type: "charge.paid",
      livemode: false,
      created_at: new Date().toISOString(),
      data: { charge_id: second.jaymoneyChargeId, payment_id: paymentId, project },
    });
    const validSignature = createHmac("sha256", secret).update(`${timestamp}.${raw}`).digest("hex");
    function webhook(signature: string) {
      return fetch(new URL("/api/billing/jaymoney/webhook", origin), {
        method: "POST",
        headers: { "Content-Type": "application/json", "JayMoney-Signature": `t=${timestamp},v1=${signature}` },
        body: raw,
        redirect: "error",
      });
    }

    assert.equal((await webhook("0".repeat(64))).status, 401);
    assert.equal(await balance(), 100);
    assert.equal(await prisma.jaymoneyWebhookEvent.count({ where: { id: eventId } }), 0);
    for (const delivery of await Promise.all([webhook(validSignature), webhook(validSignature)])) {
      assert.equal(delivery.status, 200);
    }
    assert.equal(await prisma.jaymoneyWebhookEvent.count({ where: { id: eventId } }), 1);
    assert.equal(await balance(), 400);
    await assertCreditedOnce(second.id, 300);
    const settled = await prisma.coinPurchase.findUniqueOrThrow({ where: { id: second.id } });
    assert.equal(settled.nameMismatch, true);
    console.log(`A bad signature returned 401. Duplicate signed webhooks credited 300 coins once (name_mismatch: ${settled.nameMismatch}).`);

    const generation = { hskLevel: "2", type: "story", length: "short", visibility: "private_user" };
    const failed = await post("/api/stories/generate", { ...generation, tier: "standard" });
    assert.equal(failed.status, 503, "The smoke dev server must have no OpenRouter API key.");
    const request = await prisma.aiGenerationRequest.findFirstOrThrow({ where: { userId: user.id } });
    assert.equal(request.tier, "standard");
    assert.equal(request.coinsCharged, 3);
    assert.equal(request.activeUntil, null);
    const entries = await prisma.coinLedgerEntry.findMany({ where: { generationRequestId: request.id } });
    assert.equal(entries.length, 2);
    assert.equal(entries.find(({ reason }) => reason === "generation_debit")?.balanceAfter, 397);
    assert.equal(entries.find(({ reason }) => reason === "generation_refund")?.balanceAfter, 400);
    assert.equal(await balance(), 400);
    console.log("Paid generation debited and refunded 3 coins when OpenRouter was unavailable.");

    function createAbandonedDebit(coins: number) {
      return prisma.$transaction(async (tx) => {
        const stale = await tx.aiGenerationRequest.create({
          data: {
            userId: user.id,
            tier: "standard",
            coinsCharged: coins,
            activeUntil: new Date(Date.now() - 60_000),
          },
        });
        assert.notEqual(await applyCoinChange(tx, {
          userId: user.id,
          delta: -coins,
          reason: "generation_debit",
          generationRequestId: stale.id,
        }), null);
        return stale.id;
      });
    }

    async function assertGenerationRefundOnce(id: string, coins: number) {
      const stale = await prisma.aiGenerationRequest.findUniqueOrThrow({ where: { id } });
      assert.equal(stale.activeUntil, null);
      const entries = await prisma.coinLedgerEntry.findMany({
        where: { generationRequestId: id, reason: "generation_refund" },
      });
      assert.deepEqual(entries.map(({ delta }) => delta), [coins]);
    }

    const optionsDebit = await createAbandonedDebit(10);
    assert.equal(await balance(), 390);
    for (const generatePage of await Promise.all([app("/generate"), app("/generate")])) {
      assert.equal(generatePage.status, 200);
    }
    assert.equal(await balance(), 400);
    await assertGenerationRefundOnce(optionsDebit, 10);
    console.log("Concurrent generation options requests swept an expired debit once.");

    await prisma.$transaction(async (tx) => {
      await applyCoinChange(tx, { userId: user.id, delta: -397, reason: "admin_adjustment", note: "Billing smoke test" });
    });
    const admissionDebit = await createAbandonedDebit(3);
    assert.equal(await balance(), 0);

    const insufficient = await post("/api/mobile/stories/generate", { ...generation, tier: "premium" });
    assert.equal(insufficient.status, 402);
    const refusal = await insufficient.json();
    assert.equal(refusal.error, "Not enough coins");
    assert.equal(refusal.neededCoins, 12);
    assert.equal(await balance(), 3);
    await assertGenerationRefundOnce(admissionDebit, 3);
    assert.equal(await prisma.aiGenerationRequest.count({ where: { userId: user.id } }), 3);
    console.log("Generation admission swept an expired debit even though it rejected the new generation.");
    const legacyRequest = await post("/api/mobile/stories/generate", generation);
    assert.equal(legacyRequest.status, 503, "Mobile requests without a tier must still be treated as free.");
    console.log("Mobile: insufficient funds returned 402 with the price, and requests without a tier used Free.");

    const best = await buy("best", 5_000);
    await simulate(best.amountExactCents, best.jaymoneyChargeId, name);
    const bestPayment = await app(`/api/billing/purchases/${best.id}`);
    assert.equal(bestPayment.status, 200);
    assert.equal((await bestPayment.json()).purchase.status, "paid");
    assert.equal(await balance(), 653);
    await assertCreditedOnce(best.id, 650);
    console.log("The R$ 50 pack credited 650 coins at the exact Pix amount.");
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Billing smoke test failed.");
  process.exitCode = 1;
});
