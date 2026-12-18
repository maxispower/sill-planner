"use client";
import { useEffect, useState, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { db, saveSettings, type Area } from "@/db/db";
import { useApp } from "./AppProvider";
import {
  areas,
  colors,
  title,
  range,
  weekOf,
  weekly,
  shiftDate,
  type Goals,
} from "@/lib/week";
import "./weekly.css";

export function useWeek() {
  const { now, settings, ready } = useApp();
  const current = now && ready ? weekOf(now, settings.weekStart) : "";
  const [picked, pick] = useState("");
  const start = picked || current;
  const data = useLiveQuery(async () => {
    if (!start) return;
    const [habits, checks, tasks, events] = await Promise.all([
      db.habits.toArray(),
      db.checkins
        .where("date")
        .between(shiftDate(start, -7), shiftDate(start, 7), true, false)
        .toArray(),
      db.tasks.toArray(),
      db.events.toArray(),
    ]);
    const stamp = new Date();
    const get = (s: string) =>
      weekly(s, stamp, settings.goals ?? {}, habits, checks, tasks, events);
    return {
      start,
      ...get(start),
      previous: get(shiftDate(start, -7)),
      open: tasks.filter(
        (t) =>
          !t.done && !t.deletedAt && (!t.due || t.due < shiftDate(start, 7)),
      ),
    };
  }, [start, now, settings.goals]);
  return {
    current,
    start,
    pick,
    data: data?.start === start ? data : undefined,
    settings,
  };
}
type Week = ReturnType<typeof useWeek>;
type Stats = NonNullable<Week["data"]>;
export function WeekPicker({ week }: { week: Week }) {
  const { start, current, pick } = week;
  return (
    <div className="week-picker">
      <button
        aria-label="Previous week"
        onClick={() => pick(shiftDate(start, -7))}
      >
        ‹
      </button>
      <button title="This week" onClick={() => pick("")}>
        {range(start)}
      </button>
      <button
        disabled={start >= current}
        aria-label="Next week"
        onClick={() => pick(shiftDate(start, 7))}
      >
        ›
      </button>
    </div>
  );
}

export function Rings({
  data,
  onPick,
  active,
}: {
  data: Stats;
  onPick?: (a: Area) => void;
  active?: Area;
}) {
  return (
    <div className="rings-layout">
      <svg
        viewBox="0 0 260 260"
        role="img"
        aria-label={data.score + " percent of weekly goals"}
      >
        {data.rings.map(({ area, fraction }, i) => (
          <g
            key={area}
            transform="rotate(-90 130 130)"
            fill="none"
            strokeWidth="10"
            opacity={!active || active === area ? 1 : 0.28}
          >
            <circle
              cx="130"
              cy="130"
              r={121 - i * 13}
              stroke={colors[area]}
              opacity=".19"
            />
            {fraction > 0 && (
              <circle
                cx="130"
                cy="130"
                r={121 - i * 13}
                stroke={colors[area]}
                strokeLinecap="round"
                pathLength="100"
                strokeDasharray={fraction * 100 + " 100"}
                className="balance-arc"
              />
            )}
          </g>
        ))}
        <text
          x="130"
          y="132"
          textAnchor="middle"
          fontFamily="Georgia"
          fontSize="31"
          fill="currentColor"
        >
          {data.score}%
        </text>
        <text
          x="130"
          y="150"
          textAnchor="middle"
          fontSize="11"
          fill="currentColor"
        >
          of goals
        </text>
      </svg>
      <div>
        {data.rings.map(({ area, count, goal }) => (
          <button
            disabled={!onPick}
            key={area}
            aria-pressed={active === area}
            onClick={() => onPick?.(area)}
          >
            <i style={{ background: colors[area] }} />
            {title(area)}
            <small>
              {count} / {goal}
            </small>
          </button>
        ))}
      </div>
    </div>
  );
}
export function LifeBalance({ compact = false }: { compact?: boolean }) {
  const week = useWeek();
  const { data, start, settings } = week;
  const [active, choose] = useState<Area>();
  const [open, edit] = useState(false);
  if (!data) return null;
  const activities = data.activities.filter(
    (a) => !active || a.area === active,
  );
  const diff = data.score - data.previous.score;
  const summary = (
    <section className="card week-panel">
      <div className="weekly-head">
        <Link className="font-serif text-2xl" href="/balance/">
          Life balance ↗
        </Link>
        <button onClick={() => edit(true)}>Edit goals</button>
      </div>
      <Rings
        data={data}
        active={active}
        onPick={
          compact ? undefined : (a) => choose(a === active ? undefined : a)
        }
      />
      <div className="weekly-head label">
        <span>{range(start)}</span>
        <span>
          {diff > 0 ? "+" : ""}
          {diff} pts vs prior week
        </span>
      </div>
    </section>
  );
  const modal = open && (
    <Targets goals={settings.goals ?? {}} close={() => edit(false)} />
  );
  if (compact)
    return (
      <>
        {summary}
        {modal}
      </>
    );
  return (
    <div className="weekly-page">
      <header className="weekly-head">
        <h1>Life balance</h1>
        <WeekPicker week={week} />
      </header>
      <div className="weekly-columns">
        {summary}
        <section className="card week-panel">
          <h2>Activity by area</h2>
          <p className="label mt-2">
            Each completed habit or to-do and each calendar event that ended
            counts once. Each area contributes equally, up to its goal.
            Unassigned items stay out of the score.
          </p>
          <div className="compare-bars">
            {data.rings.map(({ area, count }, i) => (
              <button
                key={area}
                onClick={() => choose(active === area ? undefined : area)}
              >
                <span>{title(area)}</span>
                <div>
                  {[data.previous.rings[i].count, count].map((value, j) => (
                    <i
                      key={j}
                      style={{
                        width:
                          (100 * value) /
                            Math.max(1, count, data.previous.rings[i].count) +
                          "%",
                        background: colors[area],
                      }}
                    />
                  ))}
                </div>
                <small>
                  {data.previous.rings[i].count} → {count}
                </small>
              </button>
            ))}
          </div>
          <p className="label">Prior week → selected week</p>
        </section>
      </div>
      <section className="card week-panel">
        <div className="weekly-head">
          <h2>
            {active ? title(active) : "All activity"} · {activities.length}
          </h2>
          {active && (
            <button onClick={() => choose(undefined)}>Show all</button>
          )}
        </div>
        {!activities.length && (
          <p className="label mt-3">
            Choose a life area when adding a habit, event or to-do to see it
            here.
          </p>
        )}
        {activities.map((a, i) => (
          <div key={i} className="activity-line">
            <i
              style={{ background: a.area ? colors[a.area] : "var(--muted)" }}
            />
            <span>
              {a.title}
              <small>
                {a.kind} · {a.area ? title(a.area) : "Unassigned"}
              </small>
            </span>
            <small>{a.date}</small>
          </div>
        ))}
      </section>
      {modal}
    </div>
  );
}
function Targets({ goals, close }: { goals: Goals; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} className="card planner-dialog">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          try {
            await saveSettings({
              goals: Object.fromEntries(
                areas.map((a) => [a, Number(f.get(a))]),
              ),
            });
            close();
          } catch {
            setError(true);
          }
        }}
      >
        <h2 className="font-serif text-2xl">Weekly goals</h2>
        <p>
          Choose how many activities to aim for each week. These goals also
          apply to past weeks.
        </p>
        <div className="capture-row">
          {areas.map((a) => (
            <label key={a}>
              {title(a)}
              <input
                name={a}
                required
                type="number"
                min="1"
                max="100"
                defaultValue={goals[a] ?? 3}
              />
            </label>
          ))}
        </div>
        {error && <p role="alert">Could not save these goals.</p>}
        <div className="weekly-head">
          <button type="button" onClick={close}>
            Cancel
          </button>
          <button className="plan-primary">Save goals</button>
        </div>
      </form>
    </dialog>
  );
}
