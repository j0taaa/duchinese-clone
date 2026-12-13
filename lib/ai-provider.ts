import { setTimeout } from "node:timers/promises";
import { z } from "zod";

import { AiGenerationError, aiGenerationTimeout } from "@/lib/ai-generation-error";
import type { AiGeneration } from "@/lib/ai-quota";
import {
  checkGenerationSpend,
  OPENROUTER_COMPLETION_LIMITS,
  recordGenerationSpend,
} from "@/lib/ai-spend";
import {
  getModelCompletionLimit,
  getModelControls,
  getModelTokenRates,
} from "@/lib/ai-tiers";
import {
  getOpenRouterAppHeaders,
  getOpenRouterChatUrl,
} from "@/lib/openrouter-config";
import { prisma } from "@/lib/prisma";

type OpenRouterUsageSnapshot = {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  costCredits: number | null;
  providerRequestId: string | null;
};

export function extractJson(text: string) {
  const fenced = text.match(/```json\s*([\s\S]*?)```/i);

  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const firstBrace = text.indexOf("{");
  const lastBrace = text.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return text.slice(firstBrace, lastBrace + 1);
  }

  return text;
}

const providerUsageSchema = z.object({
  prompt_tokens: z.int32().nonnegative().catch(-1),
  completion_tokens: z.int32().nonnegative().catch(-1),
  total_tokens: z.int32().nonnegative().catch(-1),
  cost: z.number().nonnegative().lt(10_000_000_000).optional().catch(undefined),
});

function parseOpenRouterUsage(responseJson: unknown, providerRequestId: string | null): OpenRouterUsageSnapshot {
  const payload = z.object({ usage: providerUsageSchema }).safeParse(responseJson);
  const usage = payload.data?.usage;
  return {
    promptTokens: usage && usage.prompt_tokens >= 0 ? usage.prompt_tokens : null,
    completionTokens: usage && usage.completion_tokens >= 0 ? usage.completion_tokens : null,
    totalTokens: usage && usage.total_tokens >= 0 ? usage.total_tokens : null,
    costCredits: usage?.cost ?? null,
    providerRequestId,
  };
}

const MAX_PAID_TRANSPORT_RETRIES = 2;

const openRouterErrorSchema = z.object({
  code: z.number().optional().catch(undefined),
  message: z.string().optional(),
});

const openRouterResponseSchema = z.object({
  id: z.string().optional(),
  model: z.string().optional(),
  choices: z.unknown(),
  error: openRouterErrorSchema.nullish(),
});

const openRouterChoicesSchema = z.array(z.object({
  finish_reason: z.string().nullish(),
  error: openRouterErrorSchema.nullish(),
  message: z.object({
    content: z.union([z.string(), z.array(z.object({ text: z.string().optional() }))]).nullish(),
  }).nullish(),
}));

function hasCompleteJson(text: string) {
  try {
    JSON.parse(extractJson(text));
    return true;
  } catch {
    return false;
  }
}

function checkDeadline(generation: AiGeneration) {
  if (generation.signal.aborted) throw aiGenerationTimeout();
}

function modelUnavailable() {
  return new AiGenerationError(502, "The AI provider could not complete the generation. Please try again.");
}

