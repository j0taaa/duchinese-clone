export type Page = {
  part: number;
  offset: number;
  ends: number[];
};

// A paragraph can span multiple columns. Credit it only on its last page.
export function storyPages(ranges: { first: number; last: number }[]) {
  const pages: Page[] = [];
  ranges.forEach(({ first, last }, part) => {
    for (let i = first; i <= last; i++) {
      pages[i] ??= { part, offset: i - first, ends: [] };
    }
    pages[last].ends.push(part);
  });
  return pages;
}

export function pageFor(pages: Page[], part: number, offset = 0) {
  const last = pages.findIndex(page => page.ends.includes(part));
  if (last < 0) return 0;
  let first = last;
  while (first > 0 && pages[first].part === part && pages[first].offset > 0) first--;
  return Math.min(last, first + offset);
}
