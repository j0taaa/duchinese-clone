import { useEffect, useRef, useState, type ReactElement } from "react";
import { AppState, FlatList, View, type ViewToken } from "react-native";
import { useIsFocused } from "@react-navigation/native";
import * as Speech from "expo-speech";

import { ReaderSectionCard } from "@/components/ReaderSectionCard";
import { useMobileApp } from "@/lib/mobile-app-context";
import { colors } from "@/lib/theme";
import type { StorySection } from "@/types/content";

const viewability = { minimumViewTime: 500, viewAreaCoveragePercentThreshold: 35 };

export function ReadingList({
  header,
  footer,
  storyId,
  sections,
  showCharacters = true,
  showPinyin = true,
  showEnglish = true,
}: {
  header: ReactElement;
  footer?: ReactElement;
  storyId?: string;
  sections: StorySection[];
  showCharacters?: boolean;
  showPinyin?: boolean;
  showEnglish?: boolean;
}) {
  const { markRead, recordView } = useMobileApp();
  const focused = useIsFocused();
  const [foreground, setForeground] = useState(AppState.currentState === "active");
  const visible = useRef<number[]>([]);
  const tracking = useRef<(indices: number[]) => void>(() => {});
  const onViewableItemsChanged = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    visible.current = viewableItems.flatMap(({ index }) => index ?? []);
    tracking.current(visible.current);
  }).current;

  useEffect(() => {
    const subscription = AppState.addEventListener("change", (state) => setForeground(state === "active"));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (!focused || !foreground || !storyId) return;
    void recordView(storyId);
    markRead({ storyId });
    tracking.current = (indices) => {
      if (showCharacters || showPinyin) {
        for (const sectionIndex of indices) markRead({ storyId, sectionIndex });
      }
    };
    tracking.current(visible.current);
    return () => {
      tracking.current = () => {};
      void Speech.stop();
    };
  }, [focused, foreground, storyId, showCharacters, showPinyin, markRead, recordView]);

  return (
    <FlatList
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: 16, gap: 14 }}
      data={sections}
      keyExtractor={(_, index) => `${storyId}-${index}`}
      ListHeaderComponent={<View style={{ gap: 16 }}>{header}</View>}
      ListFooterComponent={footer ? <View style={{ gap: 16 }}>{footer}</View> : null}
      viewabilityConfig={viewability}
      onViewableItemsChanged={onViewableItemsChanged}
      renderItem={({ item }) => (
        <ReaderSectionCard
          section={item}
          showCharacters={showCharacters}
          showPinyin={showPinyin}
          showEnglish={showEnglish}
        />
      )}
    />
  );
}
