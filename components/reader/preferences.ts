"use client";

import { useSyncExternalStore } from "react";

export const READER_PREFERENCES_KEY = "hanzilane-reader-preferences";
const preferencesChange = "hanzilane-reader-preferences-change";
let memorySnapshot: string | null = null;

const defaults = {
  showPinyin: true,
  showEnglish: true,
  showCharacters: true,
  largeText: false,
  extraSpacing: false,
  plainText: false,
};

type Preference = keyof typeof defaults;

function readPreferencesSnapshot() {
  try {
    return memorySnapshot ?? window.localStorage.getItem(READER_PREFERENCES_KEY);
  } catch {
    return memorySnapshot;
  }
}

function parsePreferences(raw: string | null) {
  try {
    const value = raw ? JSON.parse(raw) : null;
    if (!value) return null;

    return {
      largeText: value.largeText === true,
      extraSpacing: value.extraSpacing === true,
      plainText: value.plainText === true,
      showPinyin: typeof value.showPinyin === "boolean" ? value.showPinyin : defaults.showPinyin,
      showEnglish: typeof value.showEnglish === "boolean" ? value.showEnglish : defaults.showEnglish,
      showCharacters: typeof value.showCharacters === "boolean" ? value.showCharacters : defaults.showCharacters,
    };
  } catch {
    return null;
  }
}

function subscribeToPreferences(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(preferencesChange, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(preferencesChange, onChange);
  };
}

export function readStoredReaderPreferences() {
  return parsePreferences(readPreferencesSnapshot());
}

const feedDefaults = { ...defaults, showEnglish: false };

export function useReaderPreferences(feed = false) {
  const snapshot = useSyncExternalStore(subscribeToPreferences, readPreferencesSnapshot, () => null);
  const settings = parsePreferences(snapshot) ?? (feed ? feedDefaults : defaults);
  return feed ? { ...settings, showCharacters: true } : settings;
}

export function saveReaderPreference(preference: Preference, enabled: boolean, feed = false) {
  const current = readStoredReaderPreferences() ?? (feed ? feedDefaults : defaults);
  const snapshot = JSON.stringify({ ...current, [preference]: enabled });
  try {
    window.localStorage.setItem(READER_PREFERENCES_KEY, snapshot);
    memorySnapshot = null;
  } catch {
    memorySnapshot = snapshot;
  }
  window.dispatchEvent(new Event(preferencesChange));
}
