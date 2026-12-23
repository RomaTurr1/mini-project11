import { describe, expect, it } from "vitest";
import { packingChecklist } from "./packing.js";

describe("packingChecklist (Variant 6)", () => {
  it("returns base essentials when forecast is empty or mild", () => {
    const base = packingChecklist([]);
    expect(base.map((i) => i.id)).toEqual(["docs", "money", "charger"]);

    const mild = packingChecklist([
      { temperature_2m_max: 18, precipitation_probability_max: 20 },
    ]);
    expect(mild.map((i) => i.id)).toEqual(["docs", "money", "charger"]);
  });

  it("adds umbrella when precipitation >= 50% and jacket when temp < 10", () => {
    const list = packingChecklist([
      { temperature_2m_max: 9.9, precipitation_probability_max: 50 },
    ]);
    const ids = list.map((i) => i.id);
    expect(ids).toContain("umbrella");
    expect(ids).toContain("jacket");
  });

  it("adds sun protection when temp >= 25", () => {
    const list = packingChecklist([
      { temperature_2m_max: 28, precipitation_probability_max: 10 },
    ]);
    expect(list.map((i) => i.id)).toContain("sun");
    expect(list.map((i) => i.id)).not.toContain("jacket");
  });
});
