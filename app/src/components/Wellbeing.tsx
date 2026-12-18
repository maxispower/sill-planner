"use client";
import { useState, useEffect, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId, type Mood } from "@/db/db";
import { dayKey } from "@/lib/clock";
import { useApp } from "./AppProvider";
import { face } from "@/lib/art";
import { Svg } from "./Svg";
import Link from "next/link";
import "./wellbeing.css";

export function offset(date: string, n: number) {
  const d = new Date(date + "T12:00");
  d.setDate(d.getDate() + n);
  return dayKey(d);
}
export const moods = ["Rough", "Low", "Okay", "Good", "Great"];
export const tones = ["#ae96cb", "#83abd2", "#e5bf72", "#e59779", "#80b494"];
export const duration = (h: number) =>
  Math.floor(h) + "h" + (h % 1 ? " " + Math.round((h % 1) * 60) + "m" : "");

export function MoodCard({
  date,
  compact = false,
}: {
  date: string;
  compact?: boolean;
}) {
  const { palette } = useApp();
  const mood = useLiveQuery(() => db.moods.where({ date }).first(), [date]);
  const [error, setError] = useState(false);
  async function update(patch: Partial<Pick<Mood, "face" | "energy">>) {
    try {
      await db.transaction("rw", db.moods, async () => {
        const old = await db.moods.where({ date }).first();
        await db.moods.put({
          id: newId(),
          date,
          face: 3,
          energy: 5,
          ...old,
          ...patch,
          updatedAt: Date.now(),
        });
      });
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <section className="card wellness">
      <div className="well-head">
        <h2>How do you feel?</h2>
        <small role="status">
          {error ? "Save failed" : mood ? "Saved" : ""}
        </small>
      </div>
      <div className="faces">
        {moods.map((name, i) => (
          <button
            key={name}
            aria-pressed={mood?.face === i + 1}
            onClick={() => update({ face: i + 1 })}
          >
            <Svg
              className="art"
              html={face(
                i,
                { ...palette, face: tones[i], stroke: "#382a28" },
                false,
              )}
            />
            {name}
          </button>
        ))}
      </div>
      <label className="well-head" htmlFor="energy">
        Energy{" "}
        <small>{mood ? mood.energy + " / 10" : "Choose a mood first"}</small>
      </label>
      <input
        className="w-full"
        id="energy"
        type="range"
        min="1"
        max="10"
        disabled={!mood}
        value={mood?.energy ?? 5}
        onChange={(e) => update({ energy: +e.target.value })}
      />
      <div className="well-head text-xs">
        <span>Drained</span>
        <span>Full of energy</span>
      </div>
      {compact && (
        <Link className="journal-link" href="/journal/">
          Open journal →
        </Link>
      )}
    </section>
  );
}

export function Sleep({ date }: { date: string }) {
  const week = Array.from({ length: 7 }, (_, i) => offset(date, i - 6));
  const logs =
    useLiveQuery(
      () =>
        db.sleep
          .where("date")
          .between(offset(date, -6), date, true, true)
          .toArray(),
      [date],
    ) ?? [];
  const saved = logs.find((r) => r.date === date)?.hours;
  const [draft, setDraft] = useState<number>();
  const [error, setError] = useState(false);
  const hours = draft ?? saved ?? 0;
  const angle = Math.PI * Math.min(hours / 12, 1);
  const x = 140 - 108 * Math.cos(angle),
    y = 138 - 108 * Math.sin(angle);
  const avg = logs.reduce((n, r) => n + r.hours, 0) / logs.length;
  async function save(value: number) {
    setDraft(value);
    try {
      await db.transaction("rw", db.sleep, async () => {
        const old = await db.sleep.where({ date }).first();
        await db.sleep.put({
          id: newId(),
          date,
          ...old,
          hours: value,
          updatedAt: Date.now(),
        });
      });
      setError(false);
    } catch {
      setError(true);
    }
  }
  function read(e: React.PointerEvent<SVGSVGElement>) {
    const box = e.currentTarget.getBoundingClientRect();
    const dx = ((e.clientX - box.left) / box.width) * 280 - 140;
    const dy = 138 - ((e.clientY - box.top) / box.height) * 166;
    return Math.round((Math.atan2(Math.max(0, dy), -dx) * 48) / Math.PI) / 4;
  }
  return (
    <section className="card wellness night">
      <div className="well-head">
        <h2>Sleep</h2>
        <small>
          {error
            ? "Save failed"
            : logs.length
              ? "7-day avg · " + duration(Math.round(avg * 4) / 4)
              : "Last 7 days"}
        </small>
      </div>
      <svg
        className="moon-dial"
        viewBox="0 0 280 166"
        role="slider"
        tabIndex={0}
        aria-label="Sleep hours"
        aria-valuenow={hours}
        aria-valuemin={0}
        aria-valuemax={24}
        aria-valuetext={duration(hours)}
        onKeyDown={(e) => {
          if (
            ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)
          ) {
            e.preventDefault();
            save(
              Math.min(
                24,
                Math.max(0, hours + (/Left|Down/.test(e.key) ? -0.25 : 0.25)),
              ),
            );
          }
        }}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          setDraft(read(e));
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) setDraft(read(e));
        }}
        onPointerCancel={() => setDraft(undefined)}
        onPointerUp={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) save(read(e));
        }}
      >
        {Array.from({ length: 26 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 137 + 9) % 280}
            cy={(i * 57 + 3) % 125}
            r={i % 3 === 0 ? 1.2 : 0.6}
            fill="#fff"
            opacity=".46"
          />
        ))}
        <path
          d="M32 138 A108 108 0 0 1 248 138"
          fill="none"
          stroke="#ffffff29"
          strokeWidth="8"
        />
        <path
          d="M32 138 A108 108 0 0 1 248 138"
          fill="none"
          stroke="#d6c2ff"
          strokeLinecap="round"
          strokeWidth="8"
          pathLength={1}
          strokeDasharray={Math.min(1, hours / 12) + " 1"}
        />
        <g transform={"translate(" + x + "," + y + ")"}>
          <circle r="20" fill="#ffe9c5" opacity=".16" />
          <circle r="14" fill="#fff3d6" />
          <path
            d="M-6 1q2 3 4 0 M2 1q2 3 4 0"
            stroke="#6b5884"
            strokeWidth="1.6"
            fill="none"
          />
          <circle cx="-4" cy="-7" r="3" fill="#f3dbb0" />
        </g>
        <g fill="currentColor" textAnchor="middle">
          <text x="140" y="104" fontSize="32" fontFamily="Georgia">
            {draft === undefined && saved === undefined ? "Not set" : duration(hours)}
          </text>
          <text fontSize="12" x="140" y="126">
            Drag the moon
          </text>
          <text x="32" y="164" fontSize="11">
            0h
          </text>
          <text x="248" y="164" fontSize="11">
            12h
          </text>
        </g>
      </svg>
      <div className="sleep-step">
        <button
          aria-label="Subtract 15 minutes"
          disabled={hours === 0}
          onClick={() => save(hours - 0.25)}
        >
          −
        </button>
        <span aria-live="polite">
          {saved === hours ? "Saved" : "15 min steps"}
        </span>
        <button
          aria-label="Add 15 minutes"
          disabled={hours === 24}
          onClick={() => save(hours + 0.25)}
        >
          ＋
        </button>
      </div>
      <div className="sleep-week">
        {week.map((d) => {
          const h = logs.find((r) => r.date === d)?.hours;
          return (
            <div
              key={d}
              title={d + " · " + (h === undefined ? "No entry" : duration(h))}
            >
              <div>
                <i
                  style={{
                    height:
                      h === undefined
                        ? 0
                        : Math.max(5, Math.min((h / 12) * 100, 100)) + "%",
                  }}
                />
              </div>
              {new Date(d + "T12:00").toLocaleDateString("en", {
                weekday: "narrow",
              })}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function Breathe({ date }: { date: string }) {
  const [minutes, setMinutes] = useState(1);
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);
  const base = useRef(0);
  const total = minutes * 60;
  const finished = elapsed >= total;
  const logged =
    useLiveQuery(() => db.breaths.where({ date }).toArray(), [date]) ?? [];
  function pause() {
    setRunning(false);
  }
  function reset() {
    pause();
    setElapsed(0);
    setFailed(false);
  }
  function begin() {
    const previous = finished ? 0 : elapsed;
    setFailed(false);
    setElapsed(previous);
    base.current = performance.now() - previous * 1000;
    setRunning(true);
  }
  useEffect(() => {
    if (!running) return;
    const hide = () => {
      if (document.hidden) setRunning(false);
    };
    document.addEventListener("visibilitychange", hide);
    const timer = setInterval(() => {
      const t = Math.min(total, (performance.now() - base.current) / 1000);
      setElapsed(t);
      if (t >= total) {
        clearInterval(timer);
        setRunning(false);
        db.breaths
          .add({ id: newId(), date: dayKey(), minutes, updatedAt: Date.now() })
          .catch(() => setFailed(true));
      }
    }, 100);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [running, total, minutes]);
  const cycle = elapsed % 10;
  const progress = cycle < 4 ? cycle / 4 : (10 - cycle) / 6;
  const left = Math.ceil(total - elapsed);
  return (
    <section className="card wellness breathe">
      <div className="well-head">
        <h2>Breathe</h2>
        <small>{logged.reduce((a, r) => a + r.minutes, 0)} min today</small>
      </div>
      <div className="breathing-space">
        <div
          className="orb"
          style={{
            transform:
              "scale(" +
              (0.64 + (0.36 * (1 - Math.cos(progress * Math.PI))) / 2) +
              ")",
          }}
        />
        <div>
          <strong aria-live="polite">
            {finished
              ? "Complete"
              : !running
                ? elapsed
                  ? "Paused"
                  : "Ready"
                : cycle < 4
                  ? "Breathe in"
                  : "Breathe out"}
          </strong>
          <p>
            {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
          </p>
        </div>
      </div>
      <div className="breath-times">
        {[1, 3, 5, 10].map((n) => (
          <button
            key={n}
            disabled={running}
            aria-pressed={n === minutes}
            onClick={() => {
              reset();
              setMinutes(n);
            }}
          >
            {n} min
          </button>
        ))}
      </div>
      <div className="breath-times">
        <button className="breath-start" onClick={running ? pause : begin}>
          {running
            ? "Pause"
            : finished
              ? "Again"
              : elapsed
                ? "Resume"
                : "Start"}
        </button>
        {(running || elapsed > 0) && <button onClick={reset}>Reset</button>}
      </div>
      {failed && <small>Session could not be saved.</small>}
    </section>
  );
}

export function TodayWellbeing({ date }: { date: string }) {
  const entry = useLiveQuery(() => db.journal.where({ date }).first(), [date]);
  return (
    <>
      <div className="well-grid">
        <MoodCard date={date} compact />
        <Sleep key={date} date={date} />
        <Breathe date={date} />
      </div>
      {entry && (
        <Link href="/journal/" className="card block p-5">
          <h2 className="font-serif text-xl">Today’s journal</h2>
          <p className="mt-2 line-clamp-2 wrap-anywhere">
            {entry.text || entry.goodThings.filter(Boolean).join(" · ")}
          </p>
        </Link>
      )}
    </>
  );
}
