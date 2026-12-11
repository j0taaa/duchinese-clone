import { setTimeout } from "node:timers/promises";
import { z } from "zod";

import { AiGenerationError, aiGenerationTimeout } from "@/lib/ai-generation-error";
import type { AiGeneration } from "@/lib/ai-quota";
import {
  AiSpendBudgetError,
  checkGenerationSpend,
  OPENROUTER_COMPLETION_LIMITS,
  recordGenerationSpend,
} from "@/lib/ai-spend";
import {
  getModelControls,
  getModelPlanningInstruction,
  getModelTokenRates,
} from "@/lib/ai-tiers";
import {
  getOpenRouterAppHeaders,
  getOpenRouterChatUrl,
  getOpenRouterIdeaModel,
} from "@/lib/openrouter-config";
import { prisma } from "@/lib/prisma";
import {
  countCjkHanziInSections,
  getSeriesEpisodeLengthBriefWithMinimum,
  getStandaloneLengthBriefWithMinimum,
  SERIES_EPISODE_MIN_HANZI,
  STANDALONE_LESSON_MIN_HANZI,
} from "@/lib/story-length-standards";
import type { HskLevel, StoryType } from "@/lib/stories";
import { MAX_GENERATION_TOPIC_LENGTH } from "@/shared/generation-limits";

type FocusCharacter = {
  hanzi: string;
  pinyin: string | null;
  definition: string | null;
};

const placeholder = /^(?:n[/.]a\.?|none|null|tbd|todo|(?:natural )?(?:english )?translation(?: (?:here|unavailable|not available|omitted|pending|for (?:this|that) section))?|(?:matching )?pinyin(?: (?:here|unavailable|not available|omitted|pending|for (?:this|that) section))?)$/i;

const translatedText = z.string().trim().min(1).refine((text) => {
  const unwrapped = text.replace(/^[\s\[<({]+|[\s\]>)}.!…]+$/g, "");
  return /\p{Script=Latin}/u.test(unwrapped) && !placeholder.test(unwrapped);
});

const generatedStorySchema = z.object({
  title: z.string().trim().min(1),
  titleTranslation: translatedText,
  summary: translatedText,
  sections: z.array(z.object({
    hanzi: z.string().trim().min(1),
    pinyin: translatedText,
    english: translatedText,
  })).min(1),
});

type GeneratedStoryPayload = z.infer<typeof generatedStorySchema>;

const generatedSeriesSchema = z.object({
  seriesTitle: z.string().trim().min(1),
  seriesTitleTranslation: translatedText,
  seriesSummary: translatedText,
  episodes: z.array(generatedStorySchema).length(3),
});

type OpenRouterUsageSnapshot = {
  promptTokens: number | null;
  completionTokens: number | null;
  totalTokens: number | null;
  costCredits: number | null;
  providerRequestId: string | null;
};

export type GeneratedSeriesEpisode = GeneratedStoryPayload & {
  excerpt: string;
  hanziText: string;
  pinyinText: string;
  englishTranslation: string;
};

const ideaOutputSchema = z.object({
  kind: z.enum(["idea", "new_words"]),
  text: z.string().nullable(),
});

const storyIdeaResponseSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("idea"), text: z.string().trim().min(1).max(MAX_GENERATION_TOPIC_LENGTH) }),
  z.object({ kind: z.literal("new_words") }),
]);

type StoryIdeaCallResult =
  | { status: "idea"; text: string }
  | { status: "new_words" };

function getHskBrief(hskLevel: HskLevel) {
  if (hskLevel === "6") {
    return "Target HSK 6. Use advanced but readable Chinese with richer vocabulary, varied sentence structure, and clear flow. Keep it learner-friendly rather than literary.";
  }

  if (hskLevel === "5") {
    return "Target HSK 5. Use upper-intermediate Chinese with broader everyday vocabulary and moderately complex sentences.";
  }

  if (hskLevel === "4") {
    return "Target HSK 4. Use intermediate Chinese with practical vocabulary, connected ideas, and manageable sentence variety.";
  }

  if (hskLevel === "3") {
    return "Target HSK 3. Use lower-intermediate Chinese with common daily vocabulary and clear sentence patterns.";
  }

  if (hskLevel === "2") {
    return "Target HSK 2. Use simple everyday Chinese with short sentences, common grammar, and familiar vocabulary.";
  }

  return "Target HSK 1. Use very simple Chinese with short, clear sentences, frequent repetition, and very common vocabulary.";
}

