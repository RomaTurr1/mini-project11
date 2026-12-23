/**
 * Borders graph and BFS shortest path (MP7 contract).
 * Replace with your original MP7 borders.js if available.
 */

export function buildGraph(countries) {
  const graph = {};
  if (!Array.isArray(countries)) return graph;

  for (const country of countries) {
    if (!country || typeof country.cca3 !== "string") continue;
    const code = country.cca3.toUpperCase();
    if (!graph[code]) graph[code] = [];
    const borders = Array.isArray(country.borders) ? country.borders : [];
    for (const neighbor of borders) {
      if (typeof neighbor !== "string") continue;
      const nCode = neighbor.toUpperCase();
      if (!graph[code].includes(nCode)) graph[code].push(nCode);
      if (!graph[nCode]) graph[nCode] = [];
      if (!graph[nCode].includes(code)) graph[nCode].push(code);
    }
  }
  return graph;
}

export function shortestPath(graph, from, to) {
  if (!graph || typeof from !== "string" || typeof to !== "string") return null;
  const start = from.toUpperCase();
  const target = to.toUpperCase();

  if (!graph[start] || !graph[target]) return null;
  if (start === target) return [start];

  const visited = new Set([start]);
  const queue = [[start]];

  while (queue.length > 0) {
    const path = queue.shift();
    const current = path[path.length - 1];
    const neighbors = graph[current] || [];

    for (const next of neighbors) {
      if (next === target) return [...path, next];
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }

  return null;
}
