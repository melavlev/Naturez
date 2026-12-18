import { balance, type Species, type Stage, type StageId } from "./config";

const stages = [...balance.stages].sort((a, b) => a.xp - b.xp);

/**
 * The stage a spirit's XP reaches. `ancient` also needs a group action and a completed vow;
 * until both exist, a spirit stops at `mature` however much XP it has.
 */
export function stageForXp(xp: number, ancientUnlocked = false): Stage {
  let current = stages[0];
  for (const stage of stages) {
    if (xp < stage.xp) break;
    if (stage.requires?.length && !ancientUnlocked) break;
    current = stage;
  }
  return current;
}

export function stageById(id: StageId): Stage {
  const stage = stages.find((s) => s.id === id);
  if (!stage) throw new Error(`Unknown stage ${id}`);
  return stage;
}

/** Progress toward the next stage, for the progress bar. `next` is null at the last stage. */
export function stageProgress(xp: number, ancientUnlocked = false) {
  const current = stageForXp(xp, ancientUnlocked);
  const index = stages.indexOf(current);
  const next = stages[index + 1] ?? null;
  if (!next) return { current, next: null, fraction: 1, xpToNext: 0 };
  const span = next.xp - current.xp;
  const into = Math.min(Math.max(xp - current.xp, 0), span);
  return { current, next, fraction: span === 0 ? 1 : into / span, xpToNext: Math.max(next.xp - xp, 0) };
}

/** True when moving from `before` to `after` XP crosses into a new stage (an evolution event, S9). */
export function evolvesBetween(before: number, after: number, ancientUnlocked = false): Stage | null {
  const a = stageForXp(before, ancientUnlocked);
  const b = stageForXp(after, ancientUnlocked);
  return a.id === b.id ? null : b;
}

export type StatBonuses = { verifiedActionsInPath: number; fullCareDays: number; multiPathWeeks: number };

/** Effective stats: base × stage multiplier, plus growth from real activity (docs/04). */
export function effectiveStats(species: Species, stageId: StageId, bonuses?: Partial<StatBonuses>) {
  const m = stageById(stageId).statMultiplier;
  const g = balance.statGrowth;
  const b = { verifiedActionsInPath: 0, fullCareDays: 0, multiPathWeeks: 0, ...bonuses };
  return {
    energy: Math.round(species.energy * m),
    power: Math.round(species.power * m) + Math.floor(b.verifiedActionsInPath / g.powerPerVerifiedActions),
    resilience: Math.round(species.resilience * m) + Math.floor(b.fullCareDays / g.resiliencePerFullCareDays),
    agility: Math.round(species.agility * m) + Math.floor(b.multiPathWeeks / g.agilityPerMultiPathWeeks),
  };
}
