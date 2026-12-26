import { memo, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import * as Speech from "expo-speech";

import { colors, radius } from "@/lib/theme";
import type { ReaderToken, StorySection } from "@/types/content";

export const ReaderSectionCard = memo(function ReaderSectionCard({
  section,
  inline,
  audioText = section.hanzi,
  showCharacters,
  showPinyin,
  showEnglish,
}: {
  section: StorySection;
  inline?: boolean;
  audioText?: string;
  showCharacters: boolean;
  showPinyin: boolean;
  showEnglish: boolean;
}) {
  const [selected, setSelected] = useState<ReaderToken | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState(false);

  async function play(rate: number) {
    setSpeechError(false);
    try {
      await Speech.stop();
      Speech.speak(audioText, {
        language: "zh-CN",
        rate,
        onStart: () => setSpeaking(true),
        onStopped: () => setSpeaking(false),
        onDone: () => setSpeaking(false),
        onError: () => {
          setSpeaking(false);
          setSpeechError(true);
        },
      });
    } catch {
      setSpeechError(true);
    }
  }

  return (
    <View style={inline ? { gap: 12 } : styles.card}>
      {showCharacters && section.tokens ? (
        <View style={styles.tokenWrap}>
          {section.tokens.map((token, index) =>
            token.interactive ? (
              <Pressable
                key={index}
                accessibilityRole="button"
                accessibilityHint="Show pronunciation and meaning"
                onPress={() => setSelected(token)}
                style={styles.token}
              >
                <Text style={styles.hanzi}>{token.text}</Text>
              </Pressable>
            ) : (
              <Text key={index} style={styles.hanzi}>
                {token.text}
              </Text>
            ),
          )}
        </View>
      ) : showCharacters ? (
        <Text style={styles.hanzi}>{section.hanzi}</Text>
      ) : null}
      {showPinyin ? <Text style={styles.pinyin}>{section.pinyin}</Text> : null}
      {showEnglish ? <Text style={styles.english}>{section.english}</Text> : null}
      <View style={styles.controls}>
        <Pressable accessibilityRole="button" onPress={() => void play(1)} hitSlop={6}>
          <Text style={styles.action}>Listen</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={() => void play(0.7)} hitSlop={6}>
          <Text style={styles.action}>Slow</Text>
        </Pressable>
        {speaking ? (
          <Pressable accessibilityRole="button" onPress={() => void Speech.stop()} hitSlop={6}>
            <Text style={styles.action}>Stop</Text>
          </Pressable>
        ) : null}
      </View>
      {speechError ? <Text style={styles.english}>Chinese speech is unavailable on this device.</Text> : null}
      {selected ? (
        <Modal transparent animationType="fade" onRequestClose={() => setSelected(null)}>
          <View style={styles.overlay}>
            <View style={styles.card}>
              <ScrollView style={{ maxHeight: 300 }}>
                <Text style={styles.hanzi}>{selected.text}</Text>
                <Text style={styles.pinyin}>{selected.pinyin}</Text>
                <Text style={styles.english}>{selected.definition ?? "No definition available."}</Text>
              </ScrollView>
              <Pressable accessibilityRole="button" onPress={() => setSelected(null)} hitSlop={6}>
                <Text style={styles.action}>Close</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    padding: 16,
    gap: 10,
  },
  tokenWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
  },
  token: {
    borderRadius: 10,
    paddingHorizontal: 2,
    paddingVertical: 1,
  },
  controls: {
    flexDirection: "row",
    gap: 22,
    paddingVertical: 6,
  },
  action: {
    color: "#923d30",
    fontWeight: "700",
  },
  overlay: {
    flex: 1,
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.35)",
    padding: 24,
  },
  hanzi: {
    color: colors.text,
    fontSize: 24,
    lineHeight: 34,
    fontWeight: "600",
  },
  pinyin: {
    color: "#a45e4d",
    fontSize: 15,
    lineHeight: 22,
  },
  english: {
    color: colors.textMuted,
    fontSize: 15,
    lineHeight: 22,
  },
});
