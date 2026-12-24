import { useEffect, useRef, useState, type ReactNode } from "react";
import { ActivityIndicator, AppState, FlatList, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useIsFocused } from "@react-navigation/native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import * as Speech from "expo-speech";

import { ReaderSectionCard } from "@/components/ReaderSectionCard";
import { mobileApi } from "@/lib/api";
import { feedLevelKey, useMobileApp } from "@/lib/mobile-app-context";
import { colors } from "@/lib/theme";
import { hskLevels, type HskLevel, type ReaderStory } from "@/types/content";
import { conversations, type Conversation, type Line } from "../../../shared/conversations";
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
    <SafeAreaView edges={["top", "left", "right"]} style={styles.screen}>
      <View style={styles.row}>
        <Text style={styles.heading}>HanziLane</Text>
        <Pressable accessibilityRole="button" disabled={!level} accessibilityState={{ expanded: picker }} onPress={() => setPicker(!picker)}>
          <Text style={styles.action}>HSK {level} ⌄</Text>
        </Pressable>
      </View>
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
                {"story" in item ? (
                  <Story story={item.story} active={focused && foreground && active === item.key} display={display} />
                ) : (
                  <ConversationSlide chat={conversations[level][item.chat]} display={display} />
                )}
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
  const [section, setSection] = useState(0);
  const [width, setWidth] = useState(0);
  const pages = useRef<ScrollView>(null);
  const last = section === story.sections.length - 1;
  const done = readStoryIds.includes(story.id);

  useEffect(() => {
    if (!active) return;
    void AsyncStorage.setItem("hanzi-last-" + story.hskLevel, story.id).catch(() => {});
    void recordView(story.id);
    return () => { void Speech.stop(); };
  }, [active, recordView, story.id]);

  useEffect(() => {
    if (!active) return;
    const timer = setTimeout(() => markRead({ storyId: story.id, sectionIndex: section }), 1200);
    return () => clearTimeout(timer);
  }, [active, markRead, story.id, section]);

  return (
    <>
      <Pressable style={styles.title} accessibilityRole="link"
        onPress={() => router.push({ pathname: "/stories/[slug]", params: { slug: story.slug } })}>
        <Text numberOfLines={1} style={styles.hanzi}>{story.title} ↗</Text>
        <Text numberOfLines={1} style={styles.muted}>{story.titleTranslation}{story.authorName && " · " + story.authorName}</Text>
      </Pressable>
      <View style={styles.flex} onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}>
        {width > 0 && (
          <ScrollView ref={pages} horizontal pagingEnabled showsHorizontalScrollIndicator={false}
            scrollEventThrottle={32}
            onScroll={({ nativeEvent }) => {
              const index = Math.round(nativeEvent.contentOffset.x / width);
              if (index !== section && index >= 0 && index < story.sections.length) {
                setSection(index);
                void Speech.stop();
              }
            }}>
            {story.sections.map((part, index) => (
              <Overflow key={index} width={width}>
                <ReaderSectionCard inline section={part} showCharacters showPinyin={display.pinyin} showEnglish={display.english} />
              </Overflow>
            ))}
          </ScrollView>
        )}
      </View>
      <View style={[styles.row, { justifyContent: "center" }]}>
        {story.sections.length > 1 && (
          <>
            <Pressable disabled={!section} accessibilityLabel="Previous page" accessibilityRole="button"
              onPress={() => pages.current?.scrollTo({ x: (section - 1) * width })}>
              <Text style={[styles.arrow, !section && styles.disabled]}>‹</Text>
            </Pressable>
            <Text style={styles.muted}>{section + 1} / {story.sections.length}</Text>
            <Pressable disabled={last} accessibilityLabel="Next page" accessibilityRole="button"
              onPress={() => pages.current?.scrollTo({ x: (section + 1) * width })}>
              <Text style={[styles.arrow, last && styles.disabled]}>›</Text>
            </Pressable>
          </>
        )}
        {last && isSignedIn && (
          <Pressable disabled={done} accessibilityRole="button" onPress={() => markRead({ storyId: story.id, completed: true })}>
            <Text style={styles.action}>{done ? "Completed" : "Finish"}</Text>
          </Pressable>
        )}
      </View>
    </>
  );
}

// Let a vertical swipe reach the outer pager whenever the text fits.
function Overflow({ children, width }: { children: ReactNode; width?: number }) {
  const [height, setHeight] = useState(0);
  const [content, setContent] = useState(0);
  return (
    <ScrollView style={{ width }} nestedScrollEnabled bounces={false} contentContainerStyle={styles.center}
      onLayout={({ nativeEvent }) => setHeight(nativeEvent.layout.height)}
      onContentSizeChange={(_, size) => setContent(size)} scrollEnabled={content > height + 1}>
      {children}
    </ScrollView>
  );
}

function ChatLine({ line, display }: { line: Line; display: Display }) {
  return (
    <>
      <Text style={styles.hanzi}>{line[0]}</Text>
      {display.pinyin && <Text style={styles.muted}>{line[1]}</Text>}
      {display.english && <Text style={styles.muted}>{line[2]}</Text>}
    </>
  );
}

function ConversationSlide({ chat, display }: { chat: Conversation; display: Display }) {
  const [choice, setChoice] = useState<number>();
  return (
    <Overflow>
      <Text style={styles.action}>{chat.scene}</Text>
      <View style={styles.message}><ChatLine line={chat.prompt} display={display} /></View>
      {choice === undefined ? (
        <>
          <Text style={[styles.muted, { textAlign: "right" }]}>Your reply</Text>
          {chat.options.map(([reply], index) => (
            <Pressable key={index} accessibilityRole="button" style={[styles.message, styles.reply]} onPress={() => setChoice(index)}>
              <ChatLine line={reply} display={display} />
            </Pressable>
          ))}
        </>
      ) : (
        <>
          <View style={[styles.message, styles.reply]}><ChatLine line={chat.options[choice][0]} display={display} /></View>
          <View style={styles.message} accessibilityLiveRegion="polite"><ChatLine line={chat.options[choice][1]} display={display} /></View>
          <Pressable accessibilityRole="button" onPress={() => setChoice(undefined)}>
            <Text style={styles.action}>Try another reply</Text>
          </Pressable>
        </>
      )}
    </Overflow>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.backgroundMuted },
  flex: { flex: 1 },
  center: { flexGrow: 1, justifyContent: "center", padding: 20, gap: 14 },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 12, paddingVertical: 5 },
  heading: { fontSize: 19, fontWeight: "700", color: colors.text, paddingLeft: 8 },
  title: { paddingHorizontal: 20, paddingVertical: 10, gap: 4 },
  hanzi: { fontSize: 22, lineHeight: 31, color: colors.text, fontWeight: "600" },
  muted: { fontSize: 15, lineHeight: 21, color: colors.textMuted },
  action: { padding: 12, color: colors.text, fontSize: 15, fontWeight: "500" },
  arrow: { width: 44, textAlign: "center", lineHeight: 44, fontSize: 24, color: colors.text },
  disabled: { opacity: 0.25 },
  selected: { backgroundColor: colors.accentSoft, color: "#923d30", borderRadius: 24 },
  message: { alignSelf: "flex-start", maxWidth: "94%", backgroundColor: colors.background, padding: 14, gap: 4, borderRadius: 18 },
  reply: { alignSelf: "flex-end", backgroundColor: colors.accentSoft },
});
