// Balance simulator for Checkpoint: Rush (`npx tsx tools/balance.ts`).
// Simulated players at several skill levels play real generated runs (the same
// generator and scoring the game uses) and the table shows where they land:
// Rush and Daily scores and medals, Ranked tiers and strike-outs, First Month
// stars. Seeded, so the output is the same every time.
import { generateRun } from "../src/game/generator";
import { COMBO_BONUS_SECONDS, COMBO_EVERY, RUSH_HOUR_EVERY, RUSH_HOUR_SECONDS, SNAP_CLOCK_BONUS, grantBonusTime, SNAP_SECONDS, SPECIAL_BONUS, rankedTier, timeForCase } from "../src/game/scoring";
import { medalFor } from "../src/game/daily";
import { CAREER_DAYS, careerStars } from "../src/game/career";
import { makeRng } from "../src/game/rng";

type Skill = { name: string; acc: number; secs: number };
const SKILLS: Skill[] = [
  { name: "beginner 60% 4s", acc: 0.6, secs: 4 },
  { name: "new 75% 3s", acc: 0.75, secs: 3 },
  { name: "good 90% 2s", acc: 0.9, secs: 2 },
  { name: "strong 95% 1.5s", acc: 0.95, secs: 1.5 },
  { name: "expert 98% 1.2s", acc: 0.98, secs: 1.2 },
];
const DAYS = 150;
const dayKey = (i: number) => new Date(Date.UTC(2027, 0, 1) + i * 86400000).toISOString().slice(0, 10);

function clockRun(mode: "rush" | "daily", key: string, sk: Skill, seed: number): number {
  const run = generateRun(mode, key, { salt: seed });
  const rng = makeRng(seed * 7919 + 13);
  let clock = run.config.clock ?? 90;
  let processed = 0, streak = 0, rushUntil = Infinity, used = 0;
  const add = (w: number) => { const g = grantBonusTime(used, w); used += g; clock += g; };
  for (const c of run.cases) {
    const t = sk.secs * (0.6 + rng.next() * 0.8);
    clock -= t;
    if (clock <= 0) break;
    const good = rng.next() < sk.acc;
    const inRush = clock > rushUntil;
    if (good) {
      streak++;
      processed += inRush ? 2 : 1;
      if (streak % COMBO_EVERY === 0) add(COMBO_BONUS_SECONDS);
      if (t <= SNAP_SECONDS) add(SNAP_CLOCK_BONUS);
      if (c.special) add(SPECIAL_BONUS[c.special].seconds);
      if (streak % RUSH_HOUR_EVERY === 0 && !inRush) rushUntil = clock - RUSH_HOUR_SECONDS;
    } else {
      streak = 0;
      clock -= run.config.penalty ?? 5;
      if (inRush) rushUntil = Infinity;
    }
  }
  return processed;
}

function rankedRun(key: string, sk: Skill, seed: number): { score: number; struckOut: boolean } {
  const run = generateRun("ranked", key, {});
  const rng = makeRng(seed * 104729 + 7);
  let score = 0, strikes = 0;
  for (let i = 0; i < run.cases.length; i++) {
    const limit = timeForCase(run.config, i);
    const t = sk.secs * (0.6 + rng.next() * 0.8) * (1 + i / 120); // harder rules later: a little slower
    if (t > limit || rng.next() >= sk.acc) {
      strikes++;
      if (strikes >= 3) return { score, struckOut: true };
    } else score++;
  }
  return { score, struckOut: false };
}

const pct = (n: number, d: number) => `${Math.round((100 * n) / d)}%`.padStart(4);
const median = (a: number[]) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

console.log(`Rush balance · ${DAYS} days per skill level · seeded`);
console.log("skill               | rush med max | daily med max | bronze silver gold | ranked med max | bronze iron silver gold obsid");
for (const sk of SKILLS) {
  const rush: number[] = [], daily: number[] = [], ranked: number[] = [];
  const medals = { bronze: 0, silver: 0, gold: 0 };
  const tiers: Record<string, number> = { BRONZE: 0, IRON: 0, SILVER: 0, GOLD: 0, OBSIDIAN: 0 };
  for (let i = 0; i < DAYS; i++) {
    const key = dayKey(i);
    rush.push(clockRun("rush", key, sk, 1000 + i));
    const d = clockRun("daily", key, sk, 5000 + i);
    daily.push(d);
    const m = medalFor(d);
    if (m) medals[m.id]++;
    const r = rankedRun(key, sk, 9000 + i).score;
    ranked.push(r);
    if (r > 0) tiers[rankedTier(r).name]++;
  }
  const atLeast = (name: string) => {
    const order = ["BRONZE", "IRON", "SILVER", "GOLD", "OBSIDIAN"];
    return order.slice(order.indexOf(name)).reduce((t, k) => t + tiers[k], 0);
  };
  const medalAtLeast = (k: "bronze" | "silver" | "gold") => (k === "bronze" ? medals.bronze + medals.silver + medals.gold : k === "silver" ? medals.silver + medals.gold : medals.gold);
  console.log(
    `${sk.name.padEnd(19)} | ${String(median(rush)).padStart(4)} ${String(Math.max(...rush)).padStart(4)} | ${String(median(daily)).padStart(5)} ${String(Math.max(...daily)).padStart(4)} | ` +
      `${pct(medalAtLeast("bronze"), DAYS)} ${pct(medalAtLeast("silver"), DAYS)} ${pct(medalAtLeast("gold"), DAYS)} | ` +
      `${String(median(ranked)).padStart(6)} ${String(Math.max(...ranked)).padStart(4)} | ${["BRONZE", "IRON", "SILVER", "GOLD", "OBSIDIAN"].map((n) => pct(atLeast(n), DAYS)).join(" ")}`,
  );
}

// First Month and Second Month: stars per day for a new and a good player.
for (const sk of [SKILLS[1], SKILLS[2]]) {
  const fails: number[] = [];
  for (const d of CAREER_DAYS) {
    let fail = 0;
    for (let k = 0; k < 40; k++) {
      const run = generateRun("career", "2027-01-01", { careerDay: d.day });
      const rng = makeRng(d.day * 1000 + k);
      let correct = 0;
      for (const _ of run.cases) {
        const t = sk.secs * (0.6 + rng.next() * 0.8) * (d.timer ? 3 : 1); // careful reading on teaching days
        const ok = (d.timer === 0 || t <= d.timer) && rng.next() < sk.acc;
        if (ok) correct++;
      }
      if (careerStars(correct, run.cases.length) === 0) fail++;
    }
    fails.push(Math.round((100 * fail) / 40));
  }
  const worst = fails.map((f, i) => ({ f, day: i + 1 })).sort((a, b) => b.f - a.f).slice(0, 3);
  console.log(`career ${sk.name}: fail rate by day (1-60): ${fails.join(" ")}`);
  console.log(`  hardest days: ${worst.map((w) => `day ${w.day} ${w.f}%`).join(", ")}`);
}
console.log("Play Games limits: rush 300 · daily 300 · ranked 400");
