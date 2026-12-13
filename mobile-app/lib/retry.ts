// Keep an ambiguous attempt until the server confirms a terminal outcome.
// The map belongs to one session and never stores a token.
export class GenerationAttempts {
  private readonly pending = new Map<string, string>();

  begin(path: string, body: string | undefined, createKey: () => string) {
    const signature = JSON.stringify([path, body]);
    const key = this.pending.get(signature) ?? createKey();
    this.pending.set(signature, key);
    return {
      key,
      resolve: (status: number, terminalFailure: boolean) => {
        if (!terminalFailure && (status === 429 || status >= 500)) return;
        if (this.pending.get(signature) === key) this.pending.delete(signature);
      },
    };
  }

  clear() {
    this.pending.clear();
  }
}

export type ReadingEvent = { storyId: string; sectionIndex?: number; completed?: boolean };

const RECENT_WINDOW_MS = 5 * 60_000;

/** Serialize writes so a slow request cannot move the resume position backwards. */
export class ReadingQueue {
  private pending = new Map<string, ReadingEvent>();
  private recent = new Map<string, number>();
  private sending = false;

  add(event: ReadingEvent) {
    const key = JSON.stringify([event.storyId, event.sectionIndex, event.completed]);
    const now = Date.now();
    for (const [id, timestamp] of this.recent) {
      if (timestamp > now - RECENT_WINDOW_MS) break;
      this.recent.delete(id);
    }
    if (!this.recent.has(key)) this.pending.set(key, event);
  }

  async flush(write: (event: ReadingEvent) => Promise<void>) {
    if (this.sending) return;
    this.sending = true;
    try {
      for (const [key, event] of this.pending) {
        await write(event);
        this.recent.set(key, Date.now());
        this.pending.delete(key);
      }
    } finally {
      this.sending = false;
    }
  }
}
