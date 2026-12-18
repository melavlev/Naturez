import raw from "@/config/game-balance.json";

export type StageId = "bud" | "sprout" | "mature" | "ancient";
export type Affinity = "root" | "earth" | "flower" | "wing" | "wild" | "guardian";
export type PathId = "planting" | "foraging" | "gardening" | "birding" | "volunteering";
export type Season = "winter" | "spring" | "summer" | "autumn";
export type TrustLevel = keyof typeof raw.trustMultipliers;

export type ActionType = {
  id: string;
  path: PathId;
  nameHe: string;
  baseXp: number;
  dailyLimit: number;
  resource: string | null;
  resourceAmount: number;
  greenIndex: string;
  photosRequired?: number;
  inMvp: boolean;
};

export type Species = {
  id: string;
  nameHe: string;
  epithetHe: string;
  path: PathId;
  affinity: Affinity;
  energy: number;
  power: number;
  resilience: number;
  agility: number;
  accent: string;
  inspiredByHe: string;
  branches: string[];
  sleepsBetween?: [string, string];
};

export type Stage = {
  id: StageId;
  nameHe: string;
  xp: number;
  statMultiplier: number;
  choosesBranch?: boolean;
  requires?: string[];
};

/** All game numbers, typed. Exported from the balance sheet; never hard-code these elsewhere. */
export const balance = raw as unknown as {
  version: string;
  trustMultipliers: Record<TrustLevel, number>;
  encounter: { minTrustScore: number; choices: number; budsForGuaranteedAdoption: number };
  actionTypes: ActionType[];
  stages: Stage[];
  species: Species[];
  statGrowth: { powerPerVerifiedActions: number; resiliencePerFullCareDays: number; agilityPerMultiPathWeeks: number };
  care: {
    satiety: { decayPerDay: number; perResourceUnit: number; lowThreshold: number };
    mood: { decayPerDay: number; perMoment: number; momentsPerDay: number };
    energy: { perNight: number; perDuel: number };
    fullCareThreshold: number;
    hibernateAfterDays: number;
    wakeValue: number;
    maxNotificationsPerDay: number;
  };
  battle: {
    affinity: { advantage: number; disadvantage: number; neutral: number };
    beats: Record<Affinity, Affinity>;
    seasonBonus: number;
    seasonBoosts: Record<Season, Affinity[]>;
    care: { full: number; low: number; normal: number };
    duelsPerDay: number;
  };
};

export const actionTypeById = (id: string): ActionType | undefined =>
  balance.actionTypes.find((a) => a.id === id);

export const speciesById = (id: string): Species | undefined => balance.species.find((s) => s.id === id);
