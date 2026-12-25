import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, FlatList, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, Tabs } from "expo-router";
import * as Speech from "expo-speech";

import { ReaderSectionCard } from "@/components/ReaderSectionCard";
import { splitSection } from "@/lib/story-pages";
import { mobileApi } from "@/lib/api";
import { feedLevelKey, useMobileApp } from "@/lib/mobile-app-context";
import { colors } from "@/lib/theme";
import { hskLevels, type HskLevel, type ReaderStory } from "@/types/content";
import { addStory, emptyFeed, type FeedItem } from "../../../shared/feed";


type Display = { pinyin: boolean; english: boolean };

export default function FeedScreen() {
  const { getFirstStory } = useMobileApp();
  const [start, setStart] = useState<{ level: HskLevel; story?: ReaderStory }>();
  const level = start?.level;
  const [picker, setPicker] = useState(false);
  const [display, setDisplay] = useState<Display>({ pinyin: true, english: false });
  useEffect(() => {
    let mounted = true;
    void getFirstStory()?.then((initial) => { if (mounted) setStart(initial); });
    return () => { mounted = false; };
  }, [getFirstStory]);

  return (
    <SafeAreaView edges={["left", "right"]} style={styles.screen}>
      <Tabs.Screen options={{
        headerRight: () => (
          <Pressable accessibilityRole="button" disabled={!level} accessibilityState={{ expanded: picker }} onPress={() => setPicker(!picker)}>
            <Text style={styles.action}>HSK {level} ⌄</Text>
          </Pressable>
        ),
      }} />
      {picker && (
        <View style={styles.row}>
          {hskLevels.map((item) => (
            <Pressable key={item} accessibilityRole="button" accessibilityLabel={"HSK " + item}
              onPress={() => {
                if (item !== level) setStart({ level: item });
                setPicker(false);
                void AsyncStorage.setItem(feedLevelKey, item).catch(() => {});
              }}>
              <Text style={[styles.action, item === level && styles.selected]}>{item}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {start ? <Stream key={level} {...start} display={display} setDisplay={setDisplay} /> : <ActivityIndicator style={styles.flex} />}
    </SafeAreaView>
  );
}

function Stream({ level, story, display, setDisplay }: {
  level: HskLevel; story?: ReaderStory; display: Display; setDisplay: (display: Display) => void;
}) {
  const { sessionToken } = useMobileApp();
  const [feed, setFeed] = useState(() => story ? addStory(emptyFeed<ReaderStory>(), story) : emptyFeed<ReaderStory>());
  const [active, setActive] = useState(0);
  const [height, setHeight] = useState(0);
  const [error, setError] = useState(false);
  const list = useRef<FlatList<FeedItem<ReaderStory>>>(null);
  const start = feed.items[0]?.key ?? 0;
  const end = feed.items.at(-1)?.key ?? -1;
  const needsStory = end - active < 2;
  const position = useRef(0);
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === "active");
  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!focused || !foreground || !needsStory || error) return;
    const request = new AbortController();
    void mobileApi.fetchInfiniteNext(sessionToken, level, feed.recent, request.signal)
      .then(({ story }) => {
        if (!request.signal.aborted) setFeed((previous) => addStory(previous, story));
      })
      .catch(() => { if (!request.signal.aborted) setError(true); });
    return () => request.abort();
  }, [sessionToken, level, feed.recent, needsStory, focused, foreground, error]);

  useEffect(() => {
    if (height) list.current?.scrollToOffset({ offset: (position.current - start) * height, animated: false });
  }, [start, height]);

  return (
    <>
      <View style={styles.flex} onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}>
        {height > 0 && (
          <FlatList
            ref={list} data={feed.items} keyExtractor={(item) => String(item.key)}
            pagingEnabled showsVerticalScrollIndicator={false} windowSize={3} initialNumToRender={2}
            getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
            onScroll={({ nativeEvent }) => {
              const key = start + Math.round(nativeEvent.contentOffset.y / height);
              if (key >= start && key <= end && key !== position.current) {
                position.current = key;
                setActive(key);
              }
            }}
            scrollEventThrottle={16}
            renderItem={({ item }) => (
              <View style={{ height }}>
                <Story story={item.story} active={focused && foreground && active === item.key} display={display} />
              </View>
            )}
          />
        )}
      </View>
      {error && active >= end && (
        <Pressable accessibilityRole="button" onPress={() => setError(false)}>
          <Text style={styles.action}>Couldn’t load the next story. Retry</Text>
        </Pressable>
      )}
      <View style={styles.row}>
        {(["pinyin", "english"] as const).map((key) => (
          <Pressable key={key} accessibilityRole="button" accessibilityState={{ selected: display[key] }}
            onPress={() => setDisplay({ ...display, [key]: !display[key] })}>
            <Text style={[styles.action, display[key] && styles.selected]}>{key === "pinyin" ? "Pinyin" : "English"}</Text>
          </Pressable>
        ))}
        <View style={styles.flex} />
        <Pressable accessibilityLabel="Previous lesson" accessibilityRole="button" disabled={active <= start}
          onPress={() => list.current?.scrollToIndex({ index: active - start - 1 })}>
          <Text style={[styles.arrow, active <= start && styles.disabled]}>↑</Text>
        </Pressable>
        <Pressable accessibilityLabel="Next lesson" accessibilityRole="button" disabled={active >= end}
          onPress={() => list.current?.scrollToIndex({ index: active - start + 1 })}>
          {active >= end && !error ? <ActivityIndicator style={{ width: 44 }} /> : <Text style={styles.arrow}>↓</Text>}
        </Pressable>
      </View>
    </>
  );
}

