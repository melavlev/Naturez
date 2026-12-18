import { balance, type PathId, type Species } from "./config";

/** A verified action with trust ≥ 0.8 creates one encounter chance. */
export function earnsEncounter(trustScore: number): boolean {
  return trustScore >= balance.encounter.minTrustScore;
}

/** Species that can appear: same path, not yet adopted by the player. */
export function eligibleSpecies(path: PathId, adoptedSpeciesIds: readonly string[]): Species[] {
  return balance.species.filter((s) => s.path === path && !adoptedSpeciesIds.includes(s.id));
}

/**
 * Picks the species for an encounter. `random` is in [0, 1) so the choice is testable.
 * Returns null when every species of the path is already adopted.
 */
export function pickEncounterSpecies(path: PathId, adoptedSpeciesIds: readonly string[], random: number): Species | null {
  const options = eligibleSpecies(path, adoptedSpeciesIds);
  if (options.length === 0) return null;
  return options[Math.min(options.length - 1, Math.floor(random * options.length))];
}

/** With enough buds from earlier tries, adoption is guaranteed. */
export function adoptionGuaranteed(buds: number): boolean {
  return buds >= balance.encounter.budsForGuaranteedAdoption;
}

/** The identification mini-game: one right answer among `choices`, shuffled by the given randoms. */
export function identificationChoices<T>(correct: T, decoys: readonly T[], randoms: readonly number[]): T[] {
  const pool = [correct, ...decoys.slice(0, balance.encounter.choices - 1)];
  const keyed = pool.map((item, i) => ({ item, key: randoms[i] ?? i }));
  return keyed.sort((a, b) => a.key - b.key).map((k) => k.item);
}
