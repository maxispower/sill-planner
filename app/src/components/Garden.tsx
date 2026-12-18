"use client";
import { play } from "@/lib/sound";
import { useRef, useState, useSyncExternalStore } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId, type Habit, type Area } from "@/db/db";
import { growth } from "@/lib/growth";
import { dayKey } from "@/lib/clock";
import { plantSVG, STAGES, type PlantType } from "@/lib/art";
import Link from "next/link";
import { colors } from "@/lib/week";
import { Svg } from "./Svg";
import { useApp } from "./AppProvider";

export function useGarden() {
  const { now } = useApp();
  const today = now ? dayKey(now) : "";
  const rows = useLiveQuery(async () => {
    if (!today) return [];
    const habits = await db.habits.orderBy("order").toArray();
    const history = new Map<string, Map<string, number>>();
    for (const c of await db.checkins.toArray()) {
      if (c.deletedAt) continue;
      if (!history.has(c.habitId)) history.set(c.habitId, new Map());
      history.get(c.habitId)!.set(c.date, c.value);
    }
    return habits
      .filter((h) => !h.deletedAt)
      .map((h) => {
        const counts = history.get(h.id) ?? new Map<string, number>();
        const value = counts.get(today) ?? 0;
        return {
          h,
          value,
          done: value >= h.target,
          due: h.days.includes(new Date(today).getUTCDay()),
          ...growth(h, today, counts),
        };
      });
  }, [today]);
  const active = rows?.filter((r) => !r.h.archived) ?? [];
  const due = active.filter((r) => r.due);
  return { rows, active, due, today, total: due.filter((r) => r.done).length };
}

async function check(h: Habit, date: string, delta: number) {
  if (delta > 0) play("pop");
  await db.transaction("rw", db.checkins, async () => {
    const old = await db.checkins
      .where("[habitId+date]")
      .equals([h.id, date])
      .first();
    const value = Math.max(0, Math.min(h.target, (old?.value ?? 0) + delta));
    await db.checkins.put({
      id: old?.id ?? newId(),
      habitId: h.id,
      date,
      value,
      updatedAt: Date.now(),
    });
  });
}