export async function callOpenRouter(
  generation: AiGeneration,
  options: {
    model: string;
    purpose: "premise" | "lesson" | "revision";
    allowUnstructuredIdea?: boolean;
    schemaName: string;
    schema: z.ZodType;
    completionKind: keyof typeof OPENROUTER_COMPLETION_LIMITS;
    temperature: number;
    messages: { role: "system" | "user"; content: string }[];
  },
): Promise<string> {
  const { model, schemaName, schema, completionKind, temperature, messages } = options;
  const isFree = generation.tier === "free";
  const jsonSchema = z.toJSONSchema(schema, { target: "draft-7" });
  delete jsonSchema.$schema;
  let retries = 0;
  let firstAttempt = true;

  for (;;) {
    checkDeadline(generation);
    const maxTokens = getModelCompletionLimit(
      model, generation.tier, completionKind, options.purpose === "lesson" && firstAttempt,
    );
    const structured = !options.allowUnstructuredIdea || !generation.modelsWithoutStructuredOutput.has(model);
    const payload = {
      model,
      ...getModelControls(model, isFree, temperature),
      max_tokens: maxTokens,
      messages,
      usage: { include: true },
      ...(structured && {
        provider: { require_parameters: true },
        response_format: {
          type: "json_schema",
          json_schema: { name: schemaName, strict: true, schema: jsonSchema },
        },
      }),
    };
    // UTF-8 bytes plus framing give a conservative estimate across tokenizers.
    const estimate = {
      rates: getModelTokenRates(model),
      promptTokens: Buffer.byteLength(JSON.stringify(payload), "utf8") + 512,
      maxCompletionTokens: maxTokens,
    };
    if (generation.spend) {
      estimate.maxCompletionTokens = checkGenerationSpend(generation.spend, estimate, {
        purpose: options.purpose, firstAttempt,
      });
      payload.max_tokens = estimate.maxCompletionTokens;
    }
    firstAttempt = false;

    const event = await prisma.aiUsageEvent.create({
      data: { userId: generation.userId, generationRequestId: generation.id, model },
      select: { id: true },
    });

    let status: number | undefined;
    let raw: unknown;
    try {
      const response = await fetch(getOpenRouterChatUrl(), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${generation.apiKey}`,
          ...getOpenRouterAppHeaders(),
        },
        body: JSON.stringify(payload),
        cache: "no-store",
        redirect: "error",
        signal: generation.signal,
      });
      status = response.status;
      raw = await response.json();
    } catch (error) {
      checkDeadline(generation);
      if (!(error instanceof SyntaxError) && !(error instanceof TypeError)) throw error;
      // An interrupted response body is a network failure. A complete,
      // non-JSON reply still uses the provider's HTTP status.
      if (error instanceof TypeError && status === 200) status = undefined;
    }

    const parsed = openRouterResponseSchema.safeParse(raw);
    const result = parsed.success ? parsed.data : undefined;
    const usage = parseOpenRouterUsage(raw, result?.id ?? null);
    if (generation.spend) {
      const reportedRates = result?.model ? getModelTokenRates(result.model) : undefined;
      recordGenerationSpend(generation.spend, usage, { ...estimate, rates: reportedRates ?? estimate.rates });
    }
    if (raw && typeof raw === "object") {
      await prisma.aiUsageEvent.update({
        where: { id: event.id },
        data: { ...usage, model: result?.model ?? model },
      });
    }

    checkDeadline(generation);
    const choices = openRouterChoicesSchema.safeParse(result?.choices);
    const choice = choices.data?.[0];
    const providerError = result?.error ?? choice?.error;
    const failedCompletion = choice?.finish_reason === "error";
    const errorStatus = status === 200 ? (providerError?.code ?? (failedCompletion ? 502 : undefined)) : status;
    const errorMessage = providerError?.message ?? "";
    if (options.allowUnstructuredIdea && structured && (errorStatus === 400 || errorStatus === 404 || errorStatus === 422) &&
        /response[ _-]?format|json[ _-]?schema|structured[ _-]?outputs?|no endpoints .*requested parameters/i.test(errorMessage)) {
      generation.modelsWithoutStructuredOutput.add(model);
      continue;
    }

    const content = choice?.message?.content;
    const text = typeof content === "string" ? content : content?.map((part) => part.text ?? "").join("") ?? "";
    const truncated = status === 200 && !providerError &&
      choice?.finish_reason === "length" && !hasCompleteJson(text);

    const retryable = truncated || status === undefined || errorStatus === 429 ||
      (errorStatus !== undefined && errorStatus >= 500 && errorStatus < 600);
    const hasRetry = isFree
      ? generation.freeTransportRetriesRemaining > 0
      : retries < MAX_PAID_TRANSPORT_RETRIES;
    if (retryable && hasRetry) {
      if (isFree) generation.freeTransportRetriesRemaining -= 1;
      const delay = Math.min(250 * 2 ** retries, 1_000);
      retries += 1;
      try {
        await setTimeout(delay, undefined, { signal: generation.signal });
      } catch (error) {
        checkDeadline(generation);
        throw error;
      }
      continue;
    }
    if (truncated) {
      throw new AiGenerationError(502, "The AI provider reached its output token limit before returning a complete response. Please try again.");
    }
    if (status !== 200 || providerError || failedCompletion) throw modelUnavailable();
    return text;
  }
}
