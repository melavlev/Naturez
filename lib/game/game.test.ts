import { describe, expect, it } from "vitest";
import { balance, speciesById, actionTypeById } from "./config";
import { rewardForAction, trustMultiplier, withinDailyLimit, xpForAction } from "./xp";
import { effectiveStats, evolvesBetween, stageById, stageForXp, stageProgress } from "./stages";
import { careAt, careLevel, feed, isAsleepAt, moment, wake, type CareState } from "./care";
import { affinityMultiplier, canDuelToday, damage, firstMover, seasonMultiplier, seasonOf } from "./battle";
import {
  adoptionGuaranteed,
  earnsEncounter,
  eligibleSpecies,
  identificationChoices,
  pickEncounterSpecies,
} from "./encounter";

const sp = (id: string) => {
  const s = speciesById(id);
  if (!s) throw new Error(id);
  return s;
};
const act = (id: string) => {
  const a = actionTypeById(id);
  if (!a) throw new Error(id);
  return a;
};

describe("xp", () => {
  it("multiplies base XP by trust and rounds", () => {
    expect(xpForAction(30, trustMultiplier("photoPlantIdConfirmed"))).toBe(30);
    expect(xpForAction(30, trustMultiplier("treegrowKit"))).toBe(36);
    expect(xpForAction(8, trustMultiplier("photoTimeLocation"))).toBe(6);
    expect(xpForAction(5, trustMultiplier("selfReport"))).toBe(2);
    expect(xpForAction(-5, 1)).toBe(0);
  });

  it("enforces the daily limit", () => {
    expect(withinDailyLimit(2, 3)).toBe(true);
    expect(withinDailyLimit(3, 3)).toBe(false);
  });

  it("routes XP to the active spirit only on the same path", () => {
    const plant = act("plant_tree");
    expect(rewardForAction({ action: plant, multiplier: 1, countedToday: 0, activeSpiritPath: "planting" })).toEqual({
      xp: 30,
      resource: "water",
      resourceAmount: 3,
      xpTarget: "active",
    });
    expect(
      rewardForAction({ action: plant, multiplier: 1, countedToday: 0, activeSpiritPath: "gardening" }).xpTarget,
    ).toBe("pool");
    expect(rewardForAction({ action: plant, multiplier: 1, countedToday: 0, activeSpiritPath: null }).xpTarget).toBe(
      "pool",
    );
  });

  it("gives nothing past the daily limit", () => {
    const r = rewardForAction({ action: act("plant_tree"), multiplier: 1, countedToday: 3, activeSpiritPath: "planting" });
    expect(r).toEqual({ xp: 0, resource: null, resourceAmount: 0, xpTarget: "none" });
  });

  it("gives no resource when the action has none", () => {
    const r = rewardForAction({ action: act("recruit_planter"), multiplier: 1, countedToday: 0, activeSpiritPath: null });
    expect(r.resource).toBeNull();
    expect(r.resourceAmount).toBe(0);
  });
});

describe("stages", () => {
  it("matches the thresholds 0 / 36 / 120 / 300", () => {
    expect(stageForXp(0).id).toBe("bud");
    expect(stageForXp(35).id).toBe("bud");
    expect(stageForXp(36).id).toBe("sprout");
    expect(stageForXp(119).id).toBe("sprout");
    expect(stageForXp(120).id).toBe("mature");
    expect(stageForXp(5000).id).toBe("mature");
    expect(stageForXp(300, true).id).toBe("ancient");
  });

  it("needs about 3, 10 and 25 typical actions per stage (balance sheet)", () => {
    const mvp = balance.actionTypes.filter((a) => a.inMvp);
    const average = (mvp.reduce((sum, a) => sum + a.baseXp, 0) / mvp.length) * trustMultiplier("photoTimeLocation");
    expect(average).toBeCloseTo(11.9, 1);
    expect(Math.round(stageById("sprout").xp / average)).toBe(3);
    expect(Math.round(stageById("mature").xp / average)).toBe(10);
    expect(Math.round(stageById("ancient").xp / average)).toBe(25);
  });

  it("reports progress to the next stage", () => {
    const p = stageProgress(78);
    expect(p.current.id).toBe("sprout");
    expect(p.next?.id).toBe("mature");
    expect(p.fraction).toBeCloseTo(0.5, 5);
    expect(p.xpToNext).toBe(42);
    expect(stageProgress(400, true)).toMatchObject({ next: null, fraction: 1, xpToNext: 0 });
  });

  it("detects an evolution", () => {
    expect(evolvesBetween(30, 40)?.id).toBe("sprout");
    expect(evolvesBetween(40, 50)).toBeNull();
  });

  it("scales stats by stage and grows them from real activity", () => {
    expect(effectiveStats(sp("shorshon"), "bud")).toEqual({ energy: 58, power: 10, resilience: 16, agility: 6 });
    expect(effectiveStats(sp("shorshon"), "mature")).toEqual({ energy: 93, power: 16, resilience: 26, agility: 10 });
    expect(
      effectiveStats(sp("shorshon"), "bud", { verifiedActionsInPath: 25, fullCareDays: 11, multiPathWeeks: 3 }),
    ).toEqual({ energy: 58, power: 12, resilience: 18, agility: 9 });
    expect(() => stageById("legendary" as never)).toThrow();
  });

  it("keeps every species' base stats between 85 and 92", () => {
    for (const s of balance.species) {
      const total = s.power + s.resilience + s.agility + s.energy;
      expect(total).toBeGreaterThanOrEqual(85);
      expect(total).toBeLessThanOrEqual(92);
    }
  });
});

