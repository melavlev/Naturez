import { describe, expect, it } from "vitest";
import { localMinutes, startOfLocalDay } from "./day";

describe("game day", () => {
  it("starts at midnight Israel time in winter (UTC+2)", () => {
    expect(startOfLocalDay(new Date("2026-12-18T21:30:00Z")).toISOString()).toBe("2026-12-17T22:00:00.000Z");
    expect(startOfLocalDay(new Date("2026-12-18T22:30:00Z")).toISOString()).toBe("2026-12-18T22:00:00.000Z");
    expect(startOfLocalDay(new Date("2026-12-18T10:00:00Z")).toISOString()).toBe("2026-12-17T22:00:00.000Z");
  });
  it("starts at midnight Israel time in summer (UTC+3)", () => {
    expect(startOfLocalDay(new Date("2026-07-01T12:00:00Z")).toISOString()).toBe("2026-06-30T21:00:00.000Z");
  });
  it("gives minutes since local midnight", () => {
    expect(localMinutes(new Date("2026-12-18T11:30:00Z"))).toBe(13 * 60 + 30);
    expect(localMinutes(new Date("2026-12-18T22:05:00Z"))).toBe(5);
  });
});
