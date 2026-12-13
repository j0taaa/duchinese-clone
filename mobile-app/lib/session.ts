import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

import { mobileApi } from "./api";

// Keep test and production credentials separate. Web sessions are memory-only.
const storageKey = "hanzilane.session." + mobileApi.baseURL.replace(/[^A-Za-z0-9_.-]/g, "_");

export async function recoverSession() {
  return Platform.OS === "web" ? null : SecureStore.getItemAsync(storageKey);
}

let saving = Promise.resolve();

export function saveSession(token: string | null) {
  if (Platform.OS === "web") return Promise.resolve();
  saving = saving
    .catch(() => {})
    .then(() =>
      token
        ? SecureStore.setItemAsync(storageKey, token, {
            keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
          })
        : SecureStore.deleteItemAsync(storageKey),
    );
  return saving;
}
