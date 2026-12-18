// The guided first shift: the coach cards, in order. The game moves on from
// step 2 when a field is flagged, from step 3 when the papers are stamped, and
// from step 4 when the report is closed (app/game.tsx).
export interface CoachStep {
  title: string;
  body: string;
  icon: string; // MDI icon name
  at: "top" | "middle" | "bottom";
  phase: "inspect" | "feedback";
  waitFor?: "flag" | "stamp"; // moves on when the player does it (no NEXT button)
  button?: string;
}

// Steps for the guided shift (career day 1: six passports, no clock).
export const COACH_STEPS: CoachStep[] = [
  { title: "WELCOME TO BOOTH 7", body: "Crossers step up to the window: watch them. Nervous ones glance about and sweat, and their face should match their passport photo. Their papers land on your desk. Your job: let the right people through.", icon: "hand-wave", at: "top", phase: "inspect", button: "NEXT" },
  { title: "TODAY'S RULES", body: "The date and today's rules are in the rule book (the book button). On day one there's just one rule: a passport must not be expired.", icon: "book-open-variant", at: "bottom", phase: "inspect", button: "NEXT" },
  { title: "CHECK THE PAPERS", body: "Compare EXPIRES with today's date. If a field breaks a rule, tap it to FLAG it. Try tapping a field now.", icon: "gesture-tap", at: "top", phase: "inspect", waitFor: "flag", button: "SKIP THIS STEP" },
  { title: "STAMP IT", body: "Swipe the papers RIGHT to CLEAR, LEFT to HOLD, FAR LEFT to DETAIN. The stamp buttons work too. Valid passport: CLEAR. Expired: HOLD.", icon: "gesture-swipe-horizontal", at: "top", phase: "inspect", waitFor: "stamp" },
  { title: "EVERY CALL IS CHECKED", body: "The report says if you were right, and why if you weren't. Flagging the right field earns a bonus. Tap NEXT on the report when you're ready.", icon: "clipboard-check-outline", at: "top", phase: "feedback", button: "GOT IT" },
  { title: "YOUR TOOLS", body: "SCAN weighs cargo or finds hidden faults (once per crosser), and UV shows the Ministry seal. The LENS and the INK PAD come with service. Right calls in under 2 seconds are SNAP CALLS.", icon: "toolbox-outline", at: "bottom", phase: "inspect", button: "NEXT" },
  { title: "YOU'RE READY", body: "Finish this shift for your first star. After that: Rush (90 seconds, as many as you can), Daily Rush (the same crossers for everyone) and Ranked.", icon: "star-circle-outline", at: "top", phase: "inspect", button: "LET'S GO" },
];

