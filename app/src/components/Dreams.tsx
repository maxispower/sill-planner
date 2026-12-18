"use client";
import { db, newId, type Goal } from "@/db/db";
import { refreshTasks, changeStep } from "@/db/milestones";
import { useLiveQuery } from "dexie-react-hooks";
import { useState } from "react";
import { useApp } from "./AppProvider";
import { currencyOf } from "@/lib/currency";
import { dayKey } from "@/lib/clock";
import { shiftDate } from "@/lib/week";
import Link from "next/link";
export default function Dreams() {
  const { now, settings } = useApp(),
    currency = currencyOf(settings);
  const [pin, set] = useState(""),
    [error, warn] = useState("");
  const visions =
    useLiveQuery(() => db.visions.toArray())?.filter((v) => !v.deletedAt) ?? [];
  const goals =
    useLiveQuery(() => db.goals.toArray())?.filter(
      (g) => g.dream && !g.deletedAt,
    ) ?? [];
  const logs = useLiveQuery(() => db.activities.toArray()) ?? [];
  const checks = useLiveQuery(() => db.checkins.toArray()) ?? [];
  if (!now) return null;
  const today = dayKey(now);
  const money = (n: number) =>
    n.toLocaleString(undefined, { style: "currency", currency });
  return (
    <div className="world">
      <header className="vista">
        <h1>Dreams</h1>
        <p>Give a vision a date, a routine and a first step.</p>
      </header>
      <details className="card" open={!goals.length || undefined}>
        <summary>＋ Build a dream</summary>
        <form
          key={pin}
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget,
              f = new FormData(form),
              read = (k: string) => String(f.get(k) ?? "").trim();
            const title = read("title"),
              deadline = read("deadline"),
              habit = read("habit"),
              target = Number(read("target")),
              updatedAt = new Date().getTime();
            const steps = read("steps")
              .split("\n")
              .map((x) => x.trim())
              .filter(Boolean);
            if (!title || !steps.length)
              return warn("Add a title and one milestone.");
            const vision = pin || newId(),
              hid = habit ? newId() : undefined;
            const goal: Goal = {
              id: newId(),
              title,
              updatedAt,
              year: Number(deadline.slice(0, 4)),
              area: "mind",
              progress: 0,
              dream: { start: today, vision, habit: hid, target, deadline },
              milestones: steps.map((label, i) => ({
                id: newId(),
                label,
                done: false,
                due: shiftDate(
                  today,
                  Math.ceil(
                    (((Date.parse(deadline) - Date.parse(today)) / 86400000) *
                      (i + 1)) /
                      steps.length,
                  ),
                ),
              })),
            };
            try {
              await db.transaction(
                "rw",
                [db.goals, db.tasks, db.habits, db.visions],
                async () => {
                  if (!pin)
                    await db.visions.add({
                      id: vision,
                      caption: title,
                      art: 0,
                      order: visions.length,
                      updatedAt,
                    });
                  if (hid)
                    await db.habits.add({
                      id: hid,
                      name: habit,
                      plantType: "fern",
                      days: [0, 1, 2, 3, 4, 5, 6],
                      target: 1,
                      order: await db.habits.count(),
                      archived: 0,
                      createdAt: updatedAt,
                      updatedAt,
                    });
                  await db.goals.add(goal);
                  await refreshTasks(goal);
                },
              );
              form.reset();
              set("");
              warn("");
              form.closest("details")!.open = false;
            } catch {
              warn("Could not save. Please retry.");
            }
          }}
        >
          <label>
            Vision
            <select value={pin} onChange={(e) => set(e.target.value)}>
              <option value="">New board pin</option>
              {visions.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.caption}
                </option>
              ))}
            </select>
          </label>
          <label>
            Dream title
            <input
              name="title"
              required
              defaultValue={visions.find((v) => v.id === pin)?.caption}
              placeholder="Travel to Japan"
            />
          </label>
          <label>
            Target date
            <input
              name="deadline"
              type="date"
              required
              min={today}
              defaultValue={shiftDate(today, 90)}
            />
          </label>
          <label>
            Savings target ({currency}, optional)
            <input name="target" type="number" min="0" step=".01" />
          </label>
          <label>
            Daily habit (optional)
            <input name="habit" placeholder="Practice Japanese" />
          </label>
          <label>
            Milestones · one per line, spaced evenly until your date
            <textarea
              required
              name="steps"
              defaultValue={visions.find((v) => v.id === pin)?.nextStep}
              placeholder={"Renew passport\nBook flights"}
            />
          </label>
          <button className="solid">Create dream</button>
          {error}
        </form>
      </details>
      {goals.map((g) => {
        const d = g.dream!,
          entries = logs.filter((l) => l.goal === g.id && !l.deletedAt),
          saved = entries.reduce((n, l) => n + (l.amount ?? 0), 0);
        const end = new Date(d.deadline + "T12:00"),
          months = Math.max(
            1,
            (end.getFullYear() - now.getFullYear()) * 12 +
              end.getMonth() -
              now.getMonth() +
              1,
          );
        const count = checks.filter(
          (c) => c.habitId === d.habit && c.value > 0 && !c.deletedAt,
        ).length;
        const progress = Math.round(
          (g.progress +
            (d.target ? 100 * Math.min(1, saved / d.target) : 0) +
            (d.habit
              ? 100 *
                Math.min(
                  1,
                  count /
                    Math.max(
                      1,
                      1 +
                        (Date.parse(d.deadline) - Date.parse(d.start)) /
                          86400000,
                    ),
                )
              : 0)) /
            (1 + Number(!!d.target) + Number(!!d.habit)),
        );
        return (
          <section key={g.id} className="card">
            <div className="line">
              <h2>{g.title}</h2>
              <b>{progress}%</b>
            </div>
            <progress max={100} value={progress} />
            <p>
              By {d.deadline} · <Link href="/goals/">Edit milestones</Link> ·{" "}
              <Link href="/board/">Vision board</Link>
            </p>
            {g.milestones?.map((s) => (
              <label key={s.id}>
                <input
                  type="checkbox"
                  checked={s.done}
                  onChange={() => changeStep(g.id, s.id)}
                />{" "}
                {s.label} · {s.due}
              </label>
            ))}
            {d.habit && (
              <Link href="/habits/">Daily habit · {count} days logged →</Link>
            )}
            {d.target > 0 && (
              <>
                <p>
                  {money(saved)} of {money(d.target)} ·{" "}
                  {money(Math.max(0, d.target - saved) / months)} per month
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    await db.activities.add({
                      goal: g.id,
                      id: newId(),
                      date: dayKey(),
                      amount: Number(new FormData(form).get("amount")),
                      updatedAt: Date.now(),
                    });
                    form.reset();
                  }}
                >
                  <label>
                    Set aside from existing funds · no change to income
                    <input
                      type="number"
                      name="amount"
                      min=".01"
                      step=".01"
                      required
                    />
                  </label>
                  <button>Log savings</button>
                </form>
                {entries.map((l) => (
                  <button
                    key={l.id}
                    onClick={() =>
                      db.activities.update(l.id, {
                        deletedAt: Date.now(),
                        updatedAt: Date.now(),
                      })
                    }
                  >
                    Undo {money(l.amount!)} · {l.date}
                  </button>
                ))}
              </>
            )}
          </section>
        );
      })}
    </div>
  );
}
