import { dayKey } from "./clock.ts";
import type { Area, Habit, Checkin, Task, CalEvent } from "../db/db";
export const colors: Record<Area, string> = {
  body: "#da8892",
  mind: "#9577cb",
  home: "#e1aa52",
  work: "#7299ce",
  people: "#6baa87",
  money: "#51a6ae",
};
export const areas = Object.keys(colors) as Area[];
export const title = (a: Area) => a[0].toUpperCase() + a.slice(1);
export function shiftDate(date: string, n: number) {
  const d = new Date(date + "T12:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export function weekOf(d: Date, first: number) {
  return shiftDate(dayKey(d), -((d.getDay() - first + 7) % 7));
}
export function range(start: string) {
  const fmt = (v: string) =>
    new Date(v + "T12:00").toLocaleDateString("en", {
      month: "short",
      day: "numeric",
    });
  return (
    fmt(start) +
    " to " +
    fmt(shiftDate(start, 6)) +
    ", " +
    shiftDate(start, 6).slice(0, 4)
  );
}
export type Goals = Partial<Record<Area, number>>;
export function weekly(
  start: string,
  now: Date,
  goals: Goals,
  habits: Habit[],
  checks: Checkin[],
  tasks: Task[],
  events: CalEvent[],
) {
  const stop = shiftDate(start, 7);
  const included = (date: string) =>
    date >= start && date < stop && date <= dayKey(now);
  const activities: {
    area?: Area;
    title: string;
    kind: string;
    date: string;
  }[] = [];
  const byId = new Map(
    habits.filter((h) => !h.deletedAt).map((h) => [h.id, h]),
  );
  for (const c of checks) {
    const h = byId.get(c.habitId);
    if (
      !h ||
      c.deletedAt ||
      !included(c.date) ||
      c.value < h.target ||
      !h.days.includes(new Date(c.date).getUTCDay())
    )
      continue;
    activities.push({
      area: h.area,
      title: h.name,
      kind: "Habit",
      date: c.date,
    });
  }
  for (const t of tasks) {
    if (!t.done || t.deletedAt || !t.doneAt || t.doneAt > +now) continue;
    const date = dayKey(new Date(t.doneAt));
    if (included(date))
      activities.push({ area: t.area, title: t.title, kind: "To-do", date });
  }
  for (const e of events) {
    const date = dayKey(new Date(e.start));
    if (!e.deletedAt && e.end <= +now && included(date))
      activities.push({ area: e.area, title: e.title, kind: "Event", date });
  }
  const rings = areas.map((area) => {
    const count = activities.filter((a) => a.area === area).length,
      goal = goals[area] ?? 3;
    return { area, count, goal, fraction: Math.min(1, count / goal) };
  });
  return {
    rings,
    activities: activities.sort((a, b) => b.date.localeCompare(a.date)),
    score: Math.round(
      (100 * rings.reduce((n, r) => n + r.fraction, 0)) / areas.length,
    ),
  };
}
