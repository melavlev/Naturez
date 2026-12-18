import { balance } from "./config";

export type CareState = {
  satiety: number;
  mood: number;
  energy: number;
  lastCaredAt: Date;
  isHibernating: boolean;
};

const DAY_MS = 24 * 60 * 60 * 1000;
const c = balance.care;
const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

/**
 * Care meters as they stand at `now`, computed from the time since the last care moment.
 * There are no background jobs: this runs when the app opens. Energy refills by night.
 * After `hibernateAfterDays` without care the spirit falls asleep. It never dies.
 */
export function careAt(state: CareState, now: Date): CareState {
  const elapsedMs = Math.max(0, now.getTime() - state.lastCaredAt.getTime());
  const days = elapsedMs / DAY_MS;
  const nights = Math.floor(days);
  return {
    satiety: clamp(state.satiety - c.satiety.decayPerDay * days),
    mood: clamp(state.mood - c.mood.decayPerDay * days),
    energy: clamp(state.energy + c.energy.perNight * nights),
    lastCaredAt: state.lastCaredAt,
    isHibernating: state.isHibernating || days >= c.hibernateAfterDays,
  };
}

export type CareLevel = "full" | "low" | "normal";

/** full: all three meters above 70. low: satiety under 30. */
export function careLevel(state: Pick<CareState, "satiety" | "mood" | "energy">): CareLevel {
  if (state.satiety < c.satiety.lowThreshold) return "low";
  if (state.satiety > c.fullCareThreshold && state.mood > c.fullCareThreshold && state.energy > c.fullCareThreshold)
    return "full";
  return "normal";
}

/** Feeding with resource units from the spirit's path. Works while hibernating too. */
export function feed(state: CareState, units: number, now: Date): CareState {
  const current = careAt(state, now);
  return { ...current, satiety: clamp(current.satiety + c.satiety.perResourceUnit * Math.max(0, units)), lastCaredAt: now };
}

/** A pet, play or "tell about your day" moment. At most `momentsPerDay` count toward mood. */
export function moment(state: CareState, momentsToday: number, now: Date): CareState {
  const current = careAt(state, now);
  if (current.isHibernating || momentsToday >= c.mood.momentsPerDay) return { ...current, lastCaredAt: now };
  return { ...current, mood: clamp(current.mood + c.mood.perMoment), lastCaredAt: now };
}

/** One verified action in the field wakes a hibernating spirit; meters return to the wake value. */
export function wake(state: CareState, now: Date): CareState {
  if (!careAt(state, now).isHibernating) return careAt(state, now);
  return { satiety: c.wakeValue, mood: c.wakeValue, energy: c.wakeValue, lastCaredAt: now, isHibernating: false };
}

const minutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

/** Spirit clock: whether the spirit is "closed" (can be fed, not played with) at a local time. */
export function isAsleepAt(sleepsBetween: [string, string] | undefined, localMinutes: number): boolean {
  if (!sleepsBetween) return false;
  const [from, to] = sleepsBetween.map(minutes);
  return from <= to ? localMinutes >= from && localMinutes < to : localMinutes >= from || localMinutes < to;
}
