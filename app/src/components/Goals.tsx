"use client";
import { changeStep as toggle, saveGoal } from "@/db/milestones";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId, type Area, type Goal } from "@/db/db";
import { areas, title, colors } from "@/lib/week";
import { useApp } from "./AppProvider";
import { Icon } from "./Icons";
type Step = NonNullable<Goal["milestones"]>[number];
const percent = (steps: Step[]) =>
  steps.length
    ? Math.round((steps.filter((s) => s.done).length * 100) / steps.length)
    : 0;

export function Goals({ compact = false }: { compact?: boolean }) {
  const { now } = useApp();
  const [year, setYear] = useState(0);
  const [edit, show] = useState<Goal>();
  const [filter, choose] = useState("All");
  const current = year || now?.getFullYear() || 0;
  const records =
    useLiveQuery(() =>
      db.goals
        .orderBy("updatedAt")
        .reverse()
        .filter((g) => !g.deletedAt)
        .toArray(),
    ) ?? [];
  if (!current) return null;
  const visible = records.filter(
    (g) =>
      g.year === current &&
      (filter === "All" ||
        (filter === "Finished" ? g.progress === 100 : g.progress < 100)),
  );
  function create() {
    show({
      id: "",
      title: "",
      year: current,
      progress: 0,
      updatedAt: 0,
      area: "mind",
      milestones: [],
    });
  }
  return (
    <section className={compact ? "goal-summary card" : "goal-page"}>
      <header className="track-row">
        {compact ? (
          <Link className="font-serif text-2xl" href="/goals/">
            Goals ↗
          </Link>
        ) : (
          <h1>Goals</h1>
        )}
        <button className="plan-primary" onClick={create}>
          ＋ New goal
        </button>
      </header>
      {!compact && (
        <div className="track-row goal-tools">
          <div className="month-switch track-row">
            <button
              aria-label="Previous year"
              onClick={() => setYear(current - 1)}
            >
              ‹
            </button>
            <strong>{current}</strong>
            <button aria-label="Next year" onClick={() => setYear(current + 1)}>
              ›
            </button>
          </div>
          <div className="month-switch track-row">
            {["All", "In progress", "Finished"].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => choose(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
      )}
      {!visible.length && (
        <p className="label py-4">
          {filter === "All"
            ? "Choose a goal for " + current + " and break it into small steps."
            : "No goals in this view."}
        </p>
      )}
      <div className="goal-grid">
        {visible.slice(0, compact ? 2 : undefined).map((g) => {
          const tint = colors[g.area ?? "mind"];
          const steps = g.milestones ?? [];
          return (
            <article
              key={g.id}
              className="card goal-item"
              style={{
                background:
                  "linear-gradient(125deg," +
                  tint +
                  "30,transparent 90%),var(--card)",
              }}
            >
              <button className="goal-heading" onClick={() => show(g)}>
                <i style={{ background: tint + "45" }}>
                  <Icon name="goal" />
                </i>
                <span>
                  <small>
                    {title(g.area ?? "mind")} · {g.year}
                  </small>
                  <b>{g.title}</b>
                </span>
                <svg viewBox="0 0 60 60" width="58" height="58">
                  <circle
                    cx="30"
                    cy="30"
                    r="25"
                    fill="none"
                    stroke="var(--line)"
                    strokeWidth="5"
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r="25"
                    fill="none"
                    stroke={tint}
                    pathLength="100"
                    strokeDasharray={g.progress + " 100"}
                    transform="rotate(-90 30 30)"
                    strokeWidth="5"
                    strokeLinecap="round"
                  />
                  <text
                    x="30"
                    y="34"
                    fill="currentColor"
                    fontSize="12"
                    textAnchor="middle"
                  >
                    {g.progress}%
                  </text>
                </svg>
              </button>
              <div className="meter">
                <i style={{ width: g.progress + "%", background: tint }} />
              </div>
              <div className="track-row label my-3">
                <span>
                  {steps.filter((s) => s.done).length} of {steps.length} steps
                </span>
                <button onClick={() => show(g)}>Edit goal</button>
              </div>
              {steps
                .filter((s) => !compact || !s.done)
                .slice(0, compact ? 2 : undefined)
                .map((s) => (
                  <div key={s.id}>
<label>
<input type="checkbox" checked={s.done} onChange={()=>toggle(g.id,s.id)}/>
<span>{s.label}</span>
</label>
{s.due&&<Link className="block pl-6 text-xs text-accent pb-2" href="/calendar/" onClick={()=>sessionStorage.setItem("week-focus",JSON.stringify({date:s.due,clock:"09:00"}))}>{new Date(s.due+"T12:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"})} · Calendar ↗</Link>}
</div>
                ))}
              {g.progress === 100 && (
                <span className="text-sm">✦ Goal reached</span>
              )}
            </article>
          );
        })}
      </div>
      {edit && <GoalEditor goal={edit} close={() => show(undefined)} />}
    </section>
  );
}

function GoalEditor({ goal, close }: { goal: Goal; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [remove, confirm] = useState(false);
  const [error, setError] = useState("");
  const [steps, setSteps] = useState<Step[]>(
    goal.milestones?.length
      ? goal.milestones
      : [{ id: "", label: goal.nextStep ?? "", done: false }],
  );
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog className="card planner-dialog" ref={ref} onCancel={close}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const milestones = steps
            .filter((s) => s.label.trim())
            .map((s) => ({ ...s, id: s.id || newId(), label: s.label.trim() }));
          if (!milestones.length)
            return setError("Give your goal a first step.");
          try {
            await saveGoal(
              {
                ...goal,
                id: goal.id || newId(),
                title: String(f.get("title")).trim(),
                area: f.get("area") as Area,
                milestones,
                progress: percent(milestones),
                updatedAt: Date.now(),
              },
              goal.updatedAt,
            );
            close();
          } catch {
            setError("Could not save. If this goal changed, reopen it.");
          }
        }}
      >
        <div className="track-row">
          <h2 className="font-serif text-2xl">
            {goal.id ? "Edit goal" : "New goal"} · {goal.year}
          </h2>
          <button type="button" onClick={close}>
            Cancel
          </button>
        </div>
        <label>
          Goal
          <input
            required
            name="title"
            maxLength={100}
            pattern=".*\S.*"
            defaultValue={goal.title}
            placeholder="Walk a coastal trail"
          />
        </label>
        <label>
          Life area
          <select name="area" defaultValue={goal.area}>
            {areas.map((a) => (
              <option key={a} value={a}>
                {title(a)}
              </option>
            ))}
          </select>
        </label>
        <div className="track-row">
          <b>Milestones</b>
          <button
            type="button"
            onClick={() =>
              setSteps([...steps, { id: newId(), label: "", done: false }])
            }
          >
            ＋ Add step
          </button>
        </div>
        <p className="text-muted text-sm">
          Add a date to create a calendar to-do. Clear the date to unlink it.
          Completing either updates both.
        </p>
        {steps.map((s, i) => (
          <div className="flex gap-2 items-start" key={s.id}>
            <div className="grid gap-1 flex-1 min-w-0">
              <input
                aria-label={"Step " + (i + 1)}
                value={s.label}
                placeholder="One small action"
                onChange={(e) =>
                  setSteps(
                    steps.map((v) =>
                      v === s ? { ...s, label: e.target.value } : v,
                    ),
                  )
                }
              />
              <input
                type="date"
                aria-label={"Due date for step " + (i + 1)}
                value={s.due ?? ""}
                onChange={(e) =>
                  setSteps(
                    steps.map((v) =>
                      v === s ? { ...s, due: e.target.value || undefined } : v,
                    ),
                  )
                }
              />
            </div>
            <button
              type="button"
              aria-label={"Remove step " + (i + 1)}
              onClick={() => setSteps(steps.filter((v) => v !== s))}
            >
              ✕
            </button>
          </div>
        ))}
        {error && <p role="alert">{error}</p>}
        <div className="track-row">
          {goal.id && (
            <button
              type="button"
              onClick={async () => {
                if (!remove) return confirm(true);
                try {
                  await saveGoal(
                    { ...goal, deletedAt: Date.now(), updatedAt: Date.now() },
                    goal.updatedAt,
                  );
                } catch {
                  setError("Reopen this goal and try again.");
                  return;
                }
                close();
              }}
            >
              {remove ? "Confirm removal" : "Remove"}
            </button>
          )}
          <button className="plan-primary">Save goal</button>
        </div>
      </form>
    </dialog>
  );
}
