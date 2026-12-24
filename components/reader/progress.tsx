"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

async function report(storyId: string, progress: { sectionIndex: number; completed?: boolean } | { completed: true }) {
  const response = await fetch("/api/stories/read", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ storyId, ...progress }),
    keepalive: true,
  });
  if (!response.ok || (await response.json()).skipped) throw new Error("Progress update failed");
}

/** Register only displayed sections, including the last chunk of each split Infinite section. */
export function useReadingProgress(storyId: string, enabled: boolean) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!enabled || !root || !("IntersectionObserver" in window)) return;
    const reported = new Set<number>();
    const timers = new Map<Element, number>();

    function cancel(element: Element) {
      clearTimeout(timers.get(element));
      timers.delete(element);
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const element = entry.target;
        const sectionIndex = Number(element.getAttribute("data-reader-section"));
        cancel(element);
        if (!entry.isIntersecting || entry.intersectionRatio < 0.35 || reported.has(sectionIndex)) continue;
        timers.set(element, window.setTimeout(() => {
          if (!element.isConnected || document.hidden || reported.has(sectionIndex)) return;
          reported.add(sectionIndex);
          void report(storyId, { sectionIndex, completed: element.hasAttribute("data-feed-end") || undefined }).catch(() => reported.delete(sectionIndex));
        }, 1200));
      }
    }, { threshold: 0.35 });

    function refresh() {
      observer.disconnect();
      timers.forEach((_, element) => cancel(element));
      if (!document.hidden) root?.querySelectorAll("[data-reader-section]").forEach((node) => observer.observe(node));
    }

    const mutations = new MutationObserver((records) => {
      if (records.some((record) => record.type === "attributes" ||
          [...record.addedNodes, ...record.removedNodes].some((node) =>
            node instanceof Element && (node.matches("[data-reader-section]") || node.querySelector("[data-reader-section]"))))) {
        refresh();
      }
    });
    refresh();
    mutations.observe(root, { subtree: true, childList: true, attributeFilter: ["data-reader-section"] });
    document.addEventListener("visibilitychange", refresh);
    return () => {
      observer.disconnect();
      timers.forEach((_, element) => cancel(element));
      mutations.disconnect();
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [storyId, enabled]);

  return ref;
}

export function FinishLesson({ storyId, completed, onFinished }: {
  storyId: string; completed?: boolean; onFinished?: (id: string) => void;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const router = useRouter();
  async function finish() {
    setState("saving");
    try {
      await report(storyId, { completed: true });
      setState("saved");
      if (onFinished) onFinished(storyId);
      else router.refresh();
    } catch {
      setState("error");
    }
  }

  return (
    <div className="shrink-0 py-1 text-center" id={`finish-${storyId}`} tabIndex={-1}>
      {completed || state === "saved" ? (
        <p role="status" className="py-2 text-sm font-medium text-success">Lesson completed</p>
      ) : (
        <Button disabled={state === "saving"} variant="outline" onClick={() => void finish()}>
          {state === "saving" ? "Saving…" : state === "error" ? "Couldn't save · Retry" : "Mark as finished"}
        </Button>
      )}
    </div>
  );
}