/** Full format rules — used in initial prompts, revisions, and system prompt so the model cannot drift into narrative when dialogue was chosen (etc.). */
function getLessonFormatRequirements(type: StoryType): string {
  if (type === "dialogue") {
    return `MANDATORY FORMAT — DIALOGUE (对话体). This overrides any instinct to write a plain story paragraph:
- The Chinese in the "hanzi" fields must read as spoken conversation between people, not as a single narrator describing events in third person.
- Use at least two speakers with clear turn-taking: attribute lines with names or roles (e.g. 小明："……" 丽丽："……"), or 甲/乙, or lines introduced with 他说／她说／问道／回答 followed by speech. The reader must always know who is speaking.
- Include real back-and-forth (questions, answers, reactions). Do not write the whole lesson as one uninterrupted narrative summary with no speaker changes.
- When you add length or new sections, add more dialogue exchanges — do not "help" by switching to essay-style narration.`;
  }
  if (type === "journal") {
    return `MANDATORY FORMAT — JOURNAL / DIARY (日记体). This overrides dialogue- or news-style prose:
- Write in consistent first person (我…), as a personal diary or journal entry. Openings like 今天…… / 这几天…… / 我觉得…… are appropriate.
- Keep a reflective, subjective voice (feelings, plans, impressions). Avoid neutral third-person reporting ("他做了…" as the default voice for the whole text).
- Do not format the piece primarily as a script of quoted speakers unless the diary quotes someone briefly; the main voice is the diarist.
- When expanding, add more diary-style paragraphs — stay in 我.`;
  }
  return `MANDATORY FORMAT — NARRATIVE STORY (记叙文／小故事):
- Write as narrative prose: scenes, characters, and events with a storyteller or third-person (or consistent narrative "I" that is not diary-meta) voice.
- This is not a dialogue script: do not make the majority of the text only alternating quoted lines with speaker labels.
- This is not a diary unless the topic explicitly calls for it: avoid dated diary framing (今天我觉得…) as the dominant structure.
- When expanding, add narrative detail, action, and description — keep story-like flow.`;
}

function buildLessonFormatSystemClause(type: StoryType): string {
  if (type === "dialogue") {
    return " The user-selected format is DIALOGUE: the Chinese text must be predominantly spoken lines between at least two speakers, not plain third-person summary.";
  }
  if (type === "journal") {
    return " The user-selected format is JOURNAL: the Chinese text must be first-person diary-style (我…), not third-person news prose or a dialogue script.";
  }
  return " The user-selected format is STORY: the Chinese text must be narrative prose, not primarily a dialogue transcript or diary entry.";
}

