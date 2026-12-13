// 0.7: the Second Month's villain. Each RIVER MARK manifest stopped gives up a
// page of the Ferryman's ledger; on the last day he crosses in person.
export const LEDGER_PAGES: string[] = [
  "Ledger, page 1. \"Twelve crates of tea for Lantern Quay. The tea is not tea.\"",
  "Ledger, page 2. \"Booth 7 has a new inspector. Mark the crates small.\"",
  "Ledger, page 3. \"Paid the lock-keeper. Paid the night guard. Booth 7 would not take it.\"",
  "Ledger, page 4. \"Salt Docks: forty crates out, thirty-one arrived. Someone at the gate reads stamps.\"",
  "Ledger, page 5. \"Switch to the lorries while the river is watched.\"",
  "Ledger, page 6. \"The Forger owes me papers. He says the inspector at Booth 7 owes him a cell.\"",
  "Ledger, page 7. \"If you want a thing done, carry it yourself. End of the month.\"",
  "Ledger, page 8. \"Last entry. Cap, coat, the good passport. Booth 7.\"",
];

export const FERRYMAN_CAUGHT_LINE = "The Ferryman, in your booth, in handcuffs. The river runs clean tonight. The Ministry promotes you to Senior Inspector.";

export function ledgerPagesFound(ringCaught: number): number {
  return Math.max(0, Math.min(LEDGER_PAGES.length, Math.floor(ringCaught)));
}

/** The ledger pages a run found, given the totals before and after. */
export function newLedgerPages(before: number, after: number): string[] {
  const out: string[] = [];
  for (let n = ledgerPagesFound(before) + 1; n <= ledgerPagesFound(after); n++) out.push(LEDGER_PAGES[n - 1]);
  return out;
}
