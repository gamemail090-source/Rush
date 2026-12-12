// The Forger's story: a calling card each time he's caught (five in all),
// then The Forger's Last Job, a fixed showdown shift.
export const FORGER_CARDS: string[] = [
  "Good eye, Inspector. Most of your colleagues only check the dates on Tuesdays. — F.",
  "You again. Three weeks on that passport, and you took it in three seconds. — F.",
  "The Ministry pays you in stamps. I pay in better paper. Think about it. — F.",
  "I have one job left in me. The big one. I'll be in your queue. — F.",
  "All right, Inspector. The Last Job. Your booth, your rules. Bring your best. — F.",
];

export const LAST_JOB_AFTER = FORGER_CARDS.length;

/** Calling cards found so far. */
export function cardsFound(forgersCaught: number): number {
  return Math.max(0, Math.min(FORGER_CARDS.length, Math.floor(forgersCaught)));
}

export function lastJobOpen(forgersCaught: number): boolean {
  return forgersCaught >= LAST_JOB_AFTER;
}

/** The cards this run found (1-based numbers), given the totals before and after. */
export function newCards(before: number, after: number): number[] {
  const out: number[] = [];
  for (let n = cardsFound(before) + 1; n <= cardsFound(after); n++) out.push(n);
  return out;
}
