"use client";

import { useCallback, useRef } from "react";

/** Keep the same action ID if a response is lost. Only a digest is stored, never a private topic. */
export function useGenerationRequest() {
  const pending = useRef(new Map<string, string>());
  return useCallback(async (url: string, body: object, signal?: AbortSignal) => {
    const payload = JSON.stringify(body);
    const signature = JSON.stringify([url, payload]);
    const digest = globalThis.crypto.subtle
      ? await crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature))
      : null;
    const storageKey = digest ? "hanzilane:pending:" + Array.from(new Uint8Array(digest)).join(".") : null;

    let key = pending.current.get(signature);
    try {
      if (storageKey) key ??= sessionStorage.getItem(storageKey) ?? undefined;
    } catch { /* Storage can be disabled. */ }
    key ??= Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
    pending.current.set(signature, key);
    try {
      if (storageKey) sessionStorage.setItem(storageKey, key);
    } catch { /* In-memory retry protection still works. */ }

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
      body: payload,
      signal,
    });
    const parsed = await response.clone().json().catch(() => null);
    if (parsed && (parsed.ok || response.headers.get("X-Generation-Status") === "failed" ||
        (response.status >= 400 && response.status < 500 && response.status !== 429))) {
      if (pending.current.get(signature) === key) pending.current.delete(signature);
      try {
        if (storageKey && sessionStorage.getItem(storageKey) === key) sessionStorage.removeItem(storageKey);
      } catch { /* No storage access. */ }
    }
    return response;
  }, []);
}
