import assert from "node:assert/strict";
import { test } from "node:test";

import { GenerationAttempts, ReadingQueue } from "../lib/retry.ts";
import { buildCatalog } from "../lib/catalog.ts";

test("One public summary can also be a user's generation and a series episode", () => {
  const seed = { id: "1", isSeeded: true, isPublic: true, authorUserId: null };
  const shared = { id: "2", isPublic: true, authorUserId: "reader" };
  const hidden = { id: "3", isPublic: false, authorUserId: "reader" };
  const snapshot = {
    stories: [seed, shared, hidden],
    series: [
      { slug: "seed", storyIds: ["1"], isPublic: true },
      { slug: "own", storyIds: ["3", "2"], isPublic: false, ownerUserId: "reader" },
    ],
    session: { user: { id: "reader" } },
  };
  const catalog = buildCatalog(snapshot);
  assert.deepEqual(catalog.publicStories, [seed, shared]);
  assert.deepEqual(catalog.generatedStories, [shared, hidden]);
  assert.equal(catalog.publicSeries.length, 1);
  assert.deepEqual(catalog.generatedSeries[0].stories, [hidden, shared]);
  assert.equal(catalog.allStories.length, 3);
  assert.equal(catalog.generatedSeries[0].stories[1], catalog.publicStories[1]);
});

test("A dropped connection reuses an attempt until the server confirms a result", () => {
  const attempts = new GenerationAttempts();
  let count = 0;
  const next = (path = "generate", body = "a") => attempts.begin(path, body, () => String(++count));
  const attempt = next();
  assert.equal(next().key, attempt.key);
  assert.notEqual(next("append").key, attempt.key);
  assert.notEqual(next("generate", "new input").key, attempt.key);
  attempt.resolve(503, false);
  const retry = next();
  assert.equal(retry.key, attempt.key);
  retry.resolve(200, false);
  const another = next();
  assert.notEqual(another.key, attempt.key);
  another.resolve(500, true);
  assert.notEqual(next().key, another.key);
  const pending = next();
  attempts.clear();
  assert.notEqual(next().key, pending.key);
});

test("A failed section sync retries in order before marking a story finished", async () => {
  const queue = new ReadingQueue();
  const event = { storyId: "s", sectionIndex: 0 };
  queue.add(event);
  await assert.rejects(() =>
    queue.flush(async () => {
      throw new Error("offline");
    }),
  );
  queue.add(event);
  queue.add({ storyId: "s", completed: true });
  const writes = [];
  await queue.flush(async (value) => {
    writes.push(value);
  });
  assert.deepEqual(writes, [event, { storyId: "s", completed: true }]);
});

test("Rereading is permitted five minutes after a successful section sync", async (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1 });
  const queue = new ReadingQueue();
  const writes = [];
  const read = async () => {
    queue.add({ storyId: "s", sectionIndex: 0 });
    await queue.flush(async (value) => {
      writes.push(value);
    });
  };
  await read();
  t.mock.timers.tick(299999);
  await read();
  assert.equal(writes.length, 1);
  t.mock.timers.tick(1);
  await read();
  assert.equal(writes.length, 2);
});
