import type { Habit } from "../db/db";

export function growth(h: Habit, today: string, counts: Map<string, number>) {
  let streak = 0,
    best = 0,
    bank = 0,
    credit = 0,
    misses = 0,
    stage = 0;
  const start = new Date(h.createdAt);
  const day = new Date(
    Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()),
  );
  const end = Date.parse(today);
  for (; day.getTime() <= end; day.setUTCDate(day.getUTCDate() + 1)) {
    if (!h.days.includes(day.getUTCDay())) continue;
    const date = day.toISOString().slice(0, 10);
    if ((counts.get(date) ?? 0) >= h.target) {
      misses = 0;
      best = Math.max(best, ++streak);
      stage = Math.max(
        stage,
        [1, 3, 7, 14, 30].filter((n) => streak >= n).length,
      );
      if (++credit === 7) {
        bank = Math.min(3, bank + 1);
        credit = 0;
      }
    } else if (date !== today) {
      if (bank) bank--;
      else {
        streak = 0;
        if (++misses % 7 === 0) stage = Math.max(0, stage - 1);
      }
    }
  }
  return { streak, best, bank, stage, droop: misses > 0 };
}
