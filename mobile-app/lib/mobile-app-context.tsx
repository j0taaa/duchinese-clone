import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ActivityIndicator, AppState, Pressable, Text, View } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { SafeAreaView } from "react-native-safe-area-context";

import { ApiError, mobileApi, subscribeToExpiration, type BootstrapResponse } from "@/lib/api";
import { buildCatalog } from "@/lib/catalog";
import { ReadingQueue, type ReadingEvent } from "@/lib/retry";
import { recoverSession, saveSession } from "@/lib/session";
import { colors } from "@/lib/theme";
import { hskLevels, type GenerationInput, type PublicAuthorProfile, type UserSession } from "@/types/content";

export const feedLevelKey = "hanzilane:infinite-hsk-level";

async function loadFirstStory(token: string | null, signal: AbortSignal) {
  const saved = await AsyncStorage.getItem(feedLevelKey).catch(() => null);
  const level = hskLevels.find((item) => item === saved) ?? "1";
  const last = await AsyncStorage.getItem("hanzi-last-" + level).catch(() => null);
  const recent = last && /^[a-zA-Z0-9_-]{1,128}$/.test(last) ? [last] : [];
  const first = await mobileApi.fetchInfiniteNext(token, level, recent, signal).catch(() => null);
  return { level, story: first?.story };
}

type MobileAppContextValue = ReturnType<typeof buildCatalog> & {
  session: UserSession | null;
  sessionToken: string | null;
  getFirstStory: () => ReturnType<typeof loadFirstStory> | null;
  readStoryIds: string[];
  usage: BootstrapResponse["usage"];
  usageSummary: BootstrapResponse["usageSummary"];
  generationAvailable: boolean;
  storyViewCounts: Map<string, number>;
  vocabularyRevision: number;
  isSignedIn: boolean;
  refreshBootstrap: () => Promise<void>;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string }) => Promise<void>;
  signOut: () => Promise<void>;
  markRead: (event: ReadingEvent) => void;
  recordView: (storyId: string) => Promise<void>;
  getAuthorProfile: (userId: string) => PublicAuthorProfile | null;
  generateLesson: (input: GenerationInput) => ReturnType<typeof mobileApi.generateLesson>;
  appendSeriesEpisode: (slug: string) => Promise<{ slug: string }>;
};

const MobileAppContext = createContext<MobileAppContextValue | null>(null);

function Loading({ message }: { message: string }) {
  return (
    <View style={{ flex: 1, justifyContent: "center", padding: 20, gap: 12 }}>
      <ActivityIndicator color={colors.accent} />
      <Text style={{ textAlign: "center", color: colors.text }}>{message}</Text>
    </View>
  );
}

