/**
 * Pure packing checklist generator based on forecast days (Variant 6).
 */
export function packingChecklist(days) {
  const items = [
    { id: "docs", label: "Документы и билеты", reason: "базовый набор" },
    { id: "money", label: "Деньги / карта", reason: "базовый набор" },
    { id: "charger", label: "Зарядка и пауэрбанк", reason: "базовый набор" },
  ];

  if (!Array.isArray(days) || days.length === 0) {
    return items;
  }

  const hasRain = days.some((d) => {
    const p = d?.precipitation_probability_max ?? d?.rainProb;
    return typeof p === "number" && Number.isFinite(p) && p >= 50;
  });

  const hasCold = days.some((d) => {
    const t = d?.temperature_2m_max ?? d?.tmax;
    return typeof t === "number" && Number.isFinite(t) && t < 10;
  });

  const hasHot = days.some((d) => {
    const t = d?.temperature_2m_max ?? d?.tmax;
    return typeof t === "number" && Number.isFinite(t) && t >= 25;
  });

  if (hasRain) {
    items.push({
      id: "umbrella",
      label: "Зонт или дождевик",
      reason: "осадки ≥ 50%",
    });
  }

  if (hasCold) {
    items.push({
      id: "jacket",
      label: "Тёплая куртка",
      reason: "t° < 10 °C",
    });
  }

  if (hasHot) {
    items.push({
      id: "sun",
      label: "Солнцезащитные очки и крем",
      reason: "t° ≥ 25 °C",
    });
  }

  return items;
}