function Story({ story, active, display }: { story: ReaderStory; active: boolean; display: Display }) {
  const { markRead, recordView, readStoryIds, isSignedIn } = useMobileApp();
  const [{ width, height }, setSize] = useState({ width: 0, height: 0 });
  const { fontScale } = useWindowDimensions();
  const [section, setSection] = useState(0);
  const done = readStoryIds.includes(story.id);

  useEffect(() => {
    if (!active) return;
    void AsyncStorage.setItem("hanzi-last-" + story.hskLevel, story.id).catch(() => {});
    void recordView(story.id);
    return () => { void Speech.stop(); };
  }, [active, recordView, story.id]);

  return (
    <>
      <Pressable style={styles.title} accessibilityRole="link"
        onPress={() => router.push({ pathname: "/stories/[slug]", params: { slug: story.slug } })}>
        <Text numberOfLines={1} style={styles.hanzi}>{story.title} ↗</Text>
        <Text numberOfLines={1} style={styles.muted}>{story.titleTranslation}{story.authorName && " · " + story.authorName}</Text>
      </Pressable>
      <View style={styles.flex} onLayout={({ nativeEvent: { layout } }) => setSize(layout)}>
        {width > 0 && height > 0 && (
          <StoryPages key={[width, height, fontScale, display.pinyin, display.english].join("-")}
            story={story} active={active} display={display} width={width} height={height}
            initialSection={section} onSection={setSection}
            finish={isSignedIn ? (
              <Pressable disabled={done} accessibilityRole="button" onPress={() => markRead({ storyId: story.id, completed: true })}>
                <Text style={styles.action}>{done ? "Completed" : "Finish"}</Text>
              </Pressable>
            ) : null} />
        )}
      </View>
    </>
  );
}

