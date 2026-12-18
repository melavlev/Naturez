import { balance, type ActionType, type PathId, type TrustLevel } from "./config";

/** The trust multiplier for a verification level (docs/05). */
export function trustMultiplier(level: TrustLevel): number {
  return balance.trustMultipliers[level];
}

/** xp = round(base_xp × trust_multiplier) */
export function xpForAction(baseXp: number, multiplier: number): number {
  if (baseXp < 0 || multiplier < 0) return 0;
  return Math.round(baseXp * multiplier);
}

/** An action beyond the daily limit is recorded but earns no XP or resources. */
export function withinDailyLimit(countedToday: number, dailyLimit: number): boolean {
  return countedToday < dailyLimit;
}

export type Reward = {
  xp: number;
  resource: string | null;
  resourceAmount: number;
  /** Where the XP goes: the active spirit if it shares the path, otherwise the path's waiting pool. */
  xpTarget: "active" | "pool" | "none";
};

/** Everything a verified action earns, given what has already been earned today. */
export function rewardForAction(input: {
  action: ActionType;
  multiplier: number;
  countedToday: number;
  activeSpiritPath: PathId | null;
}): Reward {
  const { action, multiplier, countedToday, activeSpiritPath } = input;
  if (!withinDailyLimit(countedToday, action.dailyLimit) || multiplier <= 0) {
    return { xp: 0, resource: null, resourceAmount: 0, xpTarget: "none" };
  }
  const xp = xpForAction(action.baseXp, multiplier);
  return {
    xp,
    resource: action.resource,
    resourceAmount: action.resource ? action.resourceAmount : 0,
    xpTarget: xp === 0 ? "none" : activeSpiritPath === action.path ? "active" : "pool",
  };
}
