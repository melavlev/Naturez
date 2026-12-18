import { balance } from "./config";

/** Pl@ntNet result as stored in action_photos.plantnet_result (subset). */
export type PlantNetResult = {
  score: number;
  species: { scientificNameWithoutAuthor?: string; scientificName?: string; commonNames?: string[] };
};

export type PlantCheck = "matched" | "unmatched" | "skipped" | "not_applicable";
export type KitCheck = "valid" | "used" | "none";

export type VerificationInput = {
  /** Photo came from the in-app camera, not the gallery. */
  capturedInApp: boolean;
  /** Seconds between capture and submission. */
  captureAgeSec: number;
  /** Browser location accuracy in metres, or null when no location was given. */
  accuracyM: number | null;
  /** A near-identical photo already exists (Hamming distance < 6), and it is not an update of the same tree. */
  duplicate: boolean;
  plant: PlantCheck;
  kit: KitCheck;
};

export type CheckRow = { check: string; passed: boolean | null; delta: number; detail?: Record<string, unknown> };

export type VerificationOutcome = {
  score: number;
  level: "selfReport" | "photoTimeLocation" | "photoPlantIdConfirmed" | "treegrowKit";
  status: "verified" | "review";
  checks: CheckRow[];
};

export const MAX_CAPTURE_AGE_SEC = 10 * 60;
export const MAX_ACCURACY_M = 50;
export const DUPLICATE_HAMMING = 6;
export const PLANT_MIN_SCORE = 0.2;
export const PLANTNET_MIN_REMAINING = 50;
const TIME_LOCATION_PENALTY = 0.2;
const REVIEW_BELOW = 0.5;

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * The trust score (0–1.2) of an action: the highest verification level reached, minus penalties.
 * Never rejects: a low score goes to community review instead (docs/05).
 */
export function scoreAction(input: VerificationInput): VerificationOutcome {
  const m = balance.trustMultipliers;
  const checks: CheckRow[] = [];

  let level: VerificationOutcome["level"] = input.capturedInApp ? "photoTimeLocation" : "selfReport";
  checks.push({ check: "source", passed: input.capturedInApp, delta: 0 });

  if (input.plant !== "not_applicable") {
    checks.push({ check: "plantnet", passed: input.plant === "skipped" ? null : input.plant === "matched", delta: 0, detail: { result: input.plant } });
    if (input.plant === "matched" && input.capturedInApp) level = "photoPlantIdConfirmed";
  }
  if (input.kit !== "none") {
    checks.push({ check: "kit_code", passed: input.kit === "valid", delta: 0 });
    if (input.kit === "valid" && input.capturedInApp) level = "treegrowKit";
  }

  let score = m[level];

  if (input.duplicate) {
    checks.push({ check: "duplicate", passed: false, delta: round2(Math.min(0, m.selfReport - score)) });
    score = Math.min(score, m.selfReport);
  } else {
    checks.push({ check: "duplicate", passed: true, delta: 0 });
  }

  const fresh = input.captureAgeSec >= 0 && input.captureAgeSec <= MAX_CAPTURE_AGE_SEC;
  const located = input.accuracyM !== null && input.accuracyM <= MAX_ACCURACY_M;
  const contextOk = fresh && located;
  const penalty = contextOk ? 0 : Math.min(TIME_LOCATION_PENALTY, score);
  checks.push({ check: "context", passed: contextOk, delta: -penalty, detail: { fresh, located } });
  score = round2(Math.max(0, score - penalty));

  return { score, level, status: score < REVIEW_BELOW ? "review" : "verified", checks };
}

const norm = (s: string) => s.trim().toLocaleLowerCase().replace(/\s+/g, " ");
const genusOf = (name: string) => norm(name).split(" ")[0] ?? "";

/**
 * Whether the species the player reported appears in Pl@ntNet's top 5 with score ≥ 0.2.
 * `reportedGenus` (from the picker) matches by genus; free text matches common or scientific names.
 */
export function matchPlant(
  results: readonly PlantNetResult[],
  reported: { genus?: string | null; text?: string | null },
): boolean {
  const top = [...results].sort((a, b) => b.score - a.score).slice(0, 5).filter((r) => r.score >= PLANT_MIN_SCORE);
  const genus = reported.genus ? norm(reported.genus) : null;
  const text = reported.text ? norm(reported.text) : null;
  if (!genus && !text) return false;
  return top.some((r) => {
    const sci = r.species.scientificNameWithoutAuthor ?? r.species.scientificName ?? "";
    if (genus && genusOf(sci) === genus) return true;
    if (!text || text.length < 2) return false;
    if (norm(sci).includes(text) || text.includes(genusOf(sci))) return genusOf(sci).length > 2;
    return (r.species.commonNames ?? []).some((c) => {
      const cn = norm(c);
      return cn === text || cn.includes(text) || text.includes(cn);
    });
  });
}

/** Hamming distance between two 64-bit hashes written as 16 hex characters. */
export function hammingHex(a: string, b: string): number {
  if (a.length !== b.length) return 64;
  let distance = 0;
  for (let i = 0; i < a.length; i += 1) {
    let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
    while (x) {
      distance += x & 1;
      x >>= 1;
    }
  }
  return distance;
}

export const isDuplicateHash = (hash: string, others: readonly string[]) =>
  others.some((o) => hammingHex(hash, o) < DUPLICATE_HAMMING);

/** Words for the result screen, by score. Never blaming. */
export function trustWords(level: VerificationOutcome["level"], status: VerificationOutcome["status"]) {
  if (status === "review") return "review" as const;
  return level;
}
