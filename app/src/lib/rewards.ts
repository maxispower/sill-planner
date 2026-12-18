import { growth } from "./growth.ts";
import type { Habit, Checkin } from "../db/db";

export function habitStats(habits: Habit[], checks: Checkin[], today: string) {
  const history = new Map<string, Map<string, number>>();
  for (const c of checks) {
    if (c.deletedAt || c.date > today) continue;
    if (!history.has(c.habitId)) history.set(c.habitId, new Map());
    history.get(c.habitId)!.set(c.date, c.value);
  }
  const days = new Map<string, number>();
  let best = 0,
    total = 0,
    trees = 0;
  const plants = habits
    .filter((h) => !h.deletedAt)
    .map((h) => {
      const counts = history.get(h.id) ?? new Map<string, number>();
      let completed = 0;
      for (const [date, value] of counts) {
        if (value < h.target || !h.days.includes(new Date(date).getUTCDay()))
          continue;
        completed++;
        total++;
        days.set(date, (days.get(date) ?? 0) + 1);
      }
      if (completed) trees++;
      const stats = growth(h, today, counts);
      best = Math.max(best, stats.best);
      return { h, completed, ...stats };
    });
  const xp = 10 * total;
  return {
    plants,
    days,
    best,
    total,
    trees,
    xp,
    level: 1 + Math.floor(xp / 100),
  };
}

export const groups = [
  [
    "checkins",
    "Habit check-ins",
    [1, 10, 50, 100, 365],
    [
      "First leaf",
      "Green fingers",
      "Garden path",
      "Orchard keeper",
      "Great canopy",
    ],
  ],
  [
    "streak",
    "Best habit streak",
    [3, 7, 14, 30, 100],
    ["Taking root", "Steady stem", "First bloom", "Full flower", "Evergreen"],
  ],
  [
    "days",
    "Active habit days",
    [7, 30, 100, 365],
    ["Seven sunrises", "Moon garden", "Deep roots", "Four seasons"],
  ],
  [
    "books",
    "Books finished",
    [1, 5, 12],
    ["Last page", "Story collector", "Library keeper"],
  ],
  [
    "journal",
    "Journal days",
    [1, 7, 30],
    ["Dear diary", "Ink trail", "Quiet pages"],
  ],
  [
    "mood",
    "Mood check-ins",
    [1, 7, 30],
    ["Weather vane", "Inner compass", "Colour wheel"],
  ],
  [
    "sleep",
    "Nights logged",
    [1, 7, 30],
    ["Moonbeam", "Night sky", "Constellation"],
  ],
  [
    "breath",
    "Breathing minutes",
    [1, 10, 60],
    ["First pause", "Gentle breeze", "Still waters"],
  ],
  [
    "water",
    "Days with water logged",
    [1, 7, 30],
    ["Dewdrop", "Spring rain", "River bend"],
  ],
  [
    "budget",
    "Months with a budget",
    [1, 3, 12],
    ["Seed fund", "Careful tending", "Golden harvest"],
  ],
  [
    "vision",
    "Cards pinned",
    [1, 5, 10],
    ["Daydream", "Open horizon", "Wide world"],
  ],
  [
    "tasks",
    "To-dos completed",
    [1, 10, 50],
    ["First step", "In motion", "Mountain trail"],
  ],
] as const;
export type Scores = Record<(typeof groups)[number][0], number>;
export function medals(scores: Scores) {
  return groups.flatMap(([group, label, goals, names], index) =>
    goals.map((goal, i) => ({
      key: group + "-" + goal,
      group,
      label,
      name: names[i],
      goal,
      count: scores[group],
      index,
    })),
  );
}