describe("care", () => {
  const start = new Date("2026-12-01T08:00:00Z");
  const base: CareState = { satiety: 80, mood: 80, energy: 40, lastCaredAt: start, isHibernating: false };
  const later = (days: number) => new Date(start.getTime() + days * 86_400_000);

  it("decays satiety and mood by the day, refills energy by the night", () => {
    const s = careAt(base, later(2));
    expect(s).toMatchObject({ satiety: 50, mood: 60, energy: 80, isHibernating: false });
    expect(careAt(base, later(0.5))).toMatchObject({ satiety: 73, mood: 75, energy: 40 });
  });

  it("never goes below 0 or above 100, and ignores clocks running backwards", () => {
    expect(careAt(base, later(20))).toMatchObject({ satiety: 0, mood: 0, energy: 100 });
    expect(careAt(base, later(-1))).toMatchObject({ satiety: 80, mood: 80, energy: 40 });
  });

  it("hibernates after 7 days and never dies", () => {
    expect(careAt(base, later(6.9)).isHibernating).toBe(false);
    expect(careAt(base, later(7)).isHibernating).toBe(true);
  });

  it("classifies care levels", () => {
    expect(careLevel({ satiety: 71, mood: 71, energy: 71 })).toBe("full");
    expect(careLevel({ satiety: 70, mood: 90, energy: 90 })).toBe("normal");
    expect(careLevel({ satiety: 29, mood: 90, energy: 90 })).toBe("low");
  });

  it("feeds with resource units", () => {
    expect(feed(base, 1, later(1)).satiety).toBe(90);
    expect(feed(base, 3, start).satiety).toBe(100);
    expect(feed(base, -2, start).satiety).toBe(80);
    expect(feed(base, 1, later(1)).lastCaredAt).toEqual(later(1));
  });

  it("counts at most 3 mood moments a day, and none while hibernating", () => {
    expect(moment(base, 0, start).mood).toBe(90);
    expect(moment(base, 3, start).mood).toBe(80);
    expect(moment(base, 0, later(8)).mood).toBe(0);
  });

  it("wakes from hibernation with one verified action", () => {
    const woke = wake(base, later(9));
    expect(woke).toMatchObject({ satiety: 50, mood: 50, energy: 50, isHibernating: false });
    expect(wake(base, later(1)).isHibernating).toBe(false);
    expect(wake(base, later(1)).satiety).toBe(65);
  });

  it("keeps the spirit clock (Olshit closes 13:00–05:00)", () => {
    const olshit = sp("olshit").sleepsBetween;
    expect(isAsleepAt(olshit, 12 * 60 + 59)).toBe(false);
    expect(isAsleepAt(olshit, 13 * 60)).toBe(true);
    expect(isAsleepAt(olshit, 2 * 60)).toBe(true);
    expect(isAsleepAt(olshit, 5 * 60)).toBe(false);
    expect(isAsleepAt(undefined, 2 * 60)).toBe(false);
    expect(isAsleepAt(["09:00", "11:00"], 10 * 60)).toBe(true);
    expect(isAsleepAt(["09:00", "11:00"], 12 * 60)).toBe(false);
  });
});

