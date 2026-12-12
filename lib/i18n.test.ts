import { describe, expect, it } from "vitest";
import he from "@/messages/he.json";
import en from "@/messages/en.json";
import { directionOf, pickLocale } from "./i18n";

function keys(obj: object, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([k, v]) =>
    v && typeof v === "object" ? keys(v, `${prefix}${k}.`) : [`${prefix}${k}`],
  );
}

describe("messages", () => {
  it("he and en have the same keys", () => {
    expect(keys(he).sort()).toEqual(keys(en).sort());
  });
  it("has no empty strings", () => {
    const values = (o: object): unknown[] =>
      Object.values(o).flatMap((v) => (v && typeof v === "object" ? values(v) : [v]));
    for (const v of [...values(he), ...values(en)]) expect(String(v).trim()).not.toBe("");
  });
});

describe("pickLocale", () => {
  it("defaults to Hebrew", () => {
    expect(pickLocale(null)).toBe("he");
    expect(pickLocale("fr-FR,fr;q=0.9")).toBe("he");
  });
  it("respects English preference and q values", () => {
    expect(pickLocale("en-US,en;q=0.9")).toBe("en");
    expect(pickLocale("en;q=0.5,he;q=0.9")).toBe("he");
  });
  it("gives the right direction", () => {
    expect(directionOf("he")).toBe("rtl");
    expect(directionOf("en")).toBe("ltr");
  });
});
