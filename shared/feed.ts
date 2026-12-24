import type { HskLevel } from "./content-types";
import { conversations } from "./conversations";

export type FeedItem<T> =
  | { key: number; story: T; completed: boolean }
  | { key: number; chat: number };

export type Feed<T> = {
  items: FeedItem<T>[];
  recent: string[];
  chats: number;
};

export function emptyFeed<T>(): Feed<T> {
  return { items: [], recent: [], chats: 0 };
}

// Keep the last 40 distinct public story IDs, independently of the shorter
// rendering window. A story can recur, so its id is not a slide key.
export function addStory<T extends { id: string; hskLevel: HskLevel }>(
  feed: Feed<T>, story: T, completed = false,
): Feed<T> {
  const items = [...feed.items];
  let key = (items.at(-1)?.key ?? -1) + 1;
  let chats = items.length ? feed.chats : story.id.charCodeAt(story.id.length - 1);
  const addChat = () => items.push({ key: key++, chat: chats++ % conversations[story.hskLevel].length });
  const previous = items.at(-1);
  if (previous && "story" in previous && previous.story.id === story.id) addChat();
  items.push({ key: key++, story, completed });
  // An immediate second slide, even while the next network request is pending.
  if (key % 3 === 1) addChat();
  const recent = [...feed.recent.filter((id) => id !== story.id), story.id].slice(-40);
  return { items: items.slice(-18), recent, chats };
}
