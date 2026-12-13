import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";

import { EmptyState } from "@/components/EmptyState";
import { Pill } from "@/components/Pill";
import { ReadingList } from "@/components/ReadingList";
import { mobileApi } from "@/lib/api";
import { getHskLabel } from "@/lib/content";
import { useMobileApp } from "@/lib/mobile-app-context";
import { colors } from "@/lib/theme";
import { hskLevels, type ReaderStory, type HskLevel } from "@/types/content";

export default function InfiniteScreen() {
  const [level, setLevel] = useState<HskLevel>("2");
  return <LevelStream key={level} hskLevel={level} setHskLevel={setLevel} />;
}

function LevelStream({
  hskLevel,
  setHskLevel,
}: {
  hskLevel: HskLevel;
  setHskLevel: (level: HskLevel) => void;
}) {
  const { refreshBootstrap, sessionToken, generationAvailable } = useMobileApp();
  const [story, setStory] = useState<ReaderStory | null>(null);
  const [mode, setMode] = useState<"vocab" | "random" | "generated" | null>(null);
  const [targetHanzi, setTargetHanzi] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const seen = useRef<string[]>([]);
  const [action, setAction] = useState({ generate: false });

  useEffect(() => {
    const controller = new AbortController();
    setIsLoading(true);
    setError(null);
    void mobileApi
      .fetchInfiniteNext(sessionToken, hskLevel, seen.current, controller.signal, action.generate)
      .then((response) => {
        if (controller.signal.aborted) return;
        setStory(response.story);
        setMode(response.mode);
        setTargetHanzi(response.targetHanzi ?? null);
        seen.current = [...seen.current, response.story.id].slice(-40);
        if (response.mode === "generated") void refreshBootstrap();
      })
      .catch((cause) => {
        if (controller.signal.aborted) return;
        setStory(null);
        setError(cause instanceof Error ? cause.message : "Could not load the next lesson.");
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsLoading(false);
      });
    return () => controller.abort();
  }, [action, hskLevel, sessionToken, refreshBootstrap]);

  const next = (generate = false) => setAction({ generate });
  const header = (
    <>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Infinite</Text>
        <Text style={styles.title}>Find your next lesson</Text>
        <Text style={styles.subtitle}>Practice vocabulary with unread stories from the library.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pills}>
          {hskLevels.map((level) => (
            <Pill
              key={level}
              label={`HSK ${level}`}
              active={hskLevel === level}
              onPress={() => setHskLevel(level)}
            />
          ))}
        </ScrollView>
      </View>

      {isLoading ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator color={colors.accent} />
          <Text style={styles.loadingText}>Loading the next lesson...</Text>
        </View>
      ) : error ? (
        <>
          <EmptyState title="Could not load a lesson" message={error} />
          <Pressable style={styles.secondaryButton} onPress={() => next()}>
            <Text style={styles.secondaryButtonText}>Try the library again</Text>
          </Pressable>
          {sessionToken && generationAvailable ? (
            <Pressable style={styles.primaryButton} onPress={() => next(true)}>
              <Text style={styles.primaryButtonText}>Generate a private lesson · 1 free request</Text>
            </Pressable>
          ) : null}
        </>
      ) : !story ? (
        <EmptyState
          title="No lessons for this level"
          message="Add more stories or change the selected HSK band."
        />
      ) : (
        <>
          <View style={styles.storyChrome}>
            <Text style={styles.modeLabel}>
              Infinite · {getHskLabel(story.hskLevel)}
              {mode ? ` · ${mode}` : ""}
            </Text>
            <Text style={styles.storyTitle}>{story.title}</Text>
            <Text style={styles.storyTranslation}>{story.titleTranslation}</Text>
            <Text style={styles.storySummary}>{story.summary}</Text>
            {targetHanzi ? <Text style={styles.targetChip}>Focus character: {targetHanzi}</Text> : null}
          </View>
        </>
      )}
    </>
  );

  const current = !isLoading && !error ? story : null;
  return (
    <ReadingList
      key={current?.id ?? "empty"}
      storyId={current?.id}
      sections={current?.sections.slice(0, 2) ?? []}
      header={header}
      footer={
        current ? (
          <View style={styles.buttonRow}>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/stories/[slug]",
                  params: { slug: current.slug },
                })
              }
              style={[styles.primaryButton, styles.flexButton]}
            >
              <Text style={styles.primaryButtonText}>Open full reader</Text>
            </Pressable>
            <Pressable onPress={() => next()} style={[styles.secondaryButton, styles.flexButton]}>
              <Text style={styles.secondaryButtonText}>Next lesson</Text>
            </Pressable>
          </View>
        ) : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: 16,
    gap: 18,
  },
  hero: {
    gap: 12,
    borderRadius: 28,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 18,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  title: {
    color: colors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: "700",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  pills: {
    gap: 8,
    paddingRight: 12,
  },
  loadingCard: {
    gap: 12,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 24,
    alignItems: "center",
  },
  loadingText: {
    color: colors.textMuted,
    fontSize: 14,
  },
  storyChrome: {
    gap: 6,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 18,
  },
  modeLabel: {
    color: colors.accent,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
  },
  targetChip: {
    alignSelf: "flex-start",
    borderRadius: 999,
    backgroundColor: colors.backgroundMuted,
    color: colors.text,
    fontSize: 13,
    fontWeight: "600",
    marginTop: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  storyTitle: {
    color: colors.text,
    fontSize: 26,
    fontWeight: "700",
  },
  storyTranslation: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: "600",
  },
  storySummary: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 22,
  },
  stack: {
    gap: 12,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 10,
  },
  flexButton: {
    flex: 1,
  },
  primaryButton: {
    borderRadius: 18,
    backgroundColor: colors.accent,
    paddingVertical: 14,
    alignItems: "center",
  },
  primaryButtonText: {
    color: "#ffffff",
    fontSize: 14,
    fontWeight: "700",
  },
  secondaryButton: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    paddingVertical: 14,
    alignItems: "center",
  },
  secondaryButtonText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
  },
});
