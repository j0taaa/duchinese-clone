/**
 * Run against an isolated, migrated PostgreSQL instance with no real providers.
 * TEST_DATABASE_URL=... node --conditions=react-server --import tsx --test scripts/test-billing-integration.ts
 */
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";

const database = process.env.TEST_DATABASE_URL;
const userId = randomUUID();
const generation = { tier: "standard", topic: "School", type: "story", hskLevel: "1", length: "short", visibility: "private_user" };

function request(input: object, key: string | null) {
  const headers = new Headers({ "Content-Type": "application/json" });
  if (key) headers.set("Idempotency-Key", key);
  return new Request("http://localhost/generate", { method: "POST", headers, body: JSON.stringify(input) });
}

function lesson(text = "你好。".repeat(50)) {
  return {
    title: "你好", titleTranslation: "Hello", summary: "A greeting",
    sections: [{ hanzi: text, pinyin: "nǐ hǎo", english: "Hello" }],
  };
}

function series(short = false) {
  return {
    seriesTitle: "你好", seriesTitleTranslation: "Greetings", seriesSummary: "A friendly school",
    episodes: [lesson(), short ? lesson("好") : lesson(), lesson()],
  };
}

test("billing and generation in a disposable database", { skip: !database && "Set TEST_DATABASE_URL" }, async t => {
  assert(database);
  process.env.DATABASE_URL = database;
  process.env.OPENROUTER_CHAT_URL = "https://model.invalid";
  process.env.JAYMONEY_API_URL = "https://payments.invalid/v1";
  process.env.JAYMONEY_API_KEY = "sk_test_local";
  process.env.JAYMONEY_PROJECT = "test";
  process.env.AI_COIN_BUDGET_USD = "0.012";
  delete process.env.OPENROUTER_API_KEY;
  delete process.env.JAYMONEY_WEBHOOK_SECRET;
  delete process.env.AI_MODEL_STANDARD;
  const { prisma } = await import("@/lib/prisma");
  t.after(() => prisma.$disconnect());
  const { handleStoryGeneration } = await import("@/lib/story-generation");
  const { unpublishStory } = await import("@/lib/library");
  const { handleSeriesAppend } = await import("@/lib/series-generation");
  const { resolveNextInfiniteStory } = await import("@/lib/infinite-feed");
  const { applyCoinChange, getCoinBalance } = await import("@/lib/coins");
  const { recoverBilling } = await import("@/lib/coin-recovery");
  const { createCoinPurchase, purchaseDetails, processJaymoneyWebhook, reconcilePurchase, cancelCoinPurchase, checkoutAvailable } =
    await import("@/lib/coin-billing");

  await prisma.user.create({ data: { id: userId, name: "Test", email: `${userId}@example.test`, coinBalance: 100 } });
  const buy = () => createCoinPurchase(userId, { packId: "starter", payerName: "Test Buyer" });
  const generate = (changes = {}, key: string | null = randomUUID()) =>
    handleStoryGeneration(request({ ...generation, ...changes }, key), userId);

  let output: object = lesson();
  let modelCalls = 0;
  let state = "pending";
  let charge: Record<string, unknown> = {};
  let failSetup = false;
  const attempts: (string | null)[] = [];
  let billed = 0.002;
  let useFocus = false;
  let revision = "";
  let hideSeriesDuringGeneration: string | null = null;
  t.mock.method(globalThis, "fetch", async (url: string, options: RequestInit) => {
    if (url.startsWith("https://payments.invalid/")) {
      if (url.endsWith("/cancel")) state = "canceled";
      if (url.endsWith("/charges")) {
        attempts.push(new Headers(options.headers).get("Idempotency-Key"));
        if (failSetup) throw new Error("Simulated lost response");
        const { amount, metadata } = JSON.parse(String(options.body));
        charge = {
          id: "ch_" + randomUUID(), project: "test", livemode: false, amount, metadata,
          brcode: "mock-code", amount_exact: amount - 2, checkout_url: "https://example.test/pay",
          qr_code_url: "https://example.test/qr", expires_at: new Date(Date.now() + 1_800_000).toISOString(),
        };
      }
      return Response.json({ ...charge, status: state });
    }
    assert.equal(url, "https://model.invalid");
    modelCalls++;
    if (hideSeriesDuringGeneration) {
      await unpublishStory(userId, hideSeriesDuringGeneration);
      hideSeriesDuringGeneration = null;
    }
    const payload = JSON.parse(String(options.body));
    const prompt: string = payload.messages[1].content;
    const idea = payload.response_format?.json_schema.name === "lesson_idea";
    if (prompt.startsWith("Revise")) revision = prompt;
    const content = idea ? { kind: "idea", text: "School" }
      : useFocus ? lesson((prompt.match(/\p{Script=Han}/gu) ?? []).join("") + "你好".repeat(50)) : output;
    return Response.json({
      choices: [{ finish_reason: "stop", message: { content: JSON.stringify(content) } }],
      usage: { prompt_tokens: 100, completion_tokens: 500, total_tokens: 600, cost: billed },
    });
  });

  await t.test("missing dependencies reject sales and paid admission without a reservation", async () => {
    assert.equal(checkoutAvailable(), false);
    await assert.rejects(buy, { status: 503 });
    assert.equal((await generate()).status, 503);
    assert.equal(await prisma.aiGenerationRequest.count({ where: { userId } }), 0);
    assert.equal(await prisma.coinLedgerEntry.count({ where: { userId } }), 0);
    process.env.OPENROUTER_API_KEY = "mock";
    await assert.rejects(buy, { status: 503 });
    process.env.JAYMONEY_WEBHOOK_SECRET = "test-only";
    assert.equal(checkoutAvailable(), true);
    assert.equal((await generate({}, null)).status, 400);
  });

  await t.test("short, medium, long and incomplete series all refund in full, with no partial saves", async () => {
    for (const length of ["short", "medium", "long", "series"]) {
      const multi = length === "series";
      billed = multi ? 0.12 : 0.020;
      output = multi ? series(true) : lesson("你好。");
      const response = await generate(multi ? { creationMode: "series" } : { length });
      assert.equal(response.status, 502);
      assert.equal(await getCoinBalance(userId), 100);
    }
    assert.equal(await prisma.story.count({ where: { authorUserId: userId } }), 0);
    assert.equal(await prisma.coinLedgerEntry.count({ where: { userId, reason: "generation_refund" } }), 4);
  });

  await t.test("lost response replays exactly once and rejects changed input", async () => {
    output = lesson();
    billed = 0.002;
    const key = randomUUID();
    const before = modelCalls;
    const original = await generate({}, key);
    assert.equal(original.status, 200);
    const result = await original.json();
    const retried = await generate({}, key);
    assert.deepEqual(await retried.json(), result);
    assert.equal((await generate({ topic: "Home" }, key)).status, 409);
    assert.equal(modelCalls, before + 1);
    assert.equal(await getCoinBalance(userId), 97);
    const next = await generate();
    assert.notEqual((await next.json()).story.slug, result.story.slug);
    assert.equal(await getCoinBalance(userId), 94);
  });

  await t.test("duplicate slugs retry only the database write", async () => {
    const { saveWithUniqueSlug } = await import("@/lib/story-slug");
    const [first, second] = await prisma.story.findMany({ where: { authorUserId: userId }, take: 2 });
    const saved = await saveWithUniqueSlug(retry => prisma.story.update({
      where: { id: second.id }, data: { slug: retry ? second.slug : first.slug },
    }));
    assert.equal(saved.slug, second.slug);
  });

  await t.test("episode appends respect an unpublish during generation and retry safely", async () => {
    output = series();
    const key = randomUUID();
    const create = () => generate({ creationMode: "series", visibility: "public_user" }, key);
    const result = await (await create()).json();
    assert.equal(result.kind, "series");
    assert.deepEqual(await (await create()).json(), result);
    output = lesson();
    const first = await prisma.story.findUniqueOrThrow({ where: { slug: result.firstStory.slug } });
    assert.equal(first.visibility, "public_user");
    hideSeriesDuringGeneration = first.id;
    const appendKey = randomUUID();
    const append = () => handleSeriesAppend(request({ tier: "standard" }, appendKey), result.series.slug, userId);
    const episode = await (await append()).json();
    assert.equal(episode.story.episode, 4);
    const current = await prisma.story.findMany({ where: { seriesGroupSlug: result.series.slug } });
    assert.equal(current.length, 4);
    assert.ok(current.every(item => item.visibility === "private_user"));
    assert.deepEqual(await (await append()).json(), episode);
    assert.equal(await getCoinBalance(userId), 74);
  });

  await t.test("all four chosen characters must be present, including after revision", async () => {
    output = lesson();
    const selected = ["爱", "八", "爸", "杯"];
    const input = { topic: "", useVocabularyTargets: true, reviewCharacters: selected };
    const failure = await generate(input);
    assert.equal(failure.status, 502);
    assert.ok(selected.every(character => revision.includes(character)));
    assert.equal(await getCoinBalance(userId), 74);
    output = lesson(selected.join("") + "你好".repeat(50));
    assert.equal((await generate(input)).status, 200);
    assert.equal(await getCoinBalance(userId), 71);
  });

  await t.test("long mixed text is preserved when indexing and segmenting across windows", async () => {
    const { segmentText } = await import("@/lib/hanzi-segment");
    const { extractIndexedTerms } = await import("@/lib/story-hanzi-index");
    const long = "Hello! ".repeat(1_000) + "我".repeat(79) + "银行".repeat(1_000) + "𠮷。";
    assert.equal(segmentText(long).join(""), long);
    const terms = extractIndexedTerms({ title: "学校", hanziText: long, sections: [{ hanzi: long }] });
    assert.ok(terms.includes("银行") && terms.includes("𠮷"));
  });

  await t.test("paid Infinite retries replay a private lesson", async () => {
    useFocus = true;
    const next = { userId, hskLevel: "1", tier: "standard", generate: true, requestKey: randomUUID() } as const;
    const first = await resolveNextInfiniteStory(next);
    assert.equal(first?.story.visibility, "private_user");
    assert.equal((await resolveNextInfiniteStory(next))?.story.id, first?.story.id);
    assert.equal(await getCoinBalance(userId), 68);
  });

  await t.test("two callbacks and simultaneous polling result in a single credit", async () => {
    failSetup = true;
    await assert.rejects(buy());
    failSetup = false;
    const reservation = await prisma.coinPurchase.findFirstOrThrow({ where: { userId, status: "pending" } });
    assert.equal(reservation.jaymoneyChargeId, null);
    const reload = purchaseDetails(reservation);
    assert.equal(reload.retryPayerName, "Test Buyer");
    assert.equal(reload.packId, "starter");
    await prisma.coinPurchase.update({ where: { id: reservation.id }, data: { lastCreateAttemptAt: new Date(0) } });
    const pending = await createCoinPurchase(userId, { packId: reload.packId, payerName: reload.retryPayerName });
    assert.equal(pending.id, reservation.id);
    assert.ok(pending.jaymoneyChargeId);
    assert.equal(purchaseDetails(pending).retryPayerName, undefined);
    assert.deepEqual(attempts.slice(-2), [pending.id, pending.id]);
    const other = await createCoinPurchase(userId, { packId: "best", payerName: "Test Buyer" });
    assert.equal(other.id, pending.id);
    state = "paid";
    const event = { id: "evt_" + randomUUID(), type: "charge.paid", livemode: false,
      data: { project: "test", charge_id: pending.jaymoneyChargeId } };
    await Promise.all([processJaymoneyWebhook(event), reconcilePurchase(pending), processJaymoneyWebhook(event)]);
    assert.equal(await getCoinBalance(userId), 168);
    assert.equal(await prisma.coinLedgerEntry.count({ where: { coinPurchaseId: pending.id } }), 1);
  });

  await t.test("a confirmed cancellation frees the pending pack and recovery handles both stalled payments and debits", async () => {
    state = "pending";
    assert.equal((await cancelCoinPurchase(await buy())).status, "canceled");
    state = "pending";
    const pending = await buy();
    state = "paid";
    await prisma.coinPurchase.update({ where: { id: pending.id }, data: { nextCheckAt: new Date(0) } });
    const stale = await prisma.aiGenerationRequest.create({
      data: { userId, tier: "standard", coinsCharged: 3, activeUntil: new Date(0) },
    });
    await prisma.$transaction(tx => applyCoinChange(tx, {
      userId, reason: "generation_debit", generationRequestId: stale.id, delta: -3,
    }));
    assert.equal(await getCoinBalance(userId), 165);
    await Promise.all([recoverBilling(), recoverBilling()]);
    assert.equal(await getCoinBalance(userId), 268);
  });
});
