import { describe, expect, it } from "vitest";
import { dayScore } from "../weekend.js";

describe("weekend.js (MP8)", () => {
  it("scores ideal sunny warm day near 100", () => {
    expect(
      dayScore({
        temperature_2m_max: 24,
        precipitation_probability_max: 0,
        wind_speed_10m_max: 10,
        sunshine_duration: 36000,
      })
    ).toBe(100);
  });

  it("reduces score for freezing rain and strong wind", () => {
    const bad = dayScore({
      temperature_2m_max: -5,
      precipitation_probability_max: 90,
      wind_speed_10m_max: 40,
      sunshine_duration: 0,
    });
    expect(bad).toBeLessThan(30);
    expect(bad).toBeGreaterThanOrEqual(0);
  });

  it("returns 0 for invalid input", () => {
    expect(dayScore(null)).toBe(0);
  });
});
