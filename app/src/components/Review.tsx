"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { useApp } from "./AppProvider";
import { dayKey } from "@/lib/clock";
import { currencyOf } from "@/lib/currency";
export default function Review() {
  const { now, settings } = useApp();
  const [month, set] = useState(""),
    [annual, year] = useState(false),
    [include, show] = useState(false);
  const value = month || (now ? dayKey(now).slice(0, 7) : ""),
    period = annual ? value.slice(0, 4) : value;
  const stats = useLiveQuery(async () => {
    const inPeriod = (t?: number) =>
      !!t && dayKey(new Date(t)).startsWith(period);
    const all = await db.activities.toArray();
    const prior = all
      .filter((l) => !l.deletedAt && l.date.slice(0, period.length) < period)
      .reduce((n, l) => n + (l.minutes ?? 0), 0);
    const logs = all.filter((l) => !l.deletedAt && l.date.startsWith(period));
    const books = (await db.books.toArray()).filter(
      (b) => !b.deletedAt && b.status === "done" && inPeriod(b.finishedAt),
    );
    const habits = (await db.habits.toArray()).filter((h) => !h.deletedAt);
    const checks = (await db.checkins.toArray()).filter(
      (c) =>
        !c.deletedAt &&
        c.date.startsWith(period) &&
        habits.some((h) => h.id === c.habitId && h.target <= c.value),
    );
    const goals = (await db.goals.toArray()).filter(
      (g) =>
        !g.deletedAt &&
        g.progress === 100 &&
        inPeriod(
          Math.max(...(g.milestones ?? []).map((s) => s.doneAt ?? 0)) ||
            g.updatedAt,
        ),
    );
    return [
      ["Books finished", books.length],
      ["Focus minutes", logs.reduce((n, l) => n + (l.minutes ?? 0), 0)],
      ["Habit check-ins", checks.length],
      ["Goals finished", goals.length],
      ["New habits", habits.filter((h) => inPeriod(h.createdAt)).length],
      [
        "Rooms unlocked",
        [25, 50].filter((m) => {
          const end = logs.reduce((n, l) => n + (l.minutes ?? 0), 0);
          return prior < m && prior + end >= m;
        }).length,
      ],
      [
        "Dream savings",
        logs
          .reduce((n, l) => n + (l.amount ?? 0), 0)
          .toLocaleString(undefined, {
            style: "currency",
            currency: currencyOf(settings),
          }),
      ],
    ] as const;
  }, [period, settings.currency]);
  if (!stats || !now) return null;
  function download() {
    const canvas = document.createElement("canvas");
    canvas.width = 1080;
    canvas.height = 1350;
    const c = canvas.getContext("2d")!;
    c.fillStyle = "#f5efdf";
    c.fillRect(0, 0, 1080, 1350);
    c.fillStyle = "#355849";
    c.font = "84px Georgia";
    c.fillText("Sill   /   " + period, 90, 170);
    c.font = "italic 64px Georgia";
    c.fillText("My little world", 90, 300);
    stats!.slice(0, include ? 7 : 6).forEach(([label, n], i) => {
      c.textAlign = "left";
      c.font = "40px Arial";
      c.fillText(label, 90, 460 + i * 120);
      c.textAlign = "right";
      c.font = "54px Georgia";
      c.fillText(String(n), 990, 460 + i * 120, 420);
    });
    const a = document.createElement("a");
    a.download = "Sill-" + period + ".png";
    a.href = canvas.toDataURL();
    a.click();
  }
  return (
    <div className="world">
      <header className="vista">
        <h1>My little world</h1>
      </header>
      <div className="line">
        <input
          aria-label="Recap month"
          type="month"
          value={value}
          onChange={(e) => set(e.target.value)}
        />
        <button aria-pressed={!annual} onClick={() => year(false)}>
          Month
        </button>
        <button aria-pressed={annual} onClick={() => year(true)}>
          Year
        </button>
      </div>
      <section className="card">
        <h2>{period} in review</h2>
        {stats.map(([label, n]) => (
          <div className="line" key={label}>
            <span>{label}</span>
            <b>{n}</b>
          </div>
        ))}
      </section>
      <label>
        <input
          type="checkbox"
          checked={include}
          onChange={() => show(!include)}
        />{" "}
        Include savings in image
      </label>
      <button className="solid" onClick={download}>
        Download recap PNG
      </button>
    </div>
  );
}
