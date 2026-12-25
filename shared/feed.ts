export type FeedItem<T> = { key: number; story: T };

export type Feed<T> = {
  items: FeedItem<T>[];
  recent: string[];
};

export function emptyFeed<T>(): Feed<T> {
  return { items: [], recent: [] };
}

// A story can recur, so its id is not a slide key.
export function addStory<T extends { id: string }>(feed: Feed<T>, story: T): Feed<T> {
  const key = (feed.items.at(-1)?.key ?? -1) + 1;
  const recent = [...feed.recent.filter(id => id !== story.id), story.id].slice(-40);
  return { items: [...feed.items, { key, story }].slice(-18), recent };
}
