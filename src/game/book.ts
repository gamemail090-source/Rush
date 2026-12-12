// The nation book: a page per nation, stamped as you process its papers.
export interface BookStamp {
  label: string;
  at: number; // correct calls on that nation's papers
  color: string;
}

export const BOOK_STAMPS: BookStamp[] = [
  { label: "VISITOR", at: 10, color: "#A0522D" },
  { label: "RESIDENT", at: 50, color: "#6E7C8A" },
  { label: "CITIZEN", at: 150, color: "#B8860B" },
];

export function stampFor(count: number): BookStamp | null {
  let s: BookStamp | null = null;
  for (const b of BOOK_STAMPS) if (count >= b.at) s = b;
  return s;
}

export function nextStamp(count: number): BookStamp | null {
  return BOOK_STAMPS.find((b) => count < b.at) ?? null;
}

/** Pages with at least the given stamp. */
export function pagesAt(nations: Record<string, number>, all: string[], stampIndex: number): number {
  const need = BOOK_STAMPS[stampIndex].at;
  return all.filter((n) => (nations[n] ?? 0) >= need).length;
}
