/**
 * Weather day scoring (MP8 contract).
 * Replace with your original MP8 weekend.js if available.
 */

export function dayScore(day) {
  if (!day || typeof day !== "object") return 0;

  let score = 100;
  const temp = Number(day.temperature_2m_max ?? day.tempMax);
  const precip = Number(day.precipitation_probability_max ?? day.precipProb ?? 0);
  const wind = Number(day.wind_speed_10m_max ?? day.windMax ?? 0);
  const sunshineSec = Number(day.sunshine_duration ?? day.sunshine ?? 0);

  if (Number.isFinite(temp)) {
    if (temp < 0) score -= 30;
    else if (temp < 10) score -= 15;
    else if (temp > 35) score -= 20;
    else if (temp > 30) score -= 10;
  } else {
    score -= 20;
  }

  if (Number.isFinite(precip)) {
    score -= Math.min(40, Math.max(0, precip * 0.4));
  }

  if (Number.isFinite(wind) && wind > 20) {
    score -= Math.min(20, (wind - 20) * 0.8);
  }

  if (Number.isFinite(sunshineSec) && sunshineSec > 21600) {
    score += 5;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}
