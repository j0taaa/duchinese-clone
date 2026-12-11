"use client";

import { useEffect } from "react";

import { STORY_ACTIVITY_WINDOW_MS } from "@/lib/story-activity";

export function ReaderActivity({ storyId, signedIn }: { storyId: string; signedIn: boolean }) {
  useEffect(() => {
    let recorded = false;
    const record = () => {
      if (recorded || document.visibilityState !== "visible") return;
      recorded = true;
      const options = {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId }),
      };

      if (signedIn) {
        void fetch("/api/stories/read", options).catch(() => {});
      } else {
        const key = `hanzi-view:${storyId}`;
        const now = Date.now();
        try {
          // Guests have no server-side user ID. Remember views across reloads in this tab.
          if (now - Number(sessionStorage.getItem(key)) < STORY_ACTIVITY_WINDOW_MS) return;
          sessionStorage.setItem(key, String(now));
        } catch {
          // A browser that blocks storage can still report the visible mount.
        }
      }

      void fetch("/api/views/story", options).catch(() => {});
    };

    record();
    document.addEventListener("visibilitychange", record);
    return () => document.removeEventListener("visibilitychange", record);
  }, [storyId, signedIn]);

  return null;
}
