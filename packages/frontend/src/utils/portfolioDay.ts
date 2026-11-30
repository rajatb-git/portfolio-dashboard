type DayRow = { marketValue?: number; percentChange?: number };

/**
 * Today's dollar change across positions, rebuilt from each one's market value
 * and its percent move since the previous close. `dayPct` is a fraction.
 */
export function portfolioDay(rows: DayRow[]) {
  let value = 0;
  let dayGL = 0;
  for (const r of rows) {
    const mv = r.marketValue || 0;
    const pct = r.percentChange || 0;
    value += mv;
    if (mv && pct > -100) dayGL += mv - mv / (1 + pct / 100);
  }
  const base = value - dayGL;
  return { value, dayGL, dayPct: base > 0 ? dayGL / base : 0 };
}