describe("battle", () => {
  it("knows the seasons in Israel", () => {
    expect(seasonOf(new Date("2026-12-18T12:00:00Z"))).toBe("winter");
    expect(seasonOf(new Date("2026-02-10T12:00:00Z"))).toBe("winter");
    expect(seasonOf(new Date("2026-04-10T12:00:00Z"))).toBe("spring");
    expect(seasonOf(new Date("2026-07-10T12:00:00Z"))).toBe("summer");
    expect(seasonOf(new Date("2026-10-10T12:00:00Z"))).toBe("autumn");
  });

  it("follows both affinity triangles", () => {
    expect(affinityMultiplier("root", "earth")).toBe(1.3);
    expect(affinityMultiplier("earth", "root")).toBe(0.8);
    expect(affinityMultiplier("flower", "root")).toBe(1.3);
    expect(affinityMultiplier("wing", "wild")).toBe(1.3);
    expect(affinityMultiplier("guardian", "wing")).toBe(1.3);
    expect(affinityMultiplier("root", "wild")).toBe(1);
    expect(seasonMultiplier("wild", "winter")).toBe(1.2);
    expect(seasonMultiplier("root", "winter")).toBe(1);
  });

  it("reproduces the sheet: Acorn Rain of Shorshon vs Tolaon, advantage and full care = 36", () => {
    const shorshon = sp("shorshon");
    const tolaon = sp("tolaon");
    expect(
      damage({
        skillPower: 40,
        attackerPower: shorshon.power,
        defenderResilience: tolaon.resilience,
        attackerAffinity: shorshon.affinity,
        defenderAffinity: tolaon.affinity,
        season: "autumn",
        care: "full",
      }),
    ).toBe(36);
  });

  it("reproduces the sheet: After-Rain Burst of Hubeizon vs Shorshon in winter = 47", () => {
    const hubeizon = sp("hubeizon");
    const shorshon = sp("shorshon");
    expect(
      damage({
        skillPower: 45,
        attackerPower: hubeizon.power,
        defenderResilience: shorshon.resilience,
        attackerAffinity: hubeizon.affinity,
        defenderAffinity: shorshon.affinity,
        season: "winter",
        care: "normal",
      }),
    ).toBe(47);
  });

  it("does no damage with a non-attacking skill and survives zero resilience", () => {
    const common = { attackerPower: 10, attackerAffinity: "root", defenderAffinity: "root", season: "summer", care: "normal" } as const;
    expect(damage({ ...common, skillPower: 0, defenderResilience: 10 })).toBe(0);
    expect(damage({ ...common, skillPower: 10, defenderResilience: 0 })).toBe(120);
    expect(damage({ ...common, skillPower: 10, defenderResilience: 10, care: "low" })).toBe(11);
  });

  it("orders turns by agility, breaking ties at random", () => {
    expect(firstMover(9, 6, 0.9)).toBe("a");
    expect(firstMover(5, 6, 0.1)).toBe("b");
    expect(firstMover(6, 6, 0.1)).toBe("a");
    expect(firstMover(6, 6, 0.9)).toBe("b");
  });

  it("allows 3 duels a day", () => {
    expect(canDuelToday(2)).toBe(true);
    expect(canDuelToday(3)).toBe(false);
  });
});

describe("encounter", () => {
  it("needs trust of at least 0.8", () => {
    expect(earnsEncounter(0.8)).toBe(true);
    expect(earnsEncounter(0.79)).toBe(false);
  });

  it("offers only unadopted species of the action's path", () => {
    expect(eligibleSpecies("planting", []).map((s) => s.id)).toEqual(["shorshon", "haruvit"]);
    expect(eligibleSpecies("planting", ["shorshon"]).map((s) => s.id)).toEqual(["haruvit"]);
    expect(pickEncounterSpecies("planting", [], 0)?.id).toBe("shorshon");
    expect(pickEncounterSpecies("planting", [], 0.99)?.id).toBe("haruvit");
    expect(pickEncounterSpecies("planting", ["shorshon", "haruvit"], 0.5)).toBeNull();
  });

  it("guarantees adoption after 3 buds", () => {
    expect(adoptionGuaranteed(2)).toBe(false);
    expect(adoptionGuaranteed(3)).toBe(true);
  });

  it("builds 3 shuffled choices with the right one included", () => {
    const choices = identificationChoices("oak", ["carob", "pine", "fig"], [0.9, 0.1, 0.5]);
    expect(choices).toHaveLength(3);
    expect(choices).toContain("oak");
    expect(choices).toEqual(["carob", "pine", "oak"]);
    expect(identificationChoices("oak", ["carob", "pine"], [])).toEqual(["oak", "carob", "pine"]);
  });
});