function extractJson(text: string) {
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

function stringifyField(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function sectionFromUnknown(entry: unknown) {
  if (!entry || typeof entry !== "object") return entry;

  const o = entry as Record<string, unknown>;
  return {
    hanzi: stringifyField(o.hanzi ?? o.chinese ?? o.zh ?? o.text ?? o.simplified),
    pinyin: stringifyField(o.pinyin ?? o.py ?? o.romanization),
    english: stringifyField(o.english ?? o.en ?? o.translation),
  };
}

function normalizeLessonJsonForSchema(lesson: unknown): unknown {
  if (!lesson || typeof lesson !== "object") {
    return lesson;
  }

  const o = lesson as Record<string, unknown>;
  const raw = o.sections;

  if (!Array.isArray(raw)) {
    return lesson;
  }

  const sections = raw.map(sectionFromUnknown);

  return { ...o, sections };
}

function normalizeSeriesJsonForSchema(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") {
    return raw;
  }

  const o = raw as Record<string, unknown>;
  const episodes = o.episodes;

  if (!Array.isArray(episodes)) {
    return raw;
  }

  return {
    ...o,
    episodes: episodes.map((episode) => normalizeLessonJsonForSchema(episode)),
  };
}

function formatFocusCharacters(characters: FocusCharacter[]) {
  return characters
    .map((entry) => {
      const details = [entry.pinyin, entry.definition].filter(Boolean).join(" - ");

      return details ? `${entry.hanzi} (${details})` : entry.hanzi;
    })
    .join(", ");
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

/** Always appended so infinite + studio paths share the same rules (no random omission). */
const POP_CULTURE_GUIDANCE_PREMISE = `
- Familiar media or meme flavor is optional: add it only when it clearly fits the seeds and the scene you are proposing; if a plain everyday premise is stronger, skip pop culture entirely. Never make the core idea revolve around specific real celebrities or performers unless the seeds or scenario obviously call for that; prefer fictional or unnamed people.`;

const POP_CULTURE_GUIDANCE_LESSON = `
- Pop culture (films, TV, games, books, memes): include only when it clearly fits the stated topic or plot and helps the learner—omit it when the story reads better without it. Do not build the lesson around specific real celebrities; use generic roles, fictional characters, or unnamed figures unless the topic text itself explicitly frames a scenario that requires a named reference. When you must use a foreign title or name, prefer natural Chinese transliteration and keep it brief.`;

function buildGradedLessonSystemPrompt(
  kind: "story" | "series",
  lessonTextFormat: StoryType,
): string {
  const subject = kind === "story" ? "reading lessons" : "reading series";
  return `You create polished graded Chinese ${subject} for learners. Return ONLY valid JSON. Pinyin must align section-by-section with the Chinese text. Use tone marks rather than tone numbers. Avoid foreign names when possible; use Chinese transliterations only when a recognizable foreign title or name is clearly required by the scenario described in the user message.${buildLessonFormatSystemClause(lessonTextFormat)} When the user asks for longer text or more sections, keep the same format — never switch genre to hit a length target.`;
}

// Muse Ember requires reasoning and shares its token allowance with the answer.
const FREE_COMPLETION_LIMITS = { lesson: 10_000, series: 24_000, premise: 2_000 };

const MAX_PAID_REVISIONS = 5;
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

function invalidLesson() {
  return new AiGenerationError(502, "The AI provider returned an incomplete lesson. Please try again.");
}

async function callOpenRouter(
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
  const maxTokens = (isFree ? FREE_COMPLETION_LIMITS : OPENROUTER_COMPLETION_LIMITS)[completionKind];
  const jsonSchema = z.toJSONSchema(schema, { target: "draft-7" });
  delete jsonSchema.$schema;
  let retries = 0;
  let firstAttempt = true;

  for (;;) {
    checkDeadline(generation);
    const structured = !options.allowUnstructuredIdea || !generation.modelsWithoutStructuredOutput.has(model);
    const body = JSON.stringify({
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
    });
    // UTF-8 bytes plus framing give a conservative estimate across tokenizers.
    const estimate = {
      rates: getModelTokenRates(model),
      promptTokens: Buffer.byteLength(body, "utf8") + 512,
      maxCompletionTokens: maxTokens,
    };
    if (generation.spend) {
      checkGenerationSpend(generation.spend, estimate, { purpose: options.purpose, firstAttempt });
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
        body,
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

async function fetchLessonPayload<T>(
  generation: AiGeneration,
  userContent: string,
  lessonTextFormat: StoryType,
  kind: "story" | "series",
  schema: z.ZodType<T>,
  normalize: (raw: unknown) => unknown,
  purpose: "lesson" | "revision",
): Promise<T> {
  const rawText = await callOpenRouter(generation, {
    model: generation.model,
    purpose,
    schemaName: kind === "story" ? "graded_lesson" : "graded_series",
    schema,
    completionKind: kind === "story" ? "lesson" : "series",
    temperature: 0.8,
    messages: [
      {
        role: "system",
        content: buildGradedLessonSystemPrompt(kind, lessonTextFormat) + getModelPlanningInstruction(generation.model),
      },
      { role: "user", content: userContent },
    ],
  });

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(extractJson(rawText));
  } catch {
    throw invalidLesson();
  }

  const checked = schema.safeParse(normalize(rawJson));
  if (!checked.success) throw invalidLesson();
  return checked.data;
}

function fetchSingleLessonPayloadFromModel(
  generation: AiGeneration,
  userContent: string,
  type: StoryType,
  purpose: "lesson" | "revision" = "lesson",
) {
  return fetchLessonPayload(generation, userContent, type, "story", generatedStorySchema, normalizeLessonJsonForSchema, purpose);
}

function fetchSingleSeriesPayloadFromModel(
  generation: AiGeneration,
  userContent: string,
  type: StoryType,
) {
  return fetchLessonPayload(generation, userContent, type, "series", generatedSeriesSchema, normalizeSeriesJsonForSchema, "lesson");
}

async function reviseLessonToMeetMinCjk(generation: AiGeneration, input: {
  payload: GeneratedStoryPayload;
  minCjk: number;
  actualCjk: number;
  hskLevel: HskLevel;
  type: StoryType;
  framingLines: string;
}) {
  const deficit = input.minCjk - input.actualCjk;
  const serialized = JSON.stringify(
    {
      title: input.payload.title,
      titleTranslation: input.payload.titleTranslation,
      summary: input.payload.summary,
      sections: input.payload.sections,
    },
    null,
    0,
  );

  const userContent = `Your previous Chinese lesson JSON was too short.

We count ONLY Chinese characters (CJK unified: U+4E00–U+9FFF and extension A) inside every section's "hanzi" string — ignore punctuation, Latin letters, digits, and whitespace. Your lesson had about ${input.actualCjk} such characters; the HARD MINIMUM is ${input.minCjk}. Add at least ${deficit} more Chinese characters across the hanzi text (new or longer sections).

Framing:
${input.framingLines}

HSK ${input.hskLevel}.

${getLessonFormatRequirements(input.type)}

Return a COMPLETE replacement JSON object with keys "title", "titleTranslation", "summary", "sections". Keep the same premise and titles when possible, but you must expand so total CJK count in all "hanzi" fields is >= ${input.minCjk}. When expanding, you MUST keep the mandatory format above (e.g. dialogue stays dialogue; do not convert to narrative to add words). Each section needs accurate pinyin and English aligned with the Chinese.${POP_CULTURE_GUIDANCE_LESSON}

Previous JSON (expand this; do not return a shorter lesson):
${serialized}`;

  return fetchSingleLessonPayloadFromModel(generation, userContent, input.type, "revision");
}

async function ensureLessonMeetsMinCjk(generation: AiGeneration, input: {
  payload: GeneratedStoryPayload;
  minCjk: number;
  hskLevel: HskLevel;
  type: StoryType;
  framingLines: string;
}) {
  let payload = input.payload;
  let count = countCjkHanziInSections(payload.sections);
  let best = payload;
  let bestCount = count;
  const maxRevisions = generation.tier === "free" ? 1 : MAX_PAID_REVISIONS;
  let lastCount = -1;
  let sameCountStreak = 0;

  for (let attempt = 0; attempt < maxRevisions && count < input.minCjk; attempt += 1) {
    if (count === lastCount) {
      sameCountStreak += 1;
      if (sameCountStreak >= 2) {
        break;
      }
    } else {
      sameCountStreak = 0;
    }
    lastCount = count;

    try {
      payload = await reviseLessonToMeetMinCjk(generation, {
        payload,
        minCjk: input.minCjk,
        actualCjk: count,
        hskLevel: input.hskLevel,
        type: input.type,
        framingLines: input.framingLines,
      });
    } catch (error) {
      if (error instanceof AiSpendBudgetError && bestCount > 0) return best;
      throw error;
    }
    count = countCjkHanziInSections(payload.sections);
    if (count > bestCount) {
      best = payload;
      bestCount = count;
    }
  }

  if (count < input.minCjk) {
    if (generation.spend && generation.spend.spentUsd >= generation.spend.limitUsd && bestCount > 0) return best;
    throw invalidLesson();
  }
  return payload;
}

async function ensureSeriesEpisodesMeetMinCjk(generation: AiGeneration, input: {
  episodes: GeneratedStoryPayload[];
  minCjkPerEpisode: number;
  hskLevel: HskLevel;
  type: StoryType;
  seriesTitleTranslation: string;
}) {
  const out: GeneratedStoryPayload[] = [];

  for (let ei = 0; ei < input.episodes.length; ei += 1) {
    const ep = input.episodes[ei]!;
    const framingLines = `This is episode ${ei + 1} of ${input.episodes.length} in the series "${input.seriesTitleTranslation}". Mandatory text format for the whole series: ${input.type}. It should read well on its own and fit the three-episode arc (intro → develop → close).`;
    const ensured = await ensureLessonMeetsMinCjk(generation, {
      payload: ep,
      minCjk: input.minCjkPerEpisode,
      hskLevel: input.hskLevel,
      type: input.type,
      framingLines,
    });
    out.push(ensured);
  }

  return out;
}

function normalizeStoryIdeaJson(raw: unknown): unknown {
  if (!raw || typeof raw !== "object") {
    return raw;
  }

  const o = raw as Record<string, unknown>;
  const kindRaw = o.kind;
  const kind = typeof kindRaw === "string" ? kindRaw.trim().toLowerCase() : "";

  if (kind === "new_words" || kind === "newwords" || kind === "reshuffle") {
    return { kind: "new_words" };
  }

  if (kind === "idea") {
    const text =
      stringifyField(o.text) ||
      stringifyField(o.idea) ||
      stringifyField(o.topic) ||
      stringifyField(o.description);
    return { kind: "idea", text };
  }

  return raw;
}

export async function generateStoryIdeaWithModel(generation: AiGeneration, input: {
  hskLevel: HskLevel;
  seedWords: string[];
}): Promise<StoryIdeaCallResult> {
  const wordList = input.seedWords.length
    ? input.seedWords.join(", ")
    : "(no seed list — invent a fresh everyday premise)";

  const model = generation.tier === "free" ? generation.model : getOpenRouterIdeaModel();
  const content = await callOpenRouter(generation, {
    model,
    purpose: "premise",
    allowUnstructuredIdea: generation.tier !== "free" && model !== generation.model,
    schemaName: "lesson_idea",
    schema: ideaOutputSchema,
    temperature: 0.85,
    completionKind: "premise",
    messages: [
      {
        role: "system",
        content:
          'You invent short English premises for Chinese graded readers. Reply with ONE JSON object only, no markdown. Allowed shapes: {"kind":"idea","text":"..."} OR {"kind":"new_words","text":null}. The "text" field is 1–3 sentences in English describing a concrete scene or situation suitable as a story topic.',
      },
      {
        role: "user",
        content: `HSK level (for vocabulary spirit only): ${input.hskLevel}

Seed words (optional background flavor only — NOT the plot engine): ${wordList}

Rules:
- The story can be about anything plausible; seeds may appear only as passing detail, or not at all if they would derail the premise.
- Example: a historical warrior tale may mention a mountain in one clause without making the whole story "about climbing".
- If the five seeds are too awkward to combine naturally, respond with {"kind":"new_words","text":null} so we can draw a new batch.
- "text" must be English only, specific, and learner-friendly (no graphic violence, no sexual content).${POP_CULTURE_GUIDANCE_PREMISE}`,
      },
    ],
  });

  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(extractJson(content));
  } catch {
    throw new AiGenerationError(502, "The AI provider returned an invalid story idea. Please try again.");
  }

  const normalized = normalizeStoryIdeaJson(parsedJson);
  const checked = storyIdeaResponseSchema.safeParse(normalized);

  if (!checked.success) {
    throw new AiGenerationError(502, "The AI provider returned an invalid story idea. Please try again.");
  }

  if (checked.data.kind === "new_words") {
    return { status: "new_words" };
  }

  return { status: "idea", text: checked.data.text };
}

export async function generateStoryWithModel(generation: AiGeneration, input: {
  topic: string;
  hskLevel: HskLevel;
  type: StoryType;
  length: "short" | "medium" | "long";
  focusCharacters?: FocusCharacter[];
}) {
  const focusCharactersBrief =
    input.focusCharacters && input.focusCharacters.length
      ? `- Naturally include each of these focus characters at least once: ${formatFocusCharacters(input.focusCharacters)}
- Prefer common, learner-friendly words built around those characters.
- Keep the use of those characters natural rather than forced.`
      : "";

  const minCjk = STANDALONE_LESSON_MIN_HANZI[input.length];
  const userContent = `Create one HSK ${input.hskLevel} graded Chinese reading lesson.

Topic / situation: ${input.topic}

${getLessonFormatRequirements(input.type)}

Other requirements:
- ${getHskBrief(input.hskLevel)}
- Length: ${getStandaloneLengthBriefWithMinimum(input.length)}
${focusCharactersBrief}
- Return JSON with this exact shape:
{
  "title": "Chinese title",
  "titleTranslation": "Natural English lesson title",
  "summary": "1-2 sentence English summary for the library card",
  "sections": [
    {
      "hanzi": "Chinese text for one section",
      "pinyin": "Matching pinyin for that section",
      "english": "Natural English translation for that section"
    }
  ]
}
- Each section should be a coherent chunk, not a single word.
- Every section MUST include non-empty string values for "hanzi", "pinyin", and "english" (no nulls, no missing keys).
- Make the lesson pleasant to read and useful for study.${POP_CULTURE_GUIDANCE_LESSON}`;

  const first = await fetchSingleLessonPayloadFromModel(generation, userContent, input.type);
  const framingLines = `Topic: ${input.topic}. Keep the same text format (${input.type}) when expanding.`;
  const ensured = await ensureLessonMeetsMinCjk(generation, {
    payload: first,
    minCjk,
    hskLevel: input.hskLevel,
    type: input.type,
    framingLines,
  });
  return mapEpisodeToGenerated(ensured);
}

function mapEpisodeToGenerated(episode: GeneratedStoryPayload): GeneratedSeriesEpisode {
  const hanziText = episode.sections.map((section) => section.hanzi).join("\n");
  const pinyinText = episode.sections.map((section) => section.pinyin).join("\n");
  const englishTranslation = episode.sections
    .map((section) => section.english)
    .join("\n\n");

  return {
    ...episode,
    excerpt: episode.sections[0]?.hanzi.slice(0, 72) ?? episode.title,
    hanziText,
    pinyinText,
    englishTranslation,
  };
}

export async function generateSeriesWithModel(generation: AiGeneration, input: {
  topic: string;
  hskLevel: HskLevel;
  type: StoryType;
  length: "short" | "medium" | "long";
  focusCharacters?: FocusCharacter[];
}) {
  const focusCharactersBrief =
    input.focusCharacters && input.focusCharacters.length
      ? `- Naturally include each of these focus characters at least once across the three episodes: ${formatFocusCharacters(input.focusCharacters)}
- Spread them across episodes when it feels natural; do not force every character into every episode.`
      : "";

  const minPerEp = SERIES_EPISODE_MIN_HANZI[input.length];
  const userContent = `Create a THREE-EPISODE HSK ${input.hskLevel} Chinese graded-reader series.

Topic / arc: ${input.topic}

Each of the three episodes must obey the SAME text format (this is mandatory for every episode):
${getLessonFormatRequirements(input.type)}

Overall requirements:
- ${getHskBrief(input.hskLevel)}
- Per-episode length: ${getSeriesEpisodeLengthBriefWithMinimum(input.length)}
- Episodes should connect as a light arc (same setting or characters when natural) while each episode still reads well on its own.
- Episode 1 introduces the situation; episode 2 develops it; episode 3 brings a satisfying close or reflection.
${focusCharactersBrief}

Return JSON with this exact shape:
{
  "seriesTitle": "Chinese series title",
  "seriesTitleTranslation": "Natural English series title for the library",
  "seriesSummary": "One or two English sentences describing the whole series for a library card",
  "episodes": [
    {
      "title": "Chinese title episode 1",
      "titleTranslation": "English lesson title episode 1",
      "summary": "English summary for episode 1 library card",
      "sections": [
        {
          "hanzi": "Chinese text for one section",
          "pinyin": "Matching pinyin for that section",
          "english": "Natural English translation for that section"
        }
      ]
    },
    { "title": "...", "titleTranslation": "...", "summary": "...", "sections": [...] },
    { "title": "...", "titleTranslation": "...", "summary": "...", "sections": [...] }
  ]
}

- "episodes" must contain exactly 3 objects in order (episodes 1, 2, and 3).
- Each episode needs the same section structure as a standalone lesson.
- Every section MUST be an object with non-empty string values for "hanzi", "pinyin", and "english" (no nulls, no missing keys).${POP_CULTURE_GUIDANCE_LESSON}`;

  const first = await fetchSingleSeriesPayloadFromModel(generation, userContent, input.type);
  const episodes = await ensureSeriesEpisodesMeetMinCjk(generation, {
    episodes: first.episodes,
    minCjkPerEpisode: minPerEp,
    hskLevel: input.hskLevel,
    type: input.type,
    seriesTitleTranslation: first.seriesTitleTranslation,
  });

  return { ...first, episodes: episodes.map(mapEpisodeToGenerated) };
}

export async function generateSeriesNextEpisodeWithModel(generation: AiGeneration, input: {
  hskLevel: HskLevel;
  type: StoryType;
  length: "short" | "medium" | "long";
  nextEpisodeNumber: number;
  seriesTitle: string;
  seriesTitleTranslation: string;
  seriesSummary: string;
  priorEpisodesContext: string;
}) {
  const minCjk = SERIES_EPISODE_MIN_HANZI[input.length];
  const userContent = `You are writing the NEXT episode of an existing Chinese graded-reader series (episode ${input.nextEpisodeNumber} in order). Continue the same story world, voice, and learner level. Do not summarize earlier episodes as a recap lesson — advance the plot or emotional arc naturally.

Series title (Chinese): ${input.seriesTitle}
Series title (English): ${input.seriesTitleTranslation}
Series summary: ${input.seriesSummary}

--- Prior episodes (for continuity; match characters, setting, and tone) ---
${input.priorEpisodesContext}
---

Write ONLY episode ${input.nextEpisodeNumber}.

${getLessonFormatRequirements(input.type)}

Other requirements:
- ${getHskBrief(input.hskLevel)}
- Length: ${getSeriesEpisodeLengthBriefWithMinimum(input.length)}
- Return JSON for a single lesson object with this exact shape:
{
  "title": "Chinese title",
  "titleTranslation": "Natural English lesson title",
  "summary": "1-2 sentence English summary for the library card",
  "sections": [
    {
      "hanzi": "Chinese text for one section",
      "pinyin": "Matching pinyin for that section",
      "english": "Natural English translation for that section"
    }
  ]
}
- Each section should be a coherent chunk, not a single word.
- Every section MUST include non-empty string values for "hanzi", "pinyin", and "english" (no nulls, no missing keys).
- Make the lesson pleasant to read and useful for study.${POP_CULTURE_GUIDANCE_LESSON}`;

  const first = await fetchSingleLessonPayloadFromModel(generation, userContent, input.type);
  const framingLines = `Series: "${input.seriesTitleTranslation}". Episode ${input.nextEpisodeNumber}. Keep text format (${input.type}) when expanding. Continue the arc from the prior episodes excerpt above.`;
  const ensured = await ensureLessonMeetsMinCjk(generation, {
    payload: first,
    minCjk,
    hskLevel: input.hskLevel,
    type: input.type,
    framingLines,
  });

  return mapEpisodeToGenerated(ensured);
}
