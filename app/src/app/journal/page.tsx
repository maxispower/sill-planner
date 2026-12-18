"use client";
import { useState, useRef, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useApp } from "@/components/AppProvider";
import {
  MoodCard,
  Sleep,
  Breathe,
  offset,
  moods,
  tones,
} from "@/components/Wellbeing";
import { db, newId, type Journal } from "@/db/db";
import { dayKey, longDate } from "@/lib/clock";

const prompts = [
  "What made you smile today?",
  "What would you like to make room for?",
  "When did you feel most like yourself?",
  "What surprised you today?",
  "What did you learn about yourself?",
  "Who made your day a little easier?",
  "What would you like to take into tomorrow?",
];

function Reflection({ date, entry }: { date: string; entry?: Journal }) {
  const prompt = entry?.prompt ?? prompts[new Date(date + "T12:00").getDay()];
  const [status, setStatus] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const pending = useRef(0);
  useEffect(() => {
    if (
      field.current &&
      !pending.current &&
      field.current.value !== (entry?.text ?? "")
    )
      field.current.value = entry?.text ?? "";
  }, [entry?.text]);
  async function write(value: string, index?: number) {
    pending.current++;
    setStatus("Saving…");
    try {
      await db.transaction("rw", db.journal, async () => {
        const old = await db.journal.where({ date }).first();
        const goodThings = [...(old?.goodThings ?? [])];
        if (index !== undefined) goodThings[index] = value;
        await db.journal.put({
          id: old?.id ?? newId(),
          date,
          prompt,
          goodThings,
          text: index === undefined ? value : (old?.text ?? ""),
          updatedAt: Date.now(),
        });
      });
      if (pending.current === 1) setStatus("Saved");
    } catch {
      setStatus("Could not save. Try again.");
    } finally {
      pending.current--;
    }
  }
  return (
    <section className="card wellness reflection">
      <div className="well-head">
        <h2>My journal</h2>
        <small role="status">{status}</small>
      </div>
      <label>
        {prompt}
        <textarea
          ref={field}
          aria-label="Journal entry"
          defaultValue={entry?.text ?? ""}
          placeholder="Write a line or a whole page…"
          onChange={(e) => {
            write(e.target.value);
          }}
        />
      </label>
      <h3 className="font-serif text-xl">Three good things</h3>
      {[0, 1, 2].map((i) => (
        <label className="good-thing" key={i}>
          <span>{i + 1}</span>
          <input
            aria-label={"Good thing " + (i + 1)}
            defaultValue={entry?.goodThings[i] ?? ""}
            onChange={(e) => {
              write(e.target.value, i);
            }}
          />
        </label>
      ))}
      <p className="label mt-4">Changes save automatically on this device.</p>
    </section>
  );
}

export default function JournalPage() {
  const { now, settings } = useApp();
  const today = now ? dayKey(now) : "";
  const [selected, select] = useState("");
  const date = selected || today;
  const first = date.slice(0, 7) + "-01";
  const month = useLiveQuery(async () => {
    if (!date) return;
    const range = date.slice(0, 7);
    const [feelings, entries, water, sessions] = await Promise.all([
      db.moods.where("date").startsWith(range).toArray(),
      db.journal.where("date").startsWith(range).toArray(),
      db.water.where({ date }).first(),
      db.breaths.where({ date }).toArray(),
    ]);
    return { date, feelings, entries, water, sessions };
  }, [date]);
  if (!date) return null;
  const d = new Date(date + "T12:00");
  const firstDay = new Date(first + "T12:00");
  const count = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  const entry = month?.entries.find((e) => e.date === date);
  return (
    <div className="journal-page">
      <header className="well-head flex-wrap gap-3">
        <div>
          <h1 className="font-serif text-4xl">Journal</h1>
          <p className="label mt-2">{longDate(d)}</p>
        </div>
        <div className="flex gap-2">
          <button className="plan-primary" onClick={() => select("")}>
            Today
          </button>
          <input
            aria-label="Journal date"
            className="bg-card rounded-xl px-2"
            type="date"
            max={today}
            value={date}
            onChange={(e) => {
              if (e.target.value && e.target.value <= today)
                select(e.target.value);
            }}
          />
        </div>
      </header>
      <div className="journal-grid">
        <div className="space-y-5">
          <MoodCard key={date} date={date} />
          {month?.date === date && (
            <Reflection key={"entry-" + date} entry={entry} date={date} />
          )}
        </div>
        <div className="space-y-5">
          <section className="card wellness">
            <div className="well-head">
              <button
                aria-label="Previous month"
                onClick={() => select(offset(first, -1))}
              >
                ‹
              </button>
              <h2>
                {d.toLocaleDateString("en", { month: "long", year: "numeric" })}
              </h2>
              <button
                disabled={first.slice(0, 7) === today.slice(0, 7)}
                aria-label="Next month"
                onClick={() => select(offset(first, count))}
              >
                ›
              </button>
            </div>
            <div className="mood-month">
              {Array.from({ length: 7 }, (_, i) => (
                <span key={i}>{"SMTWTFS"[(i + settings.weekStart) % 7]}</span>
              ))}
              {Array.from({ length: count }, (_, i) => {
                const stamp = offset(first, i),
                  m = month?.feelings.find((r) => r.date === stamp);
                const has = month?.entries.some((r) => r.date === stamp);
                return (
                  <button
                    key={stamp}
                    aria-label={
                      stamp +
                      (m ? " " + moods[m.face - 1] : "") +
                      (has ? " journal" : "")
                    }
                    aria-pressed={stamp === date}
                    disabled={stamp > today}
                    onClick={() => select(stamp)}
                    style={{
                      gridColumnStart:
                        i === 0
                          ? ((firstDay.getDay() + 7 - settings.weekStart) % 7) +
                            1
                          : undefined,
                      background: m ? tones[m.face - 1] : undefined,
                      color: m ? "#322a27" : undefined,
                    }}
                  >
                    {i + 1}
                    {has && <i />}
                  </button>
                );
              })}
            </div>
            <p className="label text-center">
              Colour shows mood · A dot marks a journal entry
            </p>
            <div className="well-head mt-4 text-sm">
              <span>{month?.water?.glasses ?? 0} glasses of water</span>
              <span>
                {month?.sessions.reduce((a, b) => a + b.minutes, 0) ?? 0} min
                breathing
              </span>
            </div>
          </section>
          <Sleep date={date} key={date} />
        </div>
      </div>
      <div className="journal-grid">
        <Breathe date={today} />
        <section className="card wellness">
          <h2>Entries this month</h2>
          {!month?.entries.length && (
            <p className="label mt-4">Your reflections will appear here.</p>
          )}
          {month?.entries
            .slice()
            .reverse()
            .map((e) => (
              <button
                className="entry-line"
                key={e.id}
                onClick={() => {
                  select(e.date);
                  window.scrollTo(0, 0);
                }}
              >
                <small>{e.date}</small>
                <span className="truncate">
                  {e.text || e.goodThings.filter(Boolean).join(" · ")}
                </span>
              </button>
            ))}
        </section>
      </div>
    </div>
  );
}
