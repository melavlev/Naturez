import { describe, expect, it } from "vitest";
import { ageGroup } from "./age";

const now = new Date("2026-12-18T12:00:00Z");

describe("ageGroup", () => {
  it("rejects impossible years", () => {
    expect(ageGroup(NaN, now)).toBe("invalid");
    expect(ageGroup(2030, now)).toBe("invalid");
    expect(ageGroup(1800, now)).toBe("invalid");
    expect(ageGroup(1990.5, now)).toBe("invalid");
  });
  it("keeps under-16s out until parental consent exists", () => {
    expect(ageGroup(2011, now)).toBe("under16");
  });
  it("treats 16 and 17 as minors", () => {
    expect(ageGroup(2010, now)).toBe("minor");
    expect(ageGroup(2009, now)).toBe("minor");
  });
  it("treats 18 and over as adults", () => {
    expect(ageGroup(2008, now)).toBe("adult");
    expect(ageGroup(1970, now)).toBe("adult");
  });
});
