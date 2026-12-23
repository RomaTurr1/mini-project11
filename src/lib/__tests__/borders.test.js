import { describe, expect, it } from "vitest";
import { buildGraph, shortestPath } from "../borders.js";

const sampleCountries = [
  { cca3: "KAZ", borders: ["RUS", "CHN", "UZB", "KGZ"] },
  { cca3: "RUS", borders: ["KAZ", "POL", "GEO", "AZE"] },
  { cca3: "POL", borders: ["RUS", "DEU"] },
  { cca3: "DEU", borders: ["POL", "FRA"] },
  { cca3: "FRA", borders: ["DEU", "ESP"] },
  { cca3: "ESP", borders: ["FRA"] },
  { cca3: "JPN", borders: [] },
];

describe("borders.js (MP7)", () => {
  it("builds undirected graph from countries", () => {
    const graph = buildGraph(sampleCountries);
    expect(graph.KAZ).toContain("RUS");
    expect(graph.RUS).toContain("KAZ");
    expect(graph.JPN).toEqual([]);
  });

  it("finds shortest path across multiple borders", () => {
    const graph = buildGraph(sampleCountries);
    expect(shortestPath(graph, "KAZ", "FRA")).toEqual([
      "KAZ",
      "RUS",
      "POL",
      "DEU",
      "FRA",
    ]);
  });

  it("returns single-element array when origin equals destination", () => {
    const graph = buildGraph(sampleCountries);
    expect(shortestPath(graph, "KAZ", "KAZ")).toEqual(["KAZ"]);
  });

  it("returns null for island or missing country", () => {
    const graph = buildGraph(sampleCountries);
    expect(shortestPath(graph, "KAZ", "JPN")).toBeNull();
    expect(shortestPath(graph, "KAZ", "XYZ")).toBeNull();
  });
});
