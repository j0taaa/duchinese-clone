import Constants from "expo-constants";
import { randomUUID } from "expo-crypto";
import { GenerationAttempts, type ReadingEvent } from "@/lib/retry";
import type {
  AppSeries,
  AppStory,
  GenerationInput,
  HskLevel,
  UsageEntry,
  UserSession,
  VocabularyEntry,
  VocabularyLevelGroup,
  ReaderStory,
} from "@/types/content";

// Expo Go on a physical phone must reach the computer running the API.
const devHost = Constants.expoConfig?.hostUri?.split(":")[0] || "127.0.0.1";
const API_BASE_URL = (
  process.env.EXPO_PUBLIC_API_BASE_URL?.trim() || (__DEV__ ? `http://${devHost}:3000` : "")
).replace(/\/+$/, "");

export class ApiError extends Error {
  readonly status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type JsonInit = {
  method?: "GET" | "POST";
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  generates?: boolean;
};

export type BootstrapResponse = {
  session: { user: UserSession } | null;
  stories: AppStory[];
  series: (Omit<AppSeries, "stories"> & { storyIds: string[] })[];
  generationAvailable: boolean;
  readStoryIds: string[];
  usage: UsageEntry[];
  usageSummary: {
    generations: number;
    totalTokens: number;
    promptTokens: number;
    completionTokens: number;
    costCredits: string;
  };
  storyViewCounts: Record<string, number>;
};

type AuthResponse = {
  ok: true;
  token: string;
  user: UserSession;
};

export type InfiniteNextResponse = {
  ok: true;
  mode: "vocab" | "random" | "generated";
  targetHanzi?: string;
  story: ReaderStory;
};

const attempts = new GenerationAttempts();
let onExpiration: ((token: string) => void) | undefined;

export function subscribeToExpiration(handler: (token: string) => void) {
  onExpiration = handler;
  return () => {
    if (onExpiration === handler) onExpiration = undefined;
  };
}

async function request<T>(path: string, init: JsonInit = {}, etag?: string) {
  if (!API_BASE_URL || (!__DEV__ && !API_BASE_URL.startsWith("https://"))) {
    throw new Error("Set EXPO_PUBLIC_API_BASE_URL to the HTTPS address of the HanziLane server.");
  }
  const body = init.body === undefined ? undefined : JSON.stringify(init.body);
  const attempt = init.generates ? attempts.begin(path, body, randomUUID) : null;
  const controller = new AbortController();
  const abort = () => controller.abort();
  if (init.signal?.aborted) abort();
  init.signal?.addEventListener("abort", abort);
  const timer = setTimeout(abort, init.generates ? 315_000 : 20_000);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method: init.method ?? "GET",
      credentials: "omit",
      headers: {
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
        ...(attempt && { "Idempotency-Key": attempt.key }),
        ...(etag && { "If-None-Match": etag }),
      },
      body,
      signal: controller.signal,
    });
    if (response.status === 401 && init.token) onExpiration?.(init.token);
    if (response.status === 304 && etag) return null;
    const data = (await response.json()) as T & { error?: string };
    attempt?.resolve(response.status, response.headers.get("X-Generation-Status") === "failed");
    if (!response.ok)
      throw new ApiError(data.error ?? `Request failed with status ${response.status}`, response.status);
    return { data, etag: response.headers.get("ETag") };
  } catch (error) {
    if (controller.signal.aborted) throw new Error("Connection interrupted. Please try again.");
    if (error instanceof TypeError)
      throw new Error("Cannot reach HanziLane. Check your connection and retry.");
    if (error instanceof SyntaxError) throw new Error("Unexpected server response. Please try again.");
    throw error;
  } finally {
    clearTimeout(timer);
    init.signal?.removeEventListener("abort", abort);
  }
}

async function apiRequest<T>(path: string, init?: JsonInit): Promise<T> {
  const result = await request<T>(path, init);
  if (!result) throw new Error("Unexpected empty response");
  return result.data;
}

export const mobileApi = {
  baseURL: API_BASE_URL,
  resetSession() {
    attempts.clear();
  },
  fetchBootstrap(token: string | null, signal: AbortSignal) {
    return apiRequest<BootstrapResponse>("/api/mobile/bootstrap?v=2", { token, signal });
  },
  fetchStory(token: string | null, slug: string, signal: AbortSignal) {
    return apiRequest<{ story: ReaderStory }>(`/api/mobile/stories/${encodeURIComponent(slug)}`, {
      token,
      signal,
    });
  },
  fetchVocabulary(signal: AbortSignal, etag?: string) {
    return request<VocabularyLevelGroup[]>("/api/mobile/vocabulary", { signal }, etag);
  },
  fetchVocabularyStats(token: string, signal: AbortSignal) {
    return apiRequest<Record<string, { readCount: number; lastReadAt: string | null }>>(
      "/api/mobile/vocabulary/stats",
      { token, signal },
    );
  },
  signIn(email: string, password: string) {
    return apiRequest<AuthResponse>("/api/mobile/auth/sign-in", {
      method: "POST",
      body: { email, password },
    });
  },
  signUp(name: string, email: string, password: string) {
    return apiRequest<AuthResponse>("/api/mobile/auth/sign-up", {
      method: "POST",
      body: { name, email, password },
    });
  },
  signOut(token: string | null) {
    return apiRequest<{ ok: true }>("/api/mobile/auth/sign-out", {
      method: "POST",
      token,
    });
  },
  generateLesson(
    token: string,
    input: Omit<GenerationInput, "mode" | "visibility"> & {
      creationMode: "story" | "series";
      visibility: "private_user" | "public_user";
    },
  ) {
    return apiRequest<
      | {
          ok: true;
          kind: "story";
          story: { id: string; slug: string; title: string; titleTranslation: string };
        }
      | {
          ok: true;
          kind: "series";
          series: { slug: string; titleTranslation: string };
          firstStory: { slug: string; titleTranslation: string };
        }
    >("/api/mobile/stories/generate", {
      method: "POST",
      token,
      body: input,
      generates: true,
    });
  },
  appendSeriesEpisode(token: string, seriesSlug: string) {
    return apiRequest<{
      ok: true;
      story: { id: string; slug: string; titleTranslation: string; episode: number };
    }>(`/api/mobile/series/${encodeURIComponent(seriesSlug)}/append-episode`, {
      method: "POST",
      token,
      generates: true,
    });
  },
  markRead(token: string, event: ReadingEvent, signal: AbortSignal) {
    return apiRequest<{ ok: true; skipped?: boolean }>("/api/mobile/stories/read", {
      method: "POST",
      token,
      body: event,
      signal,
    });
  },
  trackView(token: string | null, storyId: string) {
    return apiRequest<{ ok: true }>("/api/mobile/views/story", {
      method: "POST",
      token,
      body: { storyId },
    });
  },
  fetchReviewCharacters(token: string, hskLevel: string, signal: AbortSignal) {
    return apiRequest<{
      characters: Array<
        Omit<VocabularyEntry, "hskLevel"> & {
          hskLevel: HskLevel;
        }
      >;
    }>(`/api/mobile/stories/review-characters?hskLevel=${encodeURIComponent(hskLevel)}`, {
      token,
      signal,
    });
  },
  fetchInfiniteNext(
    token: string | null,
    hskLevel: string,
    excludeIds: string[],
    signal: AbortSignal,
    generate = false,
  ) {
    return apiRequest<InfiniteNextResponse>("/api/mobile/infinite/next", {
      method: "POST",
      token,
      body: { hskLevel, excludeIds, generate, continuous: !generate },
      signal,
      generates: generate,
    });
  },
};
