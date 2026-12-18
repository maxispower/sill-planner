"use client";
import { useRef, useId } from "react";
import { MoodCard, Sleep, Breathe } from "@/components/Wellbeing";
import { Library } from "@/components/Library";
import { Board } from "@/components/Board";
import { Forest } from "@/components/Forest";
import { Wallet } from "@/components/Money";
import { Notebook } from "@/components/Notebook";
import { ResetCard } from "@/components/Reset";
import { LifeBalance } from "@/components/Balance";
import { Garden, useGarden } from "@/components/Garden";
import { Agenda } from "@/components/Agenda";
import { Goals } from "@/components/Goals";
import { Energy } from "@/components/Energy";
import { Horizon } from "@/components/Horizon";
import { Welcome } from "@/components/Welcome";
import { play } from "@/lib/sound";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useApp } from "@/components/AppProvider";
import { db, newId, saveSettings } from "@/db/db";
import { useRewards } from "@/components/Rewards";
import { shiftDate } from "@/lib/week";

function Consistency() {
  const data = useRewards();
  if (!data) return null;
  return (
    <section className="card consistency">
      <div className="track-row">
        <Link className="font-serif text-xl" href="/forest/">
          Consistency ↗
        </Link>
        <small>Last 26 weeks</small>
      </div>
      <div>
        {Array.from({ length: 182 }, (_, i) => {
          const date = shiftDate(data.today, i - 181);
          const n = data.days.get(date) ?? 0;
          return (
            <i
              key={date}
              title={date + " · " + n + " habits"}
              style={{
                background: n
                  ? "color-mix(in srgb,var(--accent) " +
                    Math.min(100, 30 + n * 15) +
                    "%,var(--soft))"
                  : "var(--soft)",
              }}
            />
          );
        })}
      </div>
    </section>
  );
}
function Hydration({ date }: { date: string }) {
  const { settings } = useApp();
  const water = useLiveQuery(() => db.water.where({ date }).first(), [date]);
  const goal = settings.waterGoal || 8,
    n = water?.glasses ?? 0;
  const id = useId();
  const path = "M24 24 Q80 40 136 24 L124 133 Q80 150 36 133Z";
  async function pour(delta: number) {
    if (delta > 0) play("pour");
    await db.transaction("rw", db.water, async () => {
      const row = await db.water.where({ date }).first();
      await db.water.put({
        id: row?.id ?? newId(),
        date,
        glasses: Math.max(0, (row?.glasses ?? 0) + delta),
        updatedAt: Date.now(),
      });
    });
  }
  return (
    <section className="card water-panel">
      <div className="track-row">
        <h2>Drink water</h2>
        <small aria-live="polite">
          {n} of {goal} glasses
        </small>
      </div>
      <svg viewBox="0 0 160 154" aria-hidden>
        <defs>
          <clipPath id={id}>
            <path d={path} />
          </clipPath>
          <linearGradient id={id + "a"} x2="0.15" y2="1">
            <stop stopColor="#c6efff" />
            <stop offset=".5" stopColor="#79b6e6" />
            <stop offset="1" stopColor="#357ac0" />
          </linearGradient>
          <linearGradient id={id + "b"}>
            <stop stopColor="#a4c9eb" stopOpacity=".34" />
            <stop offset=".2" stopColor="#fff" stopOpacity=".65" />
            <stop offset=".5" stopColor="#abd1f4" stopOpacity=".14" />
            <stop offset="1" stopColor="#fff" stopOpacity=".71" />
          </linearGradient>
        </defs>
        <ellipse cx="80" cy="141" rx="56" ry="8" fill="#416491" opacity=".13" />
        <path
          d={path}
          fill={"url(#" + id + "b)"}
          stroke="#8db1d3"
          strokeWidth="1.5"
        />
        <g clipPath={"url(#" + id + ")"}>
          <g
            className="water-fill"
            style={{
              transform:
                "translateY(" +
                (n ? 135 - 100 * Math.min(1, n / goal) : 155) +
                "px)",
            }}
          >
            <rect width="160" height="160" fill={"url(#" + id + "a)"} />
            <path
              key={n}
              className="water-wave"
              d="M-30 0q20-10 50 0t50 0 50 0 50 0 50 0v12h-250Z"
              fill="#c8ecff"
            />
            {[45, 66, 105, 91, 58, 79].map((x, i) => (
              <circle
                key={x}
                className="fizz"
                cx={x}
                cy={12 + i * 11}
                r={1 + (i % 3)}
                fill="none"
                stroke="#fff"
                opacity=".65"
                style={{ animationDelay: -i + "s" }}
              />
            ))}
          </g>
        </g>
        <path
          d="M36 34l9 91M127 35l-6 48"
          stroke="#fff"
          strokeWidth="5"
          strokeLinecap="round"
          opacity=".6"
        />
        <ellipse
          cx="80"
          cy="24"
          rx="56"
          ry="9"
          fill="#fff"
          fillOpacity=".16"
          stroke="#a1c1de"
          strokeWidth="2"
        />
        {Array.from({ length: goal }, (_, i) => (
          <path
            key={i}
            d={"M112 " + (135 - ((i + 1) * 100) / goal) + "h9"}
            stroke="#fff"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div className="water-actions">
        <button
          disabled={n === 0}
          onClick={() => pour(-1)}
          aria-label="Remove a glass"
        >
          −
        </button>
        <button onClick={() => pour(1)}>＋ Pour a glass</button>
      </div>
    </section>
  );
}
const widgets = [
  "Plans & to-dos",
  "Reading shelf",
  "Sleep & breathing",
  "Forest & consistency",
  "Life balance",
  "Goals",
  "Money",
  "Sunday reset",
  "Vision board",
  "Notes",
];
export default function Today() {
  const { settings, ready } = useApp();
  const garden = useGarden();
  const date = garden.today;
  const entry = useLiveQuery(() => db.journal.where({ date }).first(), [date]);
  const dialog = useRef<HTMLDialogElement>(null);
  const hidden = settings.hiddenWidgets ?? [];
  const show = (i: number) => !hidden.includes(widgets[i]);
  return (
    <div className="dashboard">
      <Horizon garden={garden} customise={() => dialog.current?.showModal()} />
      {ready && !settings.onboarded && garden.rows && garden.active.length === 0 && (
        <Welcome />
      )}
      {ready && (
        <>
          <Energy date={date}/>
          <div className="day-top">
            <div className="daily-left">
              <Garden garden={garden} />
              {show(0) && <Agenda date={date} />}
            </div>
            <div className="daily-right">
              <Hydration date={date} />
              <MoodCard date={date} compact />
            </div>
          </div>
          {entry && (
            <Link href="/journal/" className="card day-entry">
              <b>Today’s journal</b>
              <span className="line-clamp-2">
                {entry.text || entry.goodThings.filter(Boolean).join(" · ")}
              </span>
            </Link>
          )}
          <div className="day-parts">
            {show(1) && <Library compact />}
            {show(2) && <Sleep date={date} key={date} />}
            {show(3) && <Forest compact />}
            {show(2) && <Breathe date={date} />}
            {show(4) && <LifeBalance compact />}
            {show(3) && <Consistency />}
            {show(5) && <Goals compact />}
            {show(6) && <Wallet compact />}
            {show(7) && <ResetCard />}
            {show(8) && <Board compact />}
            {show(9) && <Notebook compact />}
          </div>
        </>
      )}
      <dialog ref={dialog} className="card planner-dialog">
        <form
          key={hidden.join("-")}
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            await saveSettings({
              hiddenWidgets: widgets.filter((n) => !data.has(n)),
            });
            dialog.current?.close();
          }}
        >
          <div className="track-row">
            <h2 className="font-serif text-2xl">Customize Today</h2>
            <button type="button" onClick={() => dialog.current?.close()}>
              Cancel
            </button>
          </div>
          <p className="label my-4">
            Choose what appears below your daily check-ins.
          </p>
          <div className="widget-options">
            {widgets.map((n) => (
              <label key={n}>
                <input
                  type="checkbox"
                  name={n}
                  defaultChecked={!hidden.includes(n)}
                />{" "}
                {n}
              </label>
            ))}
          </div>
          <div className="track-row mt-6">
            <Link href="/settings/">Theme & photo →</Link>
            <button className="plan-primary">Save layout</button>
          </div>
        </form>
      </dialog>
    </div>
  );
}
