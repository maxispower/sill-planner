"use client";
import { useState, useEffect, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId, saveSettings } from "@/db/db";
import { completeTask } from "@/db/milestones";
import { scene } from "@/lib/art";
import { dayKey } from "@/lib/clock";
import { useApp } from "./AppProvider";
import { useGarden } from "./Garden";
import { Svg } from "./Svg";
import Link from "next/link";

function ambience(kind: string) {
  const a = new AudioContext(),
    rate = a.sampleRate,
    b = a.createBuffer(1, rate * 12, rate),
    data = b.getChannelData(0);
  let low = 0;
  for (let i = 0; i < data.length; i++) {
    const n = Math.random() * 2 - 1,
      t = i / rate;
    low = 0.96 * low + 0.04 * n;
    data[i] =
      kind === "Rain"
        ? n * 0.065 + low * 0.3
        : kind === "Ocean"
          ? low * (0.36 + 0.3 * Math.sin((t * Math.PI) / 3))
          : kind === "Fire"
            ? low * 0.24 + (Math.random() < 0.0006 ? n * 0.38 : 0)
            : low * 0.45 +
              0.025 *
                Math.sin(
                  2 * Math.PI * (180 + (Math.round(t * 2) % 5) * 47) * t,
                ) *
                Math.sin(t * 2 * Math.PI) ** 2;
  }
  const s = a.createBufferSource();
  s.buffer = b;
  s.loop = true;
  s.connect(a.destination);
  s.start();
  return a;
}
type Timer = {
  id: string;
  end: number;
  duration: number;
  remaining: number;
  task: string;
  rest: boolean;
};
const key = "sill-focus-v1";
export default function Room() {
  const { palette, phase, now, settings } = useApp(),
    garden = useGarden();
  const [pet, wake] = useState(false),
    [full, expand] = useState(false),
    [minutes, lengthen] = useState(25),
    [task, choose] = useState(""),
    [sound, play] = useState("Quiet"),
    audio = useRef<AudioContext | null>(null);
  const [timer, set] = useState<Timer | null>(null),
    [left, tick] = useState(0),
    [message, say] = useState("");
  const books =
    useLiveQuery(() => db.books.toArray())?.filter(
      (b) => !b.deletedAt && b.status === "done",
    ) ?? [];
  const logs =
    useLiveQuery(() => db.activities.toArray())?.filter((l) => !l.deletedAt) ??
    [];
  const goals =
    useLiveQuery(() => db.goals.toArray())?.filter(
      (g) => g.dream && !g.deletedAt,
    ) ?? [];
  const tasks =
    useLiveQuery(() => db.tasks.toArray())?.filter(
      (t) => !t.done && !t.deletedAt,
    ) ?? [];
  function store(t: Timer | null) {
    if (t) localStorage.setItem(key, JSON.stringify(t));
    else localStorage.removeItem(key);
    set(t);
    tick(t?.remaining ?? 0);
  }
  function stop() {
    void audio.current?.close();
    audio.current = null;
    play("Quiet");
  }
  useEffect(() => {
    const load = () => {
      const t: Timer | null = JSON.parse(localStorage.getItem(key) ?? "null"),
        q = new URLSearchParams(location.search).get("focus");
      set(t);
      const duration = Number(
        new URLSearchParams(location.search).get("minutes"),
      );
      if (!t && [5, 10, 25, 45].includes(duration)) lengthen(duration);
      choose(t?.task ?? (q === "1" ? "" : (q ?? "")));
      expand(!!q);
      if (t) tick(t.remaining);
    };
    const id = setTimeout(load, 0);
    window.addEventListener("storage", load);
    return () => {
      clearTimeout(id);
      window.removeEventListener("storage", load);
      void audio.current?.close();
    };
  }, []);
  useEffect(() => {
    if (!timer?.end) return;
    const id = setInterval(async () => {
      const ms = Math.max(0, timer.end - Date.now());
      tick(ms);
      if (ms || localStorage.getItem(key) !== JSON.stringify(timer)) return;
      clearInterval(id);
      if (!timer.rest)
        await db.activities.put({
          id: timer.id,
          date: dayKey(new Date(timer.end)),
          minutes: timer.duration / 60000,
          updatedAt: timer.end,
        });
      if (localStorage.getItem(key) === JSON.stringify(timer)) {
        store(null);
        stop();
        say(timer.rest ? "Break over" : "Session complete · focus logged");
      }
    }, 250);
    return () => clearInterval(id);
  }, [timer]);
  useEffect(() => {
    function exit(e: KeyboardEvent) {
      if (e.key === "Escape") expand(false);
    }
    window.addEventListener("keydown", exit);
    return () => window.removeEventListener("keydown", exit);
  }, []);
  if (!now) return null;
  const total = logs.reduce((n, l) => n + (l.minutes ?? 0), 0),
    lamp = goals.some(
      (g) =>
        g.dream!.target > 0 &&
        logs
          .filter((l) => l.goal === g.id)
          .reduce((n, l) => n + (l.amount ?? 0), 0) >= g.dream!.target,
    );
  const seconds = Math.ceil(left / 1000),
    season = ["winter", "spring", "summer", "autumn"][
      Math.floor(((now.getMonth() + 1) % 12) / 3)
    ];
  const room = settings.room ?? "Studio",
    rain = settings.rain || sound === "Rain",
    selected = tasks.find((t) => t.id === task);
  function start(rest: boolean) {
    const duration = (rest ? 5 : minutes) * 60000;
    store({
      id: newId(),
      task,
      duration,
      remaining: duration,
      end: Date.now() + duration,
      rest,
    });
    say("");
  }
  return (
    <div className={"world room " + (full ? "immersive" : "")}>
      <div className="line">
        <h1>{full ? selected?.title || "Focus" : "My Room"}</h1>
        <button onClick={() => expand(!full)}>
          {full ? "Exit focus" : "Focus mode"}
        </button>
      </div>
      <div className={"illustration " + season + " " + room}>
        <Svg
          html={scene(palette, phase, {
            room,
            awake: pet || !!timer,
            plants: [
              ...garden.active
                .slice(0, 4)
                .map(
                  (r) =>
                    [r.h.plantType, r.stage, r.droop] as [
                      typeof r.h.plantType,
                      number,
                      boolean,
                    ],
                ),
              [
                "fern",
                timer && !timer.rest
                  ? Math.floor(5 * (1 - left / timer.duration))
                  : Math.min(5, Math.floor(total / 25)),
              ],
            ],
          })}
        />
        {rain && <i className="rain" />}
        {settings.curtains && (
          <>
            <i className="drape" />
            <i className="drape rightDrape" />
          </>
        )}
        <div className="spines">
          {books.slice(-12).map((b, i) => (
            <span
              key={b.id}
              title={b.title}
              style={{
                height: 50 + ((i * 17) % 51) + "%",
                background: ["#98584b", "#698573", "#c69b55", "#536789"][i % 4],
              }}
            />
          ))}
        </div>
        {lamp && settings.lamp !== false && <i className="lamp" />}
        <button
          className="pet"
          aria-label="Pet the cat"
          onClick={() => wake(!pet)}
        >
          {pet ? "♥ Purr…" : "Pet cat"}
        </button>
      </div>
      {!full && (
        <>
          <div className="line">
            <span>
              {season} · {phase} · {books.length} books · {total} min
            </span>
            <Link href="/forest/">Visit garden ↗</Link>
          </div>
          <div className="line decor">
            <button
              aria-pressed={!!settings.curtains}
              onClick={() => saveSettings({ curtains: !settings.curtains })}
            >
              Curtains
            </button>
            {["Studio", "Cottage", "Loft"].map((r, i) => (
              <button
                key={r}
                disabled={total < i * 25}
                aria-pressed={room === r}
                onClick={() => saveSettings({ room: r })}
              >
                {r}
                {total < i * 25 ? " · " + i * 25 + " min" : ""}
              </button>
            ))}
            <button
              aria-pressed={!!settings.rain}
              onClick={() => saveSettings({ rain: !settings.rain })}
            >
              Rain
            </button>
            <button
              disabled={!lamp}
              aria-pressed={lamp && settings.lamp !== false}
              onClick={() => saveSettings({ lamp: settings.lamp === false })}
            >
              Desk lamp
            </button>
          </div>
        </>
      )}
      {!full && !lamp && (
        <small>Reach a dream savings target to unlock the desk lamp.</small>
      )}
      <section className="card">
        <div className="line">
          <h2>{timer?.rest ? "Break" : "Focus"}</h2>
          <strong>
            {timer
              ? Math.floor(seconds / 60) +
                ":" +
                String(seconds % 60).padStart(2, "0")
              : minutes + ":00"}
          </strong>
        </div>
        <select
          aria-label="Focus task"
          disabled={!!timer}
          value={task}
          onChange={(e) => choose(e.target.value)}
        >
          <option value="">Open session</option>
          {tasks.map((t) => (
            <option key={t.id} value={t.id}>
              {t.title}
            </option>
          ))}
        </select>
        <div className="line sounds">
          {["Quiet", "Rain", "Fire", "Café", "Ocean"].map((s) => (
            <button
              key={s}
              aria-pressed={sound === s}
              onClick={() => {
                stop();
                if (s !== "Quiet") {
                  audio.current = ambience(s);
                  play(s);
                }
              }}
            >
              {s}
            </button>
          ))}
        </div>
        {timer ? (
          <>
            <button
              className="solid"
              onClick={() =>
                store(
                  timer.end
                    ? {
                        ...timer,
                        end: 0,
                        remaining: Math.max(1, timer.end - Date.now()),
                      }
                    : { ...timer, end: Date.now() + timer.remaining },
                )
              }
            >
              {timer.end ? "Pause" : "Resume"}
            </button>
            <button
              onClick={() => {
                store(null);
                stop();
              }}
            >
              Cancel
            </button>
          </>
        ) : (
          <form
            className="line"
            onSubmit={(e) => {
              e.preventDefault();
              start(false);
            }}
          >
            <label>
              Minutes
              <input
                type="number"
                required
                min="1"
                max="180"
                value={minutes || ""}
                onChange={(e) => lengthen(Number(e.target.value))}
              />
            </label>
            <button className="solid">Start focus</button>
            <button type="button" onClick={() => start(true)}>
              5 min break
            </button>
          </form>
        )}
        <p role="status">{message}</p>
        {selected && !timer && (
          <button
            onClick={() => {
              completeTask(selected);
              choose("");
            }}
          >
            Finish task
          </button>
        )}
      </section>
    </div>
  );
}
