import { describe, expect, it } from "vitest";
import { hammingHex, isDuplicateHash, matchPlant, scoreAction, trustWords, type VerificationInput } from "./verification";

const good: VerificationInput = {
  capturedInApp: true,
  captureAgeSec: 30,
  accuracyM: 12,
  duplicate: false,
  plant: "not_applicable",
  kit: "none",
};

describe("scoreAction", () => {
  it("gives 0.8 for a fresh in-app photo with location", () => {
    expect(scoreAction(good)).toMatchObject({ score: 0.8, level: "photoTimeLocation", status: "verified" });
  });

  it("rises to 1.0 when Pl@ntNet confirms the plant", () => {
    expect(scoreAction({ ...good, plant: "matched" })).toMatchObject({ score: 1, level: "photoPlantIdConfirmed" });
  });

  it("stays at 0.8 when Pl@ntNet was skipped or did not match", () => {
    expect(scoreAction({ ...good, plant: "skipped" }).score).toBe(0.8);
    expect(scoreAction({ ...good, plant: "unmatched" }).score).toBe(0.8);
  });

  it("rises to 1.2 with a valid TreeGrow kit code", () => {
    expect(scoreAction({ ...good, plant: "matched", kit: "valid" })).toMatchObject({ score: 1.2, level: "treegrowKit" });
    expect(scoreAction({ ...good, kit: "used" }).score).toBe(0.8);
  });

  it("caps gallery photos at 0.3, even with a plant match, and sends them to review", () => {
    const r = scoreAction({ ...good, capturedInApp: false, plant: "matched", kit: "valid" });
    expect(r.score).toBe(0.3);
    expect(r.status).toBe("review");
  });

  it("drops duplicates to 0.3", () => {
    const r = scoreAction({ ...good, plant: "matched", duplicate: true });
    expect(r.score).toBe(0.3);
    expect(r.checks.find((c) => c.check === "duplicate")).toMatchObject({ passed: false, delta: -0.7 });
  });

  it("takes 0.2 off for a stale photo or a missing or vague location", () => {
    expect(scoreAction({ ...good, captureAgeSec: 11 * 60 }).score).toBe(0.6);
    expect(scoreAction({ ...good, accuracyM: null }).score).toBe(0.6);
    expect(scoreAction({ ...good, accuracyM: 80 }).score).toBe(0.6);
    expect(scoreAction({ ...good, captureAgeSec: -5 }).score).toBe(0.6);
    expect(scoreAction({ ...good, plant: "matched", accuracyM: 80 }).score).toBe(0.8);
  });

  it("never goes below zero and records every check", () => {
    const r = scoreAction({ ...good, capturedInApp: false, duplicate: true, accuracyM: null, plant: "skipped", kit: "used" });
    expect(r.score).toBe(0.1);
    expect(r.checks.map((c) => c.check)).toEqual(["source", "plantnet", "kit_code", "duplicate", "context"]);
  });
});

describe("matchPlant", () => {
  const results = [
    { score: 0.62, species: { scientificNameWithoutAuthor: "Quercus ithaburensis", commonNames: ["אלון התבור", "Mount Tabor oak"] } },
    { score: 0.21, species: { scientificNameWithoutAuthor: "Ceratonia siliqua", commonNames: ["חרוב מצוי"] } },
    { score: 0.05, species: { scientificNameWithoutAuthor: "Ficus carica", commonNames: ["תאנה"] } },
  ];

  it("matches by genus from the picker", () => {
    expect(matchPlant(results, { genus: "Quercus" })).toBe(true);
    expect(matchPlant(results, { genus: "Ceratonia" })).toBe(true);
  });

  it("ignores results under the 0.2 score", () => {
    expect(matchPlant(results, { genus: "Ficus" })).toBe(false);
    expect(matchPlant(results, { text: "תאנה" })).toBe(false);
  });

  it("matches free text against common or scientific names", () => {
    expect(matchPlant(results, { text: "אלון התבור" })).toBe(true);
    expect(matchPlant(results, { text: "חרוב" })).toBe(true);
    expect(matchPlant(results, { text: "quercus" })).toBe(true);
    expect(matchPlant(results, { text: "זית" })).toBe(false);
    expect(matchPlant(results, { text: "x" })).toBe(false);
    expect(matchPlant(results, {})).toBe(false);
    expect(matchPlant([], { genus: "Quercus" })).toBe(false);
  });
});

describe("photo hashes", () => {
  it("measures Hamming distance between hex hashes", () => {
    expect(hammingHex("0000000000000000", "0000000000000000")).toBe(0);
    expect(hammingHex("0000000000000000", "000000000000000f")).toBe(4);
    expect(hammingHex("ffffffffffffffff", "0000000000000000")).toBe(64);
    expect(hammingHex("ff", "0000")).toBe(64);
  });

  it("treats a distance under 6 as a duplicate", () => {
    expect(isDuplicateHash("0000000000000000", ["000000000000001f"])).toBe(true);
    expect(isDuplicateHash("0000000000000000", ["000000000000003f"])).toBe(false);
    expect(isDuplicateHash("0000000000000000", [])).toBe(false);
  });
});

describe("trustWords", () => {
  it("speaks of review without blame, else of the level reached", () => {
    expect(trustWords("selfReport", "review")).toBe("review");
    expect(trustWords("photoPlantIdConfirmed", "verified")).toBe("photoPlantIdConfirmed");
  });
});