function StoryPages({ story, active, display, width, height, initialSection, onSection, finish }: {
  story: ReaderStory; active: boolean; display: Display; width: number; height: number;
  initialSection: number; onSection: (index: number) => void;
  finish: React.ReactNode;
}) {
  const { markRead } = useMobileApp();
  const pages = useRef<ScrollView>(null);
  const [parts, setParts] = useState(() => story.sections.map((section, index) => ({
    key: index + ":0", index, offset: 0, section: { ...section,
      pinyin: display.pinyin ? section.pinyin : "", english: display.english ? section.english : "" },
  })));
  const [current, setCurrent] = useState(initialSection + ":0");
  const page = parts.findIndex(part => part.key === current);
  const { index } = parts[page];
  const last = page === parts.length - 1;
  const endOfSection = parts[page + 1]?.index !== index;
  const available = Math.max(1, height - 54);

  // An earlier paragraph can split after this one has mounted. Follow the
  // selected fragment by key so that late measurements never skip text.
  useLayoutEffect(() => {
    pages.current?.scrollTo({ x: page * width, animated: false });
  }, [page, parts, width]);

  useEffect(() => {
    if (!active || !endOfSection) return;
    const timer = setTimeout(() => markRead({ storyId: story.id, sectionIndex: index }), 1200);
    return () => clearTimeout(timer);
  }, [active, index, endOfSection, markRead, story.id]);

  function fit(key: string, measured: number) {
    if (measured <= available || available <= 0) return;
    setParts(previous => {
      const i = previous.findIndex(part => part.key === key);
      if (i < 0) return previous;
      const item = previous[i];
      const halves = splitSection(item.section);
      if (!halves) return previous;
      const [left, right] = halves;
      const offset = item.offset + left.hanzi.length + left.pinyin.length + left.english.length;
      return [...previous.slice(0, i), { ...item, section: left },
        { ...item, key: item.index + ":" + offset, offset, section: right },
        ...previous.slice(i + 1)];
    });
  }

  return (
    <>
      <ScrollView ref={pages} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
        style={{ height: available, flexGrow: 0 }} scrollEventThrottle={32}
        onMomentumScrollEnd={({ nativeEvent }) => {
          const next = parts[Math.round(nativeEvent.contentOffset.x / width)];
          if (!next || next.key === current) return;
          setCurrent(next.key);
          onSection(next.index);
          void Speech.stop();
        }}>
        {parts.map(part => (
          <View key={part.key} style={{ width, height: available, justifyContent: "center", overflow: "hidden" }}>
            <View key={part.section.hanzi.length + part.section.pinyin.length + part.section.english.length} style={{ paddingHorizontal: 20, flexShrink: 0 }} onLayout={({ nativeEvent }) => fit(part.key, nativeEvent.layout.height)}>
              <ReaderSectionCard inline section={part.section} audioText={story.sections[part.index].hanzi}
                showCharacters={!!part.section.hanzi} showPinyin={!!part.section.pinyin} showEnglish={!!part.section.english} />
            </View>
          </View>
        ))}
      </ScrollView>
      <View style={[styles.row, { justifyContent: "center" }]}>
        {parts.length > 1 && (
          <>
            <Pressable disabled={!page} accessibilityLabel="Previous page" accessibilityRole="button"
              onPress={() => pages.current?.scrollTo({ x: (page - 1) * width })}>
              <Text style={[styles.arrow, !page && styles.disabled]}>‹</Text>
            </Pressable>
            <Text style={styles.muted}>{page + 1} / {parts.length}</Text>
            <Pressable disabled={last} accessibilityLabel="Next page" accessibilityRole="button"
              onPress={() => pages.current?.scrollTo({ x: (page + 1) * width })}>
              <Text style={[styles.arrow, last && styles.disabled]}>›</Text>
            </Pressable>
          </>
        )}
        {last && finish}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 5 },
  title: { paddingHorizontal: 20, paddingVertical: 10, gap: 4 },
  hanzi: { fontSize: 22, lineHeight: 31, color: colors.text, fontWeight: "600" },
  muted: { fontSize: 15, lineHeight: 21, color: colors.textMuted },
  action: { padding: 12, color: colors.text, fontSize: 15, fontWeight: "500" },
  arrow: { width: 44, textAlign: "center", lineHeight: 44, fontSize: 24, color: colors.text },
  disabled: { opacity: 0.25 },
  selected: { backgroundColor: colors.accentSoft, color: "#923d30", borderRadius: 24 },
});