const primary = "rounded-full bg-accent text-bg px-4 py-2 text-sm font-medium";
const field = "block w-full bg-soft rounded-xl p-3 mt-1 text-ink";
const week = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function Editor({
  habit,
  preset,
  label = "+ New habit",
}: {
  habit?: Habit;
  preset?: { name: string; plant: PlantType; area: Area };
  label?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const { palette } = useApp();
  const [days, setDays] = useState(habit?.days ?? [0, 1, 2, 3, 4, 5, 6]);
  const [error, setError] = useState("");
  return (
    <>
      <button
        className={
          preset ? "plant-suggestion" : habit ? "label underline" : primary
        }
        style={
          preset
            ? {
                background:
                  "color-mix(in srgb," +
                  colors[preset.area] +
                  " 19%,var(--card))",
              }
            : undefined
        }
        onClick={() => {
          dialog.current?.querySelector("form")?.reset();
          setDays(habit?.days ?? [0, 1, 2, 3, 4, 5, 6]);
          setError("");
          dialog.current?.showModal();
        }}
      >
        {preset && (
          <Svg className="art" html={plantSVG(preset.plant, 5, palette)} />
        )}
        {label}
      </button>
      <dialog
        ref={dialog}
        className="card m-auto w-[min(420px,94vw)] text-ink backdrop:bg-black/40"
      >
        <form
          className="p-6 space-y-4 text-sm"
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const name = String(data.get("name")).trim();
            if (!name || !days.length)
              return setError("Add a name and pick at least one day.");
            const time = Date.now();
            try {
              await db.habits.put({
                ...habit,
                id: habit?.id ?? newId(),
                name,
                days,
                order: habit?.order ?? time,
                createdAt: habit?.createdAt ?? time,
                updatedAt: time,
                archived: 0,
                area: data.get("area") as Area,
                target: Number(data.get("target")),
                plantType: data.get("plant") as PlantType,
              });
              dialog.current?.close();
            } catch {
              setError("Could not save this habit. Please try again.");
            }
          }}
        >
          <h2 className="font-serif text-2xl">
            {habit ? "Edit habit" : "Plant a habit"}
          </h2>
          <label className="block">
            Habit name
            <input
              name="name"
              required
              maxLength={48}
              defaultValue={habit?.name ?? preset?.name}
              placeholder="Read before bed"
              className={field}
            />
          </label>
          <fieldset className="flex gap-2">
            <legend>Choose a plant</legend>
            {(["tulip", "fern", "cactus"] as const).map((p) => (
              <label
                key={p}
                className="flex-1 rounded-xl text-center capitalize has-checked:bg-soft p-2 cursor-pointer"
              >
                <Svg html={plantSVG(p, 5, palette)} className="art h-16" />
                <input
                  type="radio"
                  name="plant"
                  value={p}
                  defaultChecked={
                    (habit?.plantType ?? preset?.plant ?? "tulip") === p
                  }
                />{" "}
                {p}
              </label>
            ))}
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <label>
              Area
              <select
                name="area"
                defaultValue={habit?.area ?? preset?.area}
                className={field}
              >
                {["body", "mind", "home", "work", "people", "money"].map(
                  (a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ),
                )}
              </select>
            </label>
            <label>
              Daily target
              <input
                name="target"
                type="number"
                required
                min={1}
                max={999}
                defaultValue={habit?.target ?? 1}
                className={field}
              />
            </label>
          </div>
          <fieldset className="flex gap-1">
            <legend className="mb-2">Repeat on</legend>
            {week.map((d, i) => (
              <button
                key={d}
                type="button"
                aria-pressed={days.includes(i)}
                className="flex-1 rounded-xl py-3 text-xs bg-soft aria-pressed:bg-accent aria-pressed:text-bg"
                onClick={() =>
                  setDays(
                    days.includes(i)
                      ? days.filter((n) => n !== i)
                      : [...days, i],
                  )
                }
              >
                {d}
              </button>
            ))}
          </fieldset>
          {habit && (
            <p className="label">
              Changing days or target recalculates past streaks.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="flex justify-between">
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
            <button className={primary}>Save habit</button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function Garden({
  garden,
  manage = false,
}: {
  garden: ReturnType<typeof useGarden>;
  manage?: boolean;
}) {
  const { palette } = useApp();
  const { rows, active, due, total, today } = garden;
  const list = manage ? active : due;
  async function swap(a: Habit, b: Habit) {
    await db.transaction("rw", db.habits, async () => {
      await db.habits.update(a.id, { order: b.order, updatedAt: Date.now() });
      await db.habits.update(b.id, { order: a.order, updatedAt: Date.now() });
    });
  }
  return (
    <section className="card p-5 garden-panel">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h2 className="font-serif text-2xl">
            {manage ? "My plants" : "Habits"}
          </h2>
          <p className="label">
            {total} of {due.length} watered today
          </p>
        </div>
        <div className="flex gap-3 items-center">
          {!manage && (
            <Link href="/habits/" className="label">
              Manage
            </Link>
          )}
          <Editor />
        </div>
      </div>
      {rows && !list.length && (
        <div className="text-center py-5">
          {!active.length ? (
            <>
              <p className="label mb-3">
                Choose a first habit or create your own.
              </p>
              <div className="plant-starters">
                {starters.map((p) => (
                  <Editor key={p.name} preset={p} label={"＋ " + p.name} />
                ))}
              </div>
            </>
          ) : (
            <p className="label">A quiet day. No habits scheduled.</p>
          )}
        </div>
      )}
      {!manage && list.length > 0 ? (
        <div className="tile-grid" data-count={list.length}>
          {list.map((r) => (
            <HabitTile key={r.h.id} row={r} today={today} />
          ))}
          {list.length < 4 &&
            starters
              .filter((s) => !active.some((r) => r.h.name === s.name))
              .slice(0, 4 - list.length)
              .map((s) => (
                <Editor key={s.name} label={"＋ " + s.name} preset={s} />
              ))}
        </div>
      ) : null}
      {manage && (
        <div className="habit-grid mt-4">
          {list.map(
            ({ h, done, value, stage, droop, streak, best, bank, due }, i) => (
              <article
                key={h.id}
                className="rounded-2xl p-4 flex flex-col gap-2"
                style={{
                  backgroundColor:
                    "color-mix(in srgb," +
                    { tulip: "#e68986", fern: "#65af91", cactus: "#d5a54f" }[
                      h.plantType
                    ] +
                    " " +
                    (done ? 28 : 14) +
                    "%,var(--card))",
                }}
              >
                <div className="flex justify-between items-center">
                  <span className="text-xs capitalize">
                    {h.area} · {STAGES[stage]}
                  </span>
                  <div className="flex items-center gap-2">
                    <Stopwatch name={h.name} id={h.id} />
                    <Editor habit={h} label="Edit" />
                  </div>
                </div>
                <div className="flex items-center justify-between flex-1">
                  <div className="min-w-0">
                    <h3 className="font-medium wrap-anywhere">{h.name}</h3>
                    <p className="text-xs mt-1">{streak} day streak</p>
                  </div>
                  <Svg
                    key={String(done)}
                    className={
                      "art w-16 h-20 shrink-0 " + (done ? "bloom" : "")
                    }
                    html={plantSVG(h.plantType, stage, palette, droop)}
                  />
                </div>
                {due ? (
                  <div className="flex gap-1">
                    {h.target > 1 && (
                      <button
                        className="bg-card rounded-full w-10 disabled:opacity-50"
                        disabled={!value}
                        aria-label={"Subtract one from " + h.name}
                        onClick={() => check(h, today, -1)}
                      >
                        −
                      </button>
                    )}
                    <button
                      className={
                        "text-sm rounded-full flex-1 py-2 " +
                        (done ? "bg-accent text-bg" : "bg-card")
                      }
                      disabled={done && h.target > 1}
                      onClick={() => check(h, today, done ? -1 : 1)}
                    >
                      {done
                        ? h.target === 1
                          ? "✓ Done · Undo"
                          : "✓ Done"
                        : h.target === 1
                          ? "Check in"
                          : value + " / " + h.target + "   +1"}
                    </button>
                  </div>
                ) : (
                  <p className="text-sm">Resting today</p>
                )}
                {manage && (
                  <>
                    <p className="text-xs">
                      {h.days.length === 7
                        ? "Daily"
                        : week
                            .filter((_, d) => h.days.includes(d))
                            .join(", ")}{" "}
                      · Best {best} · Rest days {bank}
                    </p>
                    <div className="flex items-center text-sm">
                      <button
                        disabled={!i}
                        aria-label="Move earlier"
                        className="p-2 disabled:opacity-30"
                        onClick={() => swap(h, list[i - 1].h)}
                      >
                        ↑
                      </button>
                      <button
                        disabled={i === list.length - 1}
                        aria-label="Move later"
                        className="p-2 disabled:opacity-30"
                        onClick={() => swap(h, list[i + 1].h)}
                      >
                        ↓
                      </button>
                      <button
                        className="ml-auto"
                        onClick={() =>
                          db.habits.update(h.id, {
                            archived: 1,
                            updatedAt: Date.now(),
                          })
                        }
                      >
                        Archive
                      </button>
                    </div>
                  </>
                )}
              </article>
            ),
          )}
        </div>
      )}
      {manage && rows?.some((r) => r.h.archived) && (
        <details className="mt-6">
          <summary>Archived habits</summary>
          {rows
            .filter((r) => r.h.archived)
            .map(({ h }) => (
              <div className="flex justify-between p-2" key={h.id}>
                {h.name}
                <button
                  onClick={() =>
                    db.habits.update(h.id, {
                      archived: 0,
                      updatedAt: Date.now(),
                    })
                  }
                >
                  Restore
                </button>
              </div>
            ))}
        </details>
      )}
    </section>
  );
}

export const starters: { name: string; area: Area; plant: PlantType }[] = [
  { name: "Morning walk", area: "body", plant: "tulip" },
  { name: "Read a chapter", area: "mind", plant: "fern" },
  { name: "Tidy my desk", area: "home", plant: "cactus" },
  { name: "Call a friend", area: "people", plant: "tulip" },
  { name: "Focus time", area: "work", plant: "fern" },
  { name: "Review spending", area: "money", plant: "cactus" },
];

function subscribeTimer(callback: () => void) {
  window.addEventListener("sill-timer", callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener("sill-timer", callback);
    window.removeEventListener("storage", callback);
  };
}
function tickTimer(callback: () => void) {
  const id = setInterval(callback, 1000);
  return () => clearInterval(id);
}
const idle = () => () => {};
function Stopwatch({ name, id }: { name: string; id: string }) {
  const key = "sill-clock-" + id;
  const stamp = useSyncExternalStore(
    subscribeTimer,
    () => Number(localStorage.getItem(key)),
    () => 0,
  );
  const clock = useSyncExternalStore(
    stamp > 0 ? tickTimer : idle,
    () => Math.floor(Date.now() / 1000),
    () => 0,
  );
  const seconds = stamp > 0 ? Math.max(0, clock - stamp) : -stamp;
  function store(n: number) {
    if (n) localStorage.setItem(key, String(n));
    else localStorage.removeItem(key);
    window.dispatchEvent(new Event("sill-timer"));
  }
  const label = (stamp > 0 ? "Pause timer for " : "Start timer for ") + name;
  return (
    <span className="habit-timer">
      <button
        title={label}
        aria-label={label}
        onClick={() =>
          store(stamp > 0 ? -seconds : Math.floor(Date.now() / 1000) - seconds)
        }
      >
        {stamp > 0 ? "Ⅱ" : "▶"}
        {stamp !== 0 &&
          " " +
            Math.floor(seconds / 60) +
            ":" +
            String(seconds % 60).padStart(2, "0")}
      </button>
      {stamp < 0 && (
        <button aria-label={"Reset timer for " + name} onClick={() => store(0)}>
          ↺
        </button>
      )}
    </span>
  );
}
function HabitTile({
  row,
  today,
}: {
  row: ReturnType<typeof useGarden>["active"][number];
  today: string;
}) {
  const { h, done, value, stage, droop, streak } = row;
  const { palette } = useApp();
  const tint = colors[h.area ?? "body"];
  const pct = (100 * value) / h.target;
  return (
    <article
      className={"sill-tile" + (done ? " checked" : "")}
      style={{
        background:
          "linear-gradient(to top," +
          tint +
          "65 " +
          pct +
          "%,transparent " +
          pct +
          "%),color-mix(in srgb," +
          tint +
          " 16%,var(--card))",
      }}
    >
      <div className="track-row">
        <button
          className="tile-check"
          aria-label={done ? "Undo " + h.name : "Check in " + h.name}
          aria-pressed={done}
          title={done ? "Undo" : "Check in"}
          onClick={() => check(h, today, done ? -1 : 1)}
        >
          {done ? "✓" : h.target > 1 ? "+" : "○"}
        </button>
        <small title="Day streak">✧ {streak}</small>
        <Stopwatch name={h.name} id={h.id} />
      </div>
      <div className="tile-body">
        <button
          className="tile-name"
          onClick={() => check(h, today, done ? -1 : 1)}
        >
          <strong>{h.name}</strong>
          <small>
            {done
              ? "Done · Undo"
              : h.target > 1
                ? value + " / " + h.target + " · +1"
                : "Check in"}
          </small>
        </button>
        <Svg
          key={String(done)}
          className={"art " + (done ? "bloom" : "")}
          html={plantSVG(h.plantType, stage, palette, droop)}
        />
      </div>
      {h.target > 1 && value > 0 && !done && (
        <button
          className="tile-min"
          aria-label={"Subtract one from " + h.name}
          onClick={() => check(h, today, -1)}
        >
          −
        </button>
      )}
    </article>
  );
}
