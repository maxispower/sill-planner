"use client";
import { areas, title as areaName } from "@/lib/week";
import type { Area } from "@/db/db";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";

import { openQuick } from "./QuickAdd";

export const fmt = (n: number) =>
  new Date(n).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
import { completeTask as toggle } from "@/db/milestones";
export function Tasks({
  date,
  compact = false,
}: {
  date: string;
  compact?: boolean;
}) {
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const list = tasks
    .filter(
      (t) => !t.deletedAt && (!compact || !t.done) && (!t.due || t.due <= date),
    )
    .sort(
      (a, b) => a.done - b.done || (a.due ?? "z").localeCompare(b.due ?? "z"),
    );
  return (
    <section className="card p-5">
      <div className="flex justify-between items-center">
        <h2 className="font-serif text-xl">To-dos</h2>
        <button onClick={openQuick} aria-label="Add to-do" className="text-xl">
          ＋
        </button>
      </div>
      {!list.length && <p className="label mt-2">Your list is clear.</p>}
      {(compact ? list.slice(0, 4) : list).map((t) => (
        <div
          key={t.id}
          className="flex items-center gap-3 py-2 text-sm wrap-anywhere"
        >
          <input
            type="checkbox"
            id={"task-" + t.id}
            aria-label={"Complete " + t.title}
            checked={!!t.done}
            onChange={() => toggle(t)}
          />
          <label
            htmlFor={"task-" + t.id}
            className={t.done ? "line-through text-muted" : ""}
          >
            {t.title}
          </label>
          {t.due && (
            <small className="ml-auto whitespace-nowrap">
              {new Date(t.due + "T00:00").toLocaleDateString()}
            </small>
          )}
          {t.milestoneId ? (
            <Link href="/goals/" className="text-xs text-accent">
              Goal ↗
            </Link>
          ) : (
            !compact && (
              <select
                className="ml-auto bg-soft p-1 rounded-lg text-xs"
                aria-label={"Area for " + t.title}
                value={t.area ?? ""}
                onChange={(e) =>
                  db.tasks.update(t.id, {
                    area: (e.target.value as Area) || undefined,
                    updatedAt: Date.now(),
                  })
                }
              >
                <option value="">Area</option>
                {areas.map((a) => (
                  <option value={a} key={a}>
                    {areaName(a)}
                  </option>
                ))}
              </select>
            )
          )}
        </div>
      ))}
    </section>
  );
}
export function Agenda({ date }: { date: string }) {
  const events =
    useLiveQuery(async () => {
      if (!date) return [];
      const start = new Date(date + "T00:00");
      const end = new Date(start);
      end.setDate(end.getDate() + 1);
      return db.events
        .where("start")
        .below(+end)
        .filter((e) => !e.deletedAt && e.end > +start)
        .sortBy("start");
    }, [date]) ?? [];
  return (
    <div className="grid md:grid-cols-2 gap-5">
      <section className="card p-5">
        <div className="flex justify-between items-center">
          <h2 className="font-serif text-xl">Today’s plans</h2>
          <Link className="label" href="/calendar/">
            View week →
          </Link>
        </div>
        {!events.length && (
          <button className="label mt-2" onClick={openQuick}>
            Nothing scheduled. Add a plan
          </button>
        )}
        {events.map((e) => (
          <Link
            key={e.id}
            href="/calendar/"
            className="flex gap-3 text-sm mt-3"
          >
            <span className="text-muted min-w-20">
              {e.allDay ? "All day" : fmt(e.start)}
            </span>
            <span className="wrap-anywhere">{e.title}</span>
          </Link>
        ))}
      </section>
      <Tasks date={date} compact />
    </div>
  );
}
