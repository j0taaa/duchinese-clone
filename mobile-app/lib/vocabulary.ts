import AsyncStorage from "@react-native-async-storage/async-storage";
import { mobileApi } from "@/lib/api";
import type { VocabularyLevelGroup } from "@/types/content";

type Catalog = { etag: string | null; data: VocabularyLevelGroup[] };
const key = `hanzilane.vocabulary.v1.${mobileApi.baseURL}`;

// Only public dictionary entries are persisted. Reading history stays in the active session.
export async function loadVocabulary(signal: AbortSignal, display: (levels: VocabularyLevelGroup[]) => void) {
  let cached: Catalog | undefined;
  try {
    const stored = await AsyncStorage.getItem(key);
    const value = stored ? JSON.parse(stored) : null;
    if (Array.isArray(value?.data) && typeof value.etag === "string") cached = value;
  } catch {
    // A damaged or unavailable cache can be rebuilt from the public endpoint.
  }
  if (signal.aborted) return;
  if (cached) display(cached.data);

  const result = await mobileApi.fetchVocabulary(signal, cached?.etag ?? undefined);
  if (signal.aborted || !result) return;
  display(result.data);
  await AsyncStorage.setItem(key, JSON.stringify(result)).catch(() => {});
}
