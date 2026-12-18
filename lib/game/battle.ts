import { balance, type Affinity, type Season } from "./config";
import type { CareLevel } from "./care";

/** Seasons in Israel, by month: Dec–Feb winter, Mar–May spring, Jun–Aug summer, Sep–Nov autumn. */
export function seasonOf(date: Date): Season {
  const month = date.getUTCMonth(); // 0 = January
  if (month === 11 || month <= 1) return "winter";
  if (month <= 4) return "spring";
  if (month <= 7) return "summer";
  return "autumn";
}

export function affinityMultiplier(attacker: Affinity, defender: Affinity): number {
  const { beats, affinity } = balance.battle;
  if (beats[attacker] === defender) return affinity.advantage;
  if (beats[defender] === attacker) return affinity.disadvantage;
  return affinity.neutral;
}

export function seasonMultiplier(attacker: Affinity, season: Season): number {
  return balance.battle.seasonBoosts[season].includes(attacker) ? balance.battle.seasonBonus : 1;
}

export function careMultiplier(level: CareLevel): number {
  return balance.battle.care[level];
}

/** damage = round(skill.power × (attacker.power ÷ defender.resilience) × affinity × season × care) */
export function damage(input: {
  skillPower: number;
  attackerPower: number;
  defenderResilience: number;
  attackerAffinity: Affinity;
  defenderAffinity: Affinity;
  season: Season;
  care: CareLevel;
}): number {
  if (input.skillPower <= 0 || input.attackerPower <= 0) return 0;
  const resilience = Math.max(1, input.defenderResilience);
  return Math.round(
    input.skillPower *
      (input.attackerPower / resilience) *
      affinityMultiplier(input.attackerAffinity, input.defenderAffinity) *
      seasonMultiplier(input.attackerAffinity, input.season) *
      careMultiplier(input.care),
  );
}

/** Who moves first: higher agility; a tie is broken by the supplied random number in [0, 1). */
export function firstMover(agilityA: number, agilityB: number, random: number): "a" | "b" {
  if (agilityA !== agilityB) return agilityA > agilityB ? "a" : "b";
  return random < 0.5 ? "a" : "b";
}

export const canDuelToday = (duelsToday: number) => duelsToday < balance.battle.duelsPerDay;
