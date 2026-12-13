import assert from "node:assert/strict";
import { test } from "node:test";

import {
  AiSpendBudgetError,
  checkGenerationSpend,
  createGenerationSpend,
  estimateRequestUsd,
  recordGenerationSpend,
} from "@/lib/ai-spend";

const standard = { promptUsdPerMillion: 1.425, completionUsdPerMillion: 4.275 };
const idea = { promptUsdPerMillion: 0.25, completionUsdPerMillion: 1.5 };
const lesson = { rates: standard, promptTokens: 1_000, maxCompletionTokens: 4_000 };
const premise = { rates: idea, promptTokens: 1_000, maxCompletionTokens: 380 };
const noUsage = { costCredits: null, promptTokens: null, completionTokens: null, totalTokens: null };

test("required steps also respect the configured budget", () => {
  const spend = createGenerationSpend(3, lesson, "0.0001");
  for (const purpose of ["premise", "lesson", "revision"] as const) {
    assert.throws(() => checkGenerationSpend(spend, lesson, { purpose, firstAttempt: true }), AiSpendBudgetError);
  }
});

test("the first premium lesson reduces output to leave room for the prompt", () => {
  const request = {
    rates: { promptUsdPerMillion: 4, completionUsdPerMillion: 20 },
    promptTokens: 4_000, maxCompletionTokens: 8_000,
  };
  const spend = createGenerationSpend(12, request);
  const limited = checkGenerationSpend(spend, request, { purpose: "lesson", firstAttempt: true });
  assert.equal(limited, 6_400);
  assert.ok(estimateRequestUsd({ ...request, maxCompletionTokens: limited }) <= spend.limitUsd + 1e-12);
  assert.throws(() => checkGenerationSpend(spend, { ...request, rates: undefined },
    { purpose: "lesson", firstAttempt: true }), AiSpendBudgetError);
});

test("optional calls account for prior spend and reserve room for the initial lesson", () => {
  const spend = createGenerationSpend(3, lesson);
  assert.ok(Math.abs(spend.limitUsd - 0.036) < 1e-12);
  recordGenerationSpend(spend, { ...noUsage, costCredits: 0.001 }, premise);
  checkGenerationSpend(spend, premise, { purpose: "premise", firstAttempt: true });
  recordGenerationSpend(spend, { ...noUsage, costCredits: 0.017 }, premise);

  assert.throws(() => checkGenerationSpend(spend, premise, { purpose: "premise", firstAttempt: true }), AiSpendBudgetError);
  assert.throws(() => checkGenerationSpend(spend, lesson, { purpose: "revision", firstAttempt: true }), AiSpendBudgetError);
  checkGenerationSpend(spend, { ...lesson, maxCompletionTokens: 1_000 }, { purpose: "revision", firstAttempt: true });
});

test("provider cost takes precedence, then known token counts, then the request estimate", () => {
  const spend = createGenerationSpend(12, lesson, "invalid");
  recordGenerationSpend(spend, { ...noUsage, costCredits: 0 }, lesson);
  assert.equal(spend.spentUsd, 0);
  const tokensCost = estimateRequestUsd({ rates: standard, promptTokens: 600, maxCompletionTokens: 150 });
  recordGenerationSpend(spend, { ...noUsage, promptTokens: 600, totalTokens: 750 }, lesson);
  assert.equal(spend.spentUsd, tokensCost);
  recordGenerationSpend(spend, noUsage, lesson);
  assert.equal(spend.spentUsd, tokensCost + estimateRequestUsd(lesson));
  assert.equal(spend.attempts, 3);
});

test("optional requests with unknown model pricing are blocked conservatively", () => {
  const spend = createGenerationSpend(40, lesson);
  recordGenerationSpend(spend, { ...noUsage, costCredits: 0.04 }, lesson);
  const unknownModel = { ...lesson, rates: undefined };
  assert.throws(
    () => checkGenerationSpend(spend, unknownModel, { purpose: "revision", firstAttempt: true }),
    AiSpendBudgetError,
  );
});
