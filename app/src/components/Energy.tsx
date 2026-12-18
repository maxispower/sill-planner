"use client";
import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { completeTask } from "@/db/milestones";
import Link from "next/link";
const modes = ["Exhausted", "Normal", "Motivated", "Overwhelmed"];
const tips = [
  "One essential, then a rest",
  "Work in pairs with a break between",
  "Start with the hardest task",
  "Take just one small step",
];
export function Energy({ date }: { date: string }) {
  const [mode, set] = useState<number | null>(null),
    [selected, pick] = useState<string[]>([]);
  const id = "plan:" + date;
  const saved = useLiveQuery(() => db.activities.get(id), [id]);
  const tasks =
    useLiveQuery(() => db.tasks.toArray(), [])?.filter((t) => !t.deletedAt) ??
    [];
  const active = mode ?? saved?.energy;
  const choices = tasks
    .filter((t) => !t.done && (!t.due || t.due <= date) && t.list !== "someday")
    .sort((a, b) => (a.due ?? "z").localeCompare(b.due ?? "z"));
  return (
    <section className="world card energy">
      <div className="line">
        <h2>How’s your energy?</h2>
        <Link href="/room/?focus=1">Focus mode ↗</Link>
      </div>
      <div className="line">
        {modes.map((m, i) => (
          <button
            key={m}
            aria-pressed={active === i}
            onClick={() => {
              set(i);
              pick(choices.slice(0, [1, 3, 5, 1][i]).map((t) => t.id));
            }}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path
                d={
                  [
                    "M20 15A9 9 0 0 1 9 4Q8 16 20 15ZM16 3v5m-2.5-2.5h5",
                    "M3 17h18M6 14a6 6 0 0 1 12 0M12 2v3M3 6l2 2m14 0 2-2M7 21h10",
                    "M14 2 4 14h7l-1 8 10-13h-7Z",
                    "M2 9h12a3 3 0 1 0-3-3M3 13h16a2 2 0 1 0-2-2M6 17h7a2 2 0 1 1-2 2",
                  ][i]
                }
              />
            </svg>
            {m}
          </button>
        ))}
      </div>
      {active != null && (
        <>
          <p>
            {tips[active]} ·{" "}
            {mode === null ? "Today’s priorities" : "Choose tasks in order"}
          </p>
          {(mode === null ? (saved?.picks ?? []) : selected).map((key, i) => {
            const duration = [10, 25, 45, 5][active];
            const offset = i * duration + Math.floor(i / 2) * 5;
            const t = tasks.find((t) => t.id === key);
            return (
              t && (
                <div className="line" key={key}>
                  <label>
                    <input
                      type="checkbox"
                      checked={mode === null ? !!t.done : true}
                      onChange={() =>
                        mode === null
                          ? completeTask(t)
                          : pick(selected.filter((x) => x !== key))
                      }
                    />{" "}
                    {t.title} � {offset}�{offset + duration} min
                  </label>
                  <Link
                    href={
                      "/room/?focus=" +
                      encodeURIComponent(key) +
                      "&minutes=" +
                      duration
                    }
                  >
                    Focus →
                  </Link>
                </div>
              )
            );
          })}
          {mode !== null && (
            <>
              {choices
                .filter((t) => !selected.includes(t.id))
                .map((t) => (
                  <button key={t.id} onClick={() => pick([...selected, t.id])}>
                    + {t.title}
                  </button>
                ))}
              {selected.length > 0 ? (
                <button
                  className="solid"
                  onClick={async () => {
                    await db.activities.put({
                      id,
                      date,
                      energy: mode,
                      picks: selected,
                      updatedAt: Date.now(),
                    });
                    set(null);
                  }}
                >
                  Use this plan
                </button>
              ) : (
                <Link href="/calendar/">Add tasks in Plan →</Link>
              )}
              <button onClick={() => set(null)}>Cancel</button>
            </>
          )}
        </>
      )}
    </section>
  );
}
