"use client";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useRef, useState } from "react";
import { db, newId, type Reset, type Area } from "@/db/db";
import { useApp } from "./AppProvider";
import { Rings, useWeek, WeekPicker } from "./Balance";
import { areas, title, range, weekOf, shiftDate } from "@/lib/week";
import { plantSVG } from "@/lib/art";
import { Svg } from "./Svg";
import "./weekly.css";

const steps = ["Look back", "Let go", "Set intentions", "Review"];
const lines = (value: string) =>
  Array.from(
    new Set(
      value
        .split("\n")
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  );
export function ResetCard() {
  const { now, settings, palette } = useApp();
  const start = now ? weekOf(now, settings.weekStart) : "";
  const saved = useLiveQuery(
    () => db.resets.where({ weekStart: start }).first(),
    [start],
  );
  if (!start) return null;
  return (
    <section className="card week-panel reset-invite">
      <div className="weekly-head">
        <h2>Sunday reset</h2>
        <small>{saved?.finishedAt ? "Complete" : "4 steps · 10 min"}</small>
      </div>
      <Svg
        className="art"
        html={plantSVG(
          "tulip",
          saved?.finishedAt ? 5 : (saved?.step ?? 0) + 1,
          palette,
        )}
      />
      <p>
        {saved?.finishedAt
          ? saved.nextWeek || "Your week is wrapped up."
          : "What would you like to carry into next week?"}
      </p>
      <Link className="plan-primary" href="/reset/">
        {saved?.finishedAt
          ? "Review my week"
          : saved
            ? "Continue reset"
            : "Start reset"}{" "}
        →
      </Link>
    </section>
  );
}
export function SundayReset() {
  const week = useWeek();
  const all = useLiveQuery(() =>
    db.resets.orderBy("weekStart").reverse().toArray(),
  );
  const { start, data, pick } = week;
  if (!data || !all) return null;
  const current = all.find((r) => r.weekStart === start);
  return (
    <div className="weekly-page">
      <header className="weekly-head">
        <h1>Sunday reset</h1>
        <WeekPicker week={week} />
      </header>
      <div className="weekly-columns reset-columns">
        <Review
          key={start}
          start={start}
          initial={current}
          open={data.open.map((t) => t.title)}
          suggestion={
            data.rings.slice().sort((a, b) => a.fraction - b.fraction)[0].area
          }
        />
        <aside className="space-y-5">
          <section className="card week-panel">
            <div className="weekly-head">
              <h2>This week</h2>
              <span>{data.activities.length} activities</span>
            </div>
            <Rings data={data} />
            <div className="weekly-head label">
              {["Habit", "To-do", "Event"].map((k) => (
                <span key={k}>
                  {data.activities.filter((a) => a.kind === k).length}{" "}
                  {k.toLowerCase()}s
                </span>
              ))}
            </div>
          </section>
          <section className="card week-panel">
            <h2>Past resets</h2>
            {!all.some((r) => r.weekStart !== start) && (
              <p className="label mt-3">
                Your weekly reflections will appear here.
              </p>
            )}
            {all
              .filter((r) => r.weekStart !== start)
              .map((r) => (
                <button
                  className="reset-history"
                  key={r.id}
                  onClick={() => pick(r.weekStart)}
                >
                  {range(r.weekStart)}
                  <small>{r.finishedAt ? "Complete" : "Draft"}</small>
                </button>
              ))}
          </section>
        </aside>
      </div>
    </div>
  );
}
function Review({
  start,
  initial,
  open,
  suggestion,
}: {
  start: string;
  initial?: Reset;
  open: string[];
  suggestion: Area;
}) {
  const [record, setRecord] = useState<Reset>(
    initial ?? {
      id: "",
      updatedAt: 0,
      weekStart: start,
      wentWell: "",
      canWait: "",
      nextWeek: "",
      step: 0,
    },
  );
  const [done, finish] = useState(!!initial?.finishedAt);
  const [status, show] = useState(initial ? "Saved" : "");
  const [busy, setBusy] = useState(false);
  const [addTasks, setAdd] = useState(false);
  const last = useRef(0);
  const step = record.step ?? 0;
  const next = shiftDate(start, 7);
  const candidates = lines(record.nextWeek).filter(
    (t) => !Object.hasOwn(record.taskIds ?? {}, t),
  );
  async function save(patch: Partial<Reset>, complete = false) {
    const updated = { ...record, ...patch };
    const seq = ++last.current;
    setRecord(updated);
    show("Saving…");
    if (complete) setBusy(true);
    try {
      const result = await db.transaction(
        "rw",
        db.resets,
        db.tasks,
        async () => {
          const old = await db.resets.where({ weekStart: start }).first();
          const ids = new Map(Object.entries(old?.taskIds ?? {}));
          if (complete && addTasks)
            for (const t of candidates) {
              if (ids.has(t)) continue;
              const id = newId();
              ids.set(t, id);
              await db.tasks.add({
                id,
                title: t,
                due: next,
                area: updated.focus,
                list: "inbox",
                done: 0,
                updatedAt: Date.now(),
              });
            }
          const row = {
            ...updated,
            updatedAt: Date.now(),
            id: old?.id ?? newId(),
            taskIds: Object.fromEntries(ids),
            finishedAt: complete ? Date.now() : undefined,
          };
          await db.resets.put(row);
          return row;
        },
      );
      if (seq === last.current) {
        setRecord(result);
        show("Saved");
        if (complete) finish(true);
      }
    } catch {
      if (seq === last.current) show("Could not save. Please retry.");
    } finally {
      if (complete) setBusy(false);
    }
  }
  return (
    <section className="card week-panel reset-review">
      {!done && (
        <div className="reset-steps">
          {steps.map((s, i) => (
            <button
              key={s}
              aria-current={i === step ? "step" : undefined}
              onClick={() => save({ step: i })}
              disabled={busy}
            >
              {i + 1}. {s}
            </button>
          ))}
        </div>
      )}
      <div className="weekly-head label">
        <span>
          {done
            ? "✓ Reset complete"
            : "Step " + (step + 1) + " of 4 · About 10 minutes total"}
        </span>
        <span role="status">{status}</span>
      </div>
      {done || step === 3 ? (
        <>
          <h2>{done ? "Your week in review" : "Ready for next week?"}</h2>
          {[
            ["What went well", record.wentWell],
            ["What can wait", record.canWait],
            ["Next week", record.nextWeek],
          ].map(([label, value]) => (
            <div className="review-line" key={label}>
              <b>{label}</b>
              <p>{value || "Left open"}</p>
            </div>
          ))}
          {record.focus && <p>Focus · {title(record.focus)}</p>}
          {!done && candidates.length > 0 && (
            <label className="block my-5">
              <input
                type="checkbox"
                checked={addTasks}
                onChange={(e) => setAdd(e.target.checked)}
              />{" "}
              Add {candidates.length} new to-do
              {candidates.length === 1 ? "" : "s"} for {next}
            </label>
          )}
          {Object.keys(record.taskIds ?? {}).length > 0 && (
            <p className="label mt-4">
              Previously added to-dos stay on your calendar when you edit this
              review.
            </p>
          )}
        </>
      ) : step === 0 ? (
        <>
          <h2>What went well?</h2>
          <p>Think of one moment you’d like to remember, however small.</p>
          <textarea
            aria-label="What went well"
            placeholder="This week I…"
            value={record.wentWell}
            onChange={(e) => save({ wentWell: e.target.value })}
          />
        </>
      ) : step === 1 ? (
        <>
          <h2>What can wait?</h2>
          <p>Give yourself permission to leave something for later.</p>
          <textarea
            aria-label="What can wait"
            value={record.canWait}
            onChange={(e) => save({ canWait: e.target.value })}
          />
          {open.length > 0 && (
            <details>
              <summary>Open to-dos · {open.length}</summary>
              <p className="label my-2">
                Select a task to copy its title into your reflection. Its due
                date stays the same.
              </p>
              {open.map((t, i) => (
                <button
                  className="reset-history"
                  key={i}
                  onClick={() =>
                    save({
                      canWait: [record.canWait, t].filter(Boolean).join("\n"),
                    })
                  }
                >
                  ＋ {t}
                </button>
              ))}
            </details>
          )}
        </>
      ) : (
        <>
          <h2>What comes next?</h2>
          <p>
            Choose a focus for {range(next)} and write one small action per
            line.
          </p>
          <label>
            Life area
            <select
              value={record.focus ?? ""}
              onChange={(e) =>
                save({ focus: (e.target.value as Area) || undefined })
              }
            >
              <option value="">Choose a focus</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {title(a)}
                </option>
              ))}
            </select>
          </label>
          <button className="label" onClick={() => save({ focus: suggestion })}>
            Try {title(suggestion)} · one of your quieter areas
          </button>
          <textarea
            aria-label="Next week"
            placeholder="One action per line"
            value={record.nextWeek}
            onChange={(e) => save({ nextWeek: e.target.value })}
          />
        </>
      )}
      <div className="weekly-head mt-6">
        {done ? (
          <>
            <button
              onClick={() => {
                finish(false);
                setAdd(false);
                setRecord({ ...record, step: 0 });
              }}
            >
              Edit review
            </button>
            <Link
              className="plan-primary"
              href="/calendar/"
              onClick={() =>
                sessionStorage.setItem(
                  "week-focus",
                  JSON.stringify({ date: next, clock: "09:00" }),
                )
              }
            >
              Open calendar →
            </Link>
          </>
        ) : (
          <>
            <button
              disabled={step === 0 || busy}
              onClick={() => save({ step: step - 1 })}
            >
              Back
            </button>
            <button
              className="plan-primary"
              disabled={busy}
              onClick={() =>
                step === 3 ? save({}, true) : save({ step: step + 1 })
              }
            >
              {step === 3 ? "Finish reset" : "Continue →"}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