function Notice({ message, action, label }: { message: string; action: () => void; label: string }) {
  return (
    <SafeAreaView edges={["top"]} style={{ backgroundColor: colors.accentSoft }}>
      <View style={{ flexDirection: "row", padding: 12, gap: 12, alignItems: "center" }}>
        <Text accessibilityLiveRegion="polite" style={{ flex: 1, color: colors.text }}>
          {message}
        </Text>
        <Pressable accessibilityRole="button" onPress={action} hitSlop={8}>
          <Text style={{ fontWeight: "700", color: colors.text }}>{label}</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

export function MobileAppProvider({ children }: { children: ReactNode }) {
  const [account, setAccount] = useState<{ token: string | null; version: number }>();
  const [notice, setNotice] = useState<string | null>(null);
  const current = useRef<string | null>(null);

  const changeSession = useCallback((token: string | null, message?: string) => {
    current.current = token;
    mobileApi.resetSession();
    setAccount((previous) => ({ token, version: (previous?.version ?? 0) + 1 }));
    setNotice(message ?? null);
    void saveSession(token).catch(() => setNotice("Could not update secure storage on this device."));
  }, []);

  useEffect(() => {
    let active = true;
    void recoverSession()
      .catch(() => null)
      .then((token) => {
        if (!active) return;
        current.current = token;
        setAccount({ token, version: 0 });
      });
    const unsubscribe = subscribeToExpiration((token) => {
      if (current.current === token) changeSession(null, "Session expired. Sign in again to sync progress.");
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, [changeSession]);

  if (!account) return <Loading message="Restoring session…" />;
  return (
    <>
      {notice ? <Notice message={notice} action={() => setNotice(null)} label="Dismiss" /> : null}
      {/* Remount all account-scoped data and screens when the identity changes. */}
      <SessionProvider key={account.version} token={account.token} changeSession={changeSession}>
        {children}
      </SessionProvider>
    </>
  );
}

function SessionProvider({
  token,
  changeSession,
  children,
}: {
  token: string | null;
  changeSession: (token: string | null, message?: string) => void;
  children: ReactNode;
}) {
  const [data, setData] = useState<BootstrapResponse>();
  const [error, setError] = useState<string | null>(null);
  const [syncError, setSyncError] = useState(false);
  const [vocabularyRevision, setVocabularyRevision] = useState(0);
  const request = useRef<AbortController | null>(null);
  const active = useRef(true);
  const queue = useRef(new ReadingQueue());
  const flush = useRef<() => void>(() => {});
  const recentViews = useRef(new Map<string, number>());
  const firstStory = useRef<ReturnType<typeof loadFirstStory> | null>(null);
  const getFirstStory = useCallback(() => firstStory.current, []);
  const completions = useRef(new Set<string>());

  const refreshBootstrap = useCallback(async () => {
    if (!active.current) return;
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setError(null);
    try {
      const snapshot = await mobileApi.fetchBootstrap(token, controller.signal);
      if (controller.signal.aborted) return;
      if (!Array.isArray(snapshot.stories)) throw new Error("Update the HanziLane server to use this app.");
      const completed = new Set([...snapshot.readStoryIds, ...completions.current]);
      setData({ ...snapshot, readStoryIds: [...completed] });
    } catch (cause) {
      if (!controller.signal.aborted)
        setError(cause instanceof Error ? cause.message : "Could not load lessons.");
    }
  }, [token]);

  useEffect(() => {
    active.current = true;
    void refreshBootstrap();
    const controller = new AbortController();
    // Overlap the initial feed request with catalog and account loading.
    firstStory.current = loadFirstStory(token, controller.signal);
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;

    const retry = () => {
      if (!token || controller.signal.aborted) return;
      clearTimeout(timer);
      void queue.current
        .flush(async (event) => {
          const result = await mobileApi.markRead(token, event, controller.signal).catch((cause) => {
            // A removed or changed lesson must not block every subsequent sync.
            if (cause instanceof ApiError && [400, 404].includes(cause.status)) return null;
            throw cause;
          });
          if (!result || controller.signal.aborted) return;
          if (result.skipped) {
            changeSession(null, "Session expired. Sign in again to sync progress.");
            return;
          }
          if (event.completed) {
            completions.current.add(event.storyId);
            setData((old) =>
              old && !old.readStoryIds.includes(event.storyId)
                ? { ...old, readStoryIds: [event.storyId, ...old.readStoryIds] }
                : old,
            );
          }
          if (event.sectionIndex !== undefined) setVocabularyRevision((value) => value + 1);
          setSyncError(false);
          failures = 0;
        })
        .catch(() => {
          if (controller.signal.aborted) return;
          setSyncError(true);
          if (failures < 3) timer = setTimeout(retry, 1000 * 2 ** failures++);
        });
    };

    flush.current = retry;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        retry();
        void refreshBootstrap();
      }
    });
    return () => {
      active.current = false;
      controller.abort();
      request.current?.abort();
      clearTimeout(timer);
      subscription.remove();
    };
  }, [token, changeSession, refreshBootstrap]);

  const markRead = useCallback(
    (event: ReadingEvent) => {
      if (!token) return;
      queue.current.add(event);
      flush.current();
    },
    [token],
  );

  const recordView = useCallback(
    async (storyId: string) => {
      const now = Date.now();
      const views = recentViews.current;
      if (now - (views.get(storyId) ?? 0) < 300_000) return;
      views.set(storyId, now);
      try {
        await mobileApi.trackView(token, storyId);
        setData(
          (old) =>
            old && {
              ...old,
              storyViewCounts: { ...old.storyViewCounts, [storyId]: (old.storyViewCounts[storyId] ?? 0) + 1 },
            },
        );
      } catch {
        views.delete(storyId);
      }
    },
    [token],
  );

  async function signOut() {
    changeSession(null);
    if (token) await mobileApi.signOut(token).catch(() => {});
  }

  const catalog = useMemo(() => data && buildCatalog(data), [data?.session, data?.stories, data?.series]);
  const storyViewCounts = useMemo(
    () => new Map(Object.entries(data?.storyViewCounts ?? {})),
    [data?.storyViewCounts],
  );

  if (!data || !catalog) {
    if (!error) return <Loading message="Loading lessons…" />;
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <Notice message={error} action={refreshBootstrap} label="Retry" />
        {token ? <Notice message="Switch account" action={signOut} label="Sign out" /> : null}
      </View>
    );
  }

  const value: MobileAppContextValue = {
    ...catalog,
    session: data.session?.user ?? null,
    sessionToken: token,
    getFirstStory,
    readStoryIds: data.readStoryIds,
    usage: data.usage,
    usageSummary: data.usageSummary,
    generationAvailable: data.generationAvailable,
    storyViewCounts,
    vocabularyRevision,
    isSignedIn: Boolean(data.session && token),
    refreshBootstrap,
    async signIn({ email, password }) {
      const result = await mobileApi.signIn(email, password);
      if (active.current) changeSession(result.token);
    },
    async signUp({ name, email, password }) {
      const result = await mobileApi.signUp(name, email, password);
      if (active.current) changeSession(result.token);
    },
    signOut,
    markRead,
    recordView,
    getAuthorProfile(userId) {
      const stories = catalog.publicStories.filter((story) => story.authorUserId === userId);
      const first = stories[0];
      return first
        ? {
            user: { id: userId, name: first.authorName ?? "Reader", image: first.authorImage },
            stories,
            series: catalog.publicSeries.filter((entry) => entry.ownerUserId === userId),
          }
        : null;
    },
    async generateLesson({ mode, visibility, ...input }) {
      if (!token) throw new Error("Sign in to generate lessons.");
      const result = await mobileApi.generateLesson(token, {
        ...input,
        creationMode: mode,
        visibility: visibility === "public" ? "public_user" : "private_user",
      });
      await refreshBootstrap();
      if (!active.current) throw new Error("Account changed.");
      return result;
    },
    async appendSeriesEpisode(seriesSlug) {
      if (!token) throw new Error("Sign in to continue a series.");
      const result = await mobileApi.appendSeriesEpisode(token, seriesSlug);
      await refreshBootstrap();
      if (!active.current) throw new Error("Account changed.");
      return result.story;
    },
  };
  return (
    <MobileAppContext.Provider value={value}>
      {error ? <Notice message={error} action={refreshBootstrap} label="Retry" /> : null}
      {syncError ? (
        <Notice message="Reading progress has not synced yet." action={() => flush.current()} label="Retry" />
      ) : null}
      {children}
    </MobileAppContext.Provider>
  );
}

export function useMobileApp() {
  const context = useContext(MobileAppContext);
  if (!context) throw new Error("useMobileApp must be used inside MobileAppProvider");
  return context;
}
