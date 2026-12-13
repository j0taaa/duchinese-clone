import { randomUUID } from "node:crypto";

import { slugify } from "@/shared/content-utils";

export function newStorySlug(translation: string, title: string) {
  const prefix = slugify(translation) || slugify(title) || "story";
  return `${prefix.slice(0, 80)}-${randomUUID()}`;
}

/** Retry the database write only. The model has already returned a valid lesson. */
export async function saveWithUniqueSlug<T>(write: (newSlug: boolean) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await write(attempt > 0);
    } catch (error) {
      const failure = error as {
        code?: string;
        meta?: { target?: string[]; driverAdapterError?: { cause?: { constraint?: { fields?: string[] } } } };
      };
      const columns = failure?.meta?.target ?? failure?.meta?.driverAdapterError?.cause?.constraint?.fields;
      // A collision on the series/episode pair or another constraint is a different error.
      if (attempt >= 2 || failure?.code !== "P2002" || columns?.length !== 1 || columns[0] !== "slug") throw error;
    }
  }
}
