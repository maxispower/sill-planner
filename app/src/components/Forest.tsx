"use client";
import { useState, useId, useEffect } from "react";
import Link from "next/link";
import { useRewards } from "./Rewards";
import { useApp } from "./AppProvider";
import { dayKey } from "@/lib/clock";
import { plantSVG, STAGES } from "@/lib/art";
import { Svg } from "./Svg";

const shades = [
  "#426555",
  "#59836b",
  "#80a16b",
  "#aabc7c",
  "#df8b86",
  "#f5b9ab",
  "#f6dcc2",
];
const locations = [
  [66, 245],
  [625, 249],
  [147, 225],
  [551, 219],
  [211, 258],
  [493, 255],
  [18, 273],
  [675, 280],
];
function Tree({
  size,
  flowers,
  seed,
}: {
  size: number;
  flowers: number;
  seed: number;
}) {
  const clusters = [
    [-78, -102, 35],
    [-47, -135, 46],
    [80, -104, 39],
    [44, -142, 44],
    [0, -165, 43],
    [-21, -110, 30],
    [25, -112, 30],
  ];
  return (
    <g className="tree-grow" style={{ transform: "scale(" + size + ")" }}>
      <ellipse rx="67" ry="8" cy="1" fill="#183f3e" opacity=".24" />
      <path
        d="M-20 1Q-5-9-9-60L-66-108Q-23-84-9-74L-21-145Q-5-115 1-77Q25-113 27-152Q34-118 20-91L77-122Q37-87 9-68Q4-6 24 1Z"
        fill="#664334"
      />
      <path d="M-6-1Q3-28-4-76L5-62Q0-15 11 0" fill="#9f6c43" />
      <g className="boughs" style={{ animationDelay: -seed + "s" }}>
        {clusters.map(([x, y, r], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <circle r={r} fill={shades[i % 2]} />
            {Array.from({ length: 28 }, (_, j) => {
              const a = j * 2.4 + i,
                dist = r * Math.sqrt(j / 28);
              const bloom = (i * 23 + j * 13 + seed) % 100 < flowers;
              return (
                <circle
                  key={j}
                  cx={Math.sin(a) * dist}
                  cy={Math.cos(a) * dist}
                  r={r * (0.2 + (j % 4) * 0.04)}
                  fill={
                    shades[
                      bloom
                        ? 4 + ((i + j) % 3)
                        : Math.cos(a) < 0
                          ? 2 + (j % 2)
                          : j % 3
                    ]
                  }
                />
              );
            })}
          </g>
        ))}
      </g>
    </g>
  );
}
function Woodland({
  total,
  trees,
  level,
}: {
  total: number;
  trees: number;
  level: number;
}) {
  const { phase } = useApp();
  const id = useId(),
    night = phase === "night",
    sunset = phase === "golden";
  const sky = night
    ? ["#222845", "#8773a0"]
    : sunset
      ? ["#ecaa87", "#fee0b1"]
      : ["#accfd3", "#f8efc8"];
  return (
    <svg
      viewBox="0 0 700 312"
      className="woodland"
      aria-label={"Habit forest with " + total + " completed check-ins"}
      role="img"
    >
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
      </defs>
      <rect width="700" height="312" fill={"url(#" + id + ")"} />
      <circle cx="529" cy="68" r="51" fill="#fff2ce" opacity=".15" />
      <circle cx="529" cy="68" r="31" fill="#fff1c8" />
      {night ? (
        Array.from({ length: 52 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 131) % 700}
            cy={(i * 47) % 166}
            r={1 + (i % 2)}
            fill="#fff5cf"
            opacity=".7"
          />
        ))
      ) : (
        <g className="clouds" fill="#fff8ef" opacity=".7">
          <path d="M50 79q8-18 34-12 14-43 54-12 21-4 31 13 20-3 24 11zM399 110q9-13 19-9 20-28 45 1 26-3 30 8z" />
        </g>
      )}
      <path
        d="M0 180Q98 98 247 162T514 156Q622 98 700 122V312H0"
        fill={night ? "#4d5871" : "#92af9a"}
      />
      <path
        d="M0 218Q231 124 396 199T700 170V312H0"
        fill={night ? "#384e61" : "#658d7a"}
      />
      {Array.from({ length: 23 }, (_, i) => (
        <path
          key={i}
          transform={
            "translate(" +
            i * 32 +
            " " +
            (218 + 17 * Math.sin(i)) +
            ") scale(" +
            (0.45 + (i % 5) * 0.12) +
            ")"
          }
          d="M0 0l-23 3 13-28h-9L0-71l17 46H9L23 0z"
          fill={night ? "#284453" : "#4f7663"}
          opacity=".7"
        />
      ))}
      <path
        d="M0 236Q180 174 381 218T700 202V312H0"
        fill={night ? "#2b534d" : "#93ae73"}
      />
      <path
        d="M0 275Q318 211 700 250V312H0"
        fill={night ? "#203f42" : "#729761"}
      />
      {locations
        .slice(0, Math.min(8, Math.max(0, trees - 1) + level - 1))
        .map(([x, y], i) => (
          <g key={i} transform={"translate(" + x + " " + y + ")"}>
            <Tree
              size={0.36 + 0.08 * (i % 3)}
              flowers={Math.min(60, total * 2)}
              seed={i + 1}
            />
          </g>
        ))}
      <g transform="translate(350 272)">
        <Tree
          size={0.38 + 0.62 * Math.min(1, Math.sqrt(total / 30))}
          flowers={Math.min(76, Math.ceil(total * 3))}
          seed={0}
        />
      </g>
      {Array.from({ length: 50 }, (_, i) => (
        <g
          key={i}
          transform={
            "translate(" +
            ((i * 131 + 22) % 700) +
            " " +
            (254 + ((i * 31) % 58)) +
            ")"
          }
        >
          <path d="M0 0l-4-10 6 6 3-9-1 13" fill="#abc881" opacity=".7" />
          {i % 3 === 0 && <circle r="3" cy="-9" fill="#ffdf9c" />}
        </g>
      ))}
      {Array.from({ length: Math.min(total, 18) }, (_, i) => (
        <ellipse
          className="petal"
          key={i}
          cx={267 + ((i * 43) % 151)}
          cy={100 + ((i * 13) % 65)}
          rx="4"
          ry="2.5"
          fill="#ffd2c8"
          style={{
            animationDelay: -i * 0.8 + "s",
            animationDuration: 5 + (i % 5) + "s",
          }}
        />
      ))}
    </svg>
  );
}
function Badge({ index }: { index: number }) {
  const icons = [
    "M24 36v-9Q8 26 10 14q13 0 14 10 1-14 15-14-1 16-15 17",
    "M24 9Q23 18 15 24Q9 36 24 39Q39 36 34 23L30 27Z",
    "M24 11v26M11 24h26M15 15l18 18M15 33l18-18",
    "M24 17q-7-6-15-3v20q8-3 15 3 7-6 15-3V14q-8-3-15 3v20",
    "M11 36l4-10 18-17 6 6-18 18zM15 26l6 7",
    "M10 24a14 14 0 1 0 28 0 14 14 0 1 0-28 0M18 20v1m12-1v1M17 28q7 9 14 0",
    "M30 10a15 15 0 1 0 8 23Q18 34 30 10Z",
    "M9 18h21q8 0 4-7M9 24h29M9 30h17q9 0 4 7",
    "M24 9Q4 36 24 38Q44 36 24 9Z",
    "M9 15h30v20H9zM9 22h30m-8 6h3",
    "M10 11h28v26H10zM10 31l10-11 8 8 4-5 6 7",
    "M10 24l10 10 18-20",
  ];
  return (
    <svg width="54" height="58" viewBox="0 0 52 60" aria-hidden>
      <path d="M13 34L8 59l12-5 6 5 6-5 12 5-5-25" fill="#bd7561" />
      <circle cx="26" cy="25" r="24" fill="#ebbd69" />
      <circle cx="26" cy="25" r="20" fill="#ffe5a7" stroke="#bd8740" />
      <path
        transform="translate(2 1)"
        d={icons[index]}
        fill="none"
        stroke="#84542f"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Forest({ compact = false }: { compact?: boolean }) {
  const state = useRewards();
  const { palette } = useApp();
  const [filter, setFilter] = useState("All");
  const [year, pickYear] = useState(0);
  const ready = !!state;
  useEffect(() => {
    if (ready && !compact && location.hash === "#trophies")
      document.getElementById("trophies")?.scrollIntoView();
  }, [ready, compact]);
  if (!state) return null;
  const { total, xp, level, trees, days, plants, earned, awards, today } =
    state;
  const current = Number(today.slice(0, 4)),
    selected = year || current;
  const list = awards.filter(
    (a) => filter === "All" || earned.has(a.key) === (filter === "Earned"),
  );
  const hero = (
    <section className="card forest-hero">
      <div className="track-row">
        <Link href="/forest/" className="font-serif text-2xl">
          Habit forest ↗
        </Link>
        <Link href="/forest/#trophies">
          ✦ {earned.size} / {awards.length} trophies
        </Link>
      </div>
      <Woodland total={total} trees={trees} level={level} />
      <div className="forest-foot">
        <div className="track-row">
          <b>
            Level {level} · {xp} XP
          </b>
          <small>
            {100 - (xp % 100)} XP to level {level + 1}
          </small>
        </div>
        <div className="meter">
          <i style={{ width: (xp % 100) + "%" }} />
        </div>
        <div className="track-row mt-3">
          <span>
            {total} check-ins · {days.size} active days
          </span>
          <Link href="/habits/">Check in →</Link>
        </div>
      </div>
    </section>
  );
  if (compact) return hero;
  const start = new Date(selected, 0, 1, 12);
  const length = Math.round(
    (+new Date(selected + 1, 0, 1, 12) - +start) / 86400000,
  );
  return (
    <div className="tracker-page">
      <div className="track-row">
        <h1>My forest</h1>
        <Link href="/habits/" className="plan-primary">
          My habits
        </Link>
      </div>
      <div className="tracker-pair">
        {hero}
        <section className="card tracker">
          <h2>From seed to bloom</h2>
          <p className="label my-3">
            Each scheduled habit you complete earns 10 XP. You gain a level
            every 100 XP. Your first eight extra trees appear as you level up or
            complete new habits.
          </p>
          {!plants.length && (
            <Link href="/habits/">Plant your first habit →</Link>
          )}
          <div className="forest-list">
            {plants.map(({ h, completed, stage, streak, droop }) => (
              <div key={h.id}>
                <Svg
                  className="art"
                  html={plantSVG(h.plantType, stage, palette, droop)}
                />
                <div>
                  <b>{h.name}</b>
                  <p>
                    {h.archived ? "Archived" : STAGES[stage]} · {streak} day
                    streak
                  </p>
                </div>
                <small>{completed * 10} XP</small>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="card tracker">
        <div className="track-row">
          <h2>Your year in leaves</h2>
          <div className="track-row month-switch">
            <button
              aria-label="Previous year"
              onClick={() => pickYear(selected - 1)}
            >
              ‹
            </button>
            {selected}
            <button
              aria-label="Next year"
              disabled={selected >= current}
              onClick={() => pickYear(selected + 1)}
            >
              ›
            </button>
          </div>
        </div>
        <div className="leaf-year">
          {Array.from({ length: length + start.getDay() }, (_, i) => {
            if (i < start.getDay()) return <span key={i} />;
            const d = dayKey(new Date(selected, 0, 1 + i - start.getDay(), 12));
            const count = days.get(d) ?? 0;
            return (
              <i
                key={d}
                title={d + " · " + count + " check-ins"}
                style={{
                  opacity: d > today ? 0.23 : 1,
                  background: count
                    ? "color-mix(in srgb,#47875a " +
                      Math.min(100, 30 + count * 18) +
                      "%,var(--card))"
                    : undefined,
                }}
              />
            );
          })}
        </div>
        <p className="label">
          January to December · Darker leaves mean more completed habits.
        </p>
      </section>
      <section className="card tracker" id="trophies">
        <div className="track-row">
          <h2>
            Achievements · {earned.size}/{awards.length}
          </h2>
          <div className="track-row month-switch">
            {["All", "Earned", "Locked"].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f}
              </button>
            ))}
          </div>
        </div>
        <p className="label mt-2">
          Earned trophies stay with you even if you edit your history. XP
          reflects your current records.
        </p>
        {!list.length && <p className="mt-6">No trophies in this view yet.</p>}
        <div className="medal-grid">
          {list.map((a) => (
            <article key={a.key} className={earned.has(a.key) ? "earned" : ""}>
              <Badge index={a.index} />
              <div>
                <h3>{a.name}</h3>
                <p>
                  {a.label} · {Math.min(a.count, a.goal)}/{a.goal}
                </p>
                {earned.has(a.key) ? (
                  <small>
                    Earned {new Date(earned.get(a.key)!).toLocaleDateString()}
                  </small>
                ) : (
                  <div className="meter">
                    <i style={{ width: (100 * a.count) / a.goal + "%" }} />
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
