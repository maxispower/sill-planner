"use client";
import { useLiveQuery } from "dexie-react-hooks";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { db } from "@/db/db";
import { habitStats, medals } from "@/lib/rewards";
import { dayKey } from "@/lib/clock";
import { useApp } from "./AppProvider";
import Link from "next/link";
import "./progress.css";

async function progress(today: string) {
  const [
    habits,
    checks,
    books,
    journal,
    mood,
    sleep,
    breath,
    water,
    budgets,
    visions,
    tasks,
    trophies,
  ] = await Promise.all([
    db.habits.toArray(),
    db.checkins.toArray(),
    db.books.toArray(),
    db.journal.toArray(),
    db.moods.toArray(),
    db.sleep.toArray(),
    db.breaths.toArray(),
    db.water.toArray(),
    db.budgets.toArray(),
    db.visions.count(),
    db.tasks.toArray(),
    db.trophies.toArray(),
  ]);
  const stats = habitStats(habits, checks, today);
  const awards = medals({
    checkins: stats.total,
    streak: stats.best,
    days: stats.days.size,
    books: books.filter((r) => !r.deletedAt && r.status === "done").length,
    journal: journal.filter(
      (r) =>
        !r.deletedAt && (r.text.trim() || r.goodThings.some((s) => s?.trim())),
    ).length,
    mood: mood.filter((r) => !r.deletedAt).length,
    sleep: sleep.filter((r) => !r.deletedAt).length,
    breath: breath.reduce((n, r) => n + (r.deletedAt ? 0 : r.minutes), 0),
    water: water.filter((r) => !r.deletedAt && r.glasses > 0).length,
    budget: new Set(
      budgets.filter((r) => !r.deletedAt && r.limit > 0).map((r) => r.month),
    ).size,
    vision: visions,
    tasks: tasks.filter((t) => !t.deletedAt && t.done).length,
  });
  const earned = new Map(trophies.map((t) => [t.key, t.unlockedAt]));
  return { ...stats, awards, earned, today };
}
type Progress = Awaited<ReturnType<typeof progress>>;
const Context = createContext<Progress | undefined>(undefined);
export function useRewards() {
  return useContext(Context);
}
export function Rewards({ children }: { children: ReactNode }) {
  const { now } = useApp();
  const today = now ? dayKey(now) : "";
  const state = useLiveQuery(
    () => (today ? progress(today) : undefined),
    [today],
  );
  const [toast, show] = useState("");
  useEffect(() => {
    if (!state) return;
    const fresh = state.awards.filter(
      (a) => a.count >= a.goal && !state.earned.has(a.key),
    );
    if (!fresh.length) return;
    db.transaction("rw", db.trophies, async () => {
      const added = [];
      for (const a of fresh) {
        if (await db.trophies.where({ key: a.key }).first()) continue;
        const time = Date.now();
        await db.trophies.add({
          id: a.key,
          key: a.key,
          updatedAt: time,
          unlockedAt: time,
        });
        added.push(a.name);
      }
      return added;
    })
      .then((names) => {
        if (names.length)
          show(names.length > 1 ? names.length + " trophies earned" : names[0]);
      })
      .catch(() => show("Could not save trophies"));
  }, [state]);
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => show(""), 4800);
      return () => clearTimeout(timer);
    }
  }, [toast]);
  return (
    <Context.Provider value={state}>
      {children}
      {toast && (
        <aside className="reward-toast card" role="status">
          <Link onClick={() => show("")} href="/forest/#trophies">
            ✦ {toast}
          </Link>
          <button aria-label="Dismiss trophy" onClick={() => show("")}>
            ✕
          </button>
        </aside>
      )}
    </Context.Provider>
  );
}
