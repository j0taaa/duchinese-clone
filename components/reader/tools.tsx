"use client";

import { Download, Settings2, Volume2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { saveReaderPreference, useReaderPreferences } from "@/components/reader/preferences";
import { Button } from "@/components/ui/button";
import type { ReaderStory } from "@/lib/dictionary";
import { offlineLesson } from "@/lib/offline-lesson";

function download(story: ReaderStory) {
  const file = new Blob([offlineLesson(story)], { type: "text/html;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = `HanziLane-${story.slug}.html`;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
}

export function ReaderTools({ story }: { story: ReaderStory }) {
  const preferences = useReaderPreferences();
  const [listen, setListen] = useState(false);
  const [settings, setSettings] = useState(false);
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-1.5 max-[410px]:[&_button]:gap-1 max-[410px]:[&_button]:px-2 max-[410px]:[&_button]:text-xs max-[350px]:[&_svg]:hidden">
        <Button variant="outline" onClick={() => setListen(!listen)} aria-expanded={listen}><Volume2 /> Listen</Button>
        <Button variant="outline" onClick={() => setSettings(!settings)} aria-expanded={settings}><Settings2 /> Display</Button>
        {story.visibility !== "private_user" ? (
          <Button variant="outline" title="Save a standalone HTML lesson with definitions" onClick={() => download(story)}>
            <Download /> Save offline
          </Button>
        ) : null}
      </div>
      {settings ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Reading display">
          {([["largeText", "Larger type"], ["extraSpacing", "Wide spacing"], ["plainText", "Text only"]] as const)
            .map(([key, label]) => (
              <Button key={key} variant={preferences[key] ? "secondary" : "outline"}
                aria-pressed={preferences[key]} onClick={() => saveReaderPreference(key, !preferences[key])}>
                {label}
              </Button>
            ))}
        </div>
      ) : null}
      {listen ? <ListeningPractice story={story} /> : null}
    </div>
  );
}

function ListeningPractice({ story }: { story: ReaderStory }) {
  const sentences = story.sections.flatMap((section) =>
    section.hanzi.match(/[^。！？!?]+[。！？!?]*[”」』]?/gu)?.map((part) => part.trim()).filter(Boolean) ?? []);
  const [index, setIndex] = useState(0);
  const [speed, setSpeed] = useState(0.85);
  const [repeat, setRepeat] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const current = useRef<SpeechSynthesisUtterance | null>(null);

  function cancel() {
    if (!current.current) return;
    current.current = null;
    window.speechSynthesis.cancel();
  }
  useEffect(() => cancel, []);

  function stop() {
    cancel();
    setPlaying(false);
  }

  function play() {
    stop();
    setError(null);
    if (!("speechSynthesis" in window) || !("SpeechSynthesisUtterance" in window)) {
      setError("Speech playback is unavailable in this browser.");
      return;
    }
    const voices = window.speechSynthesis.getVoices().filter((v) =>
      /^(zh[-_](CN|Hans)|cmn)/i.test(v.lang) && (v.localService || story.visibility !== "private_user"));
    const voice = voices.find((v) => v.localService) ?? voices[0];
    if (!voice) {
      setError("Install a Mandarin voice on this device and try again.");
      return;
    }
    const utterance = new SpeechSynthesisUtterance(sentences[index]);
    utterance.lang = voice.lang;
    utterance.voice = voice;
    utterance.rate = speed;
    current.current = utterance;
    utterance.onend = () => {
      if (current.current !== utterance) return;
      if (repeat) play();
      else stop();
    };
    utterance.onerror = () => {
      if (current.current !== utterance) return;
      stop();
      setError("Playback failed. Check your Mandarin voice settings.");
    };
    setPlaying(true);
    window.speechSynthesis.speak(utterance);
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-surface p-4">
      <p className="text-sm text-muted-foreground">Sentence {index + 1} of {sentences.length} · Device speech</p>
      <p lang="zh-Hans" className="wrap-anywhere font-reading text-xl">{sentences[index]}</p>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Button variant="outline" disabled={!index} onClick={() => { stop(); setIndex(index - 1); }}>Previous</Button>
        <Button disabled={!sentences.length} onClick={playing ? stop : play}>{playing ? "Stop" : "Play"}</Button>
        <Button variant="outline" disabled={index + 1 >= sentences.length} onClick={() => { stop(); setIndex(index + 1); }}>Next</Button>
        <select aria-label="Playback speed" value={speed} onChange={(event) => { stop(); setSpeed(Number(event.target.value)); }}
          className="min-h-9 rounded-full border border-border bg-surface px-3">
          {[0.6, 0.85, 1, 1.25].map((v) => <option key={v} value={v}>{v}×</option>)}
        </select>
        <label className="inline-flex min-h-9 items-center gap-2 px-1">
          <input type="checkbox" checked={repeat} onChange={() => { stop(); setRepeat(!repeat); }} /> Repeat
        </label>
      </div>
      {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
    </div>
  );
}
