"use client";
/* Local-first database (IndexedDB via Dexie). String ids + updatedAt/deletedAt on every row so sync can merge later. */
import { Dexie, type EntityTable } from "dexie";
import type { ThemeChoice } from "@/lib/themes";
import type { PlantType } from "@/lib/art";

type Base = { id: string; updatedAt: number; deletedAt?: number };
export type Area = "body" | "mind" | "home" | "work" | "people" | "money";

export type Habit = Base & { name: string; plantType: PlantType; area?: Area; days: number[]; perWeek?: number; target: number; unit?: string; order: number; archived: 0 | 1; createdAt: number };
export type Checkin = Base & { habitId: string; date: string; value: number; note?: string };
export type RestDay = Base & { habitId: string; date: string; kind: "earned" | "spent" };
export type CalEvent = Base & { title: string; start: number; end: number; allDay: boolean; area?: Area; repeat?: string; notes?: string };
export type Task = Base & { title: string; due?: string; list: "inbox" | "today" | "someday"; goalId?: string; milestoneId?: string; area?: Area; done: 0 | 1; doneAt?: number };
export type Goal = Base & { dream?: {start:string;vision:string; habit?:string; target:number; deadline:string}; title: string; year: number; milestones?: {id:string;label:string;done:boolean;due?:string;doneAt?:number}[]; area?: Area; nextStep?: string; progress: number };
export type Journal = Base & { date: string; text: string; prompt?: string; goodThings: string[] };
export type Mood = Base & { date: string; face: number; energy: number };
export type Sleep = Base & { date: string; hours: number; quality?: number };
export type Water = Base & { date: string; glasses: number };
export type Breath = Base & { date: string; minutes: number };
export type Money = Base & { date: string; amount: number; type: "in" | "out"; category: string; note?: string };
export type Budget = Base & { month: string; category: string; limit: number };
export type Book = Base & { title: string; author?: string; pages: number; pagesRead: number; colour: string; status: "reading" | "done" | "want"; startedAt?: number; finishedAt?: number };
export type ReadingLog = Base & { bookId: string; date: string; pages: number };
export type Vision = Base & { paper?:number; image?: Blob; art?: number; tilt?: number; large?: boolean; taskId?: string; caption: string; nextStep?: string; order: number };
export type Note = Base & { title: string; body: string; pinned?: boolean; color?: number; area?: Area; tags: string[] };
export type Reset = Base & { weekStart: string; wentWell: string; canWait: string; nextWeek: string; step?: number; finishedAt?: number; focus?: Area; taskIds?: Record<string,string> };
export type Trophy = Base & { key: string; unlockedAt: number };
export type Settings = Base & { boardStyle?:number; curtains?:boolean; room?:string; rain?:boolean; lamp?:boolean; goals?: Partial<Record<Area,number>>; currency?: string; wallpaper?: string; compactRail?: boolean; hiddenWidgets?: string[]; name: string; theme: ThemeChoice; accent?: string; sounds: boolean; onboarded?: boolean; waterGoal: number; weekStart: 0 | 1 };

export type Activity = Base & { date:string; minutes?:number; goal?:string; amount?:number; energy?:number; picks?:string[] };
export const db = new Dexie("sill") as Dexie & {
  activities: EntityTable<Activity,"id">;
  erased: EntityTable<Base & {table:string;key:string},"id">;
  habits: EntityTable<Habit, "id">;
  checkins: EntityTable<Checkin, "id">;
  restDays: EntityTable<RestDay, "id">;
  events: EntityTable<CalEvent, "id">;
  tasks: EntityTable<Task, "id">;
  goals: EntityTable<Goal, "id">;
  journal: EntityTable<Journal, "id">;
  moods: EntityTable<Mood, "id">;
  sleep: EntityTable<Sleep, "id">;
  water: EntityTable<Water, "id">;
  breaths: EntityTable<Breath, "id">;
  money: EntityTable<Money, "id">;
  budgets: EntityTable<Budget, "id">;
  books: EntityTable<Book, "id">;
  readingLogs: EntityTable<ReadingLog, "id">;
  visions: EntityTable<Vision, "id">;
  notes: EntityTable<Note, "id">;
  resets: EntityTable<Reset, "id">;
  trophies: EntityTable<Trophy, "id">;
  settings: EntityTable<Settings, "id">;
};

db.version(1).stores({
  habits: "id, order, archived, updatedAt",
  checkins: "id, habitId, date, [habitId+date], updatedAt",
  restDays: "id, habitId, date, updatedAt",
  events: "id, start, end, updatedAt",
  tasks: "id, list, due, goalId, done, updatedAt",
  goals: "id, year, updatedAt",
  journal: "id, &date, updatedAt",
  moods: "id, &date, updatedAt",
  sleep: "id, &date, updatedAt",
  water: "id, &date, updatedAt",
  breaths: "id, date, updatedAt",
  money: "id, date, type, category, updatedAt",
  budgets: "id, month, [month+category], updatedAt",
  books: "id, status, updatedAt",
  readingLogs: "id, bookId, date, updatedAt",
  visions: "id, order, updatedAt",
  notes: "id, *tags, updatedAt",
  resets: "id, &weekStart, updatedAt",
  trophies: "id, &key, updatedAt",
  settings: "id",
});

db.version(2).stores({erased:"id, updatedAt"});
db.version(3).stores({activities:"id,date,goal"});
export function erase(table:string,id:string){
 const t=db.table(table);
 return db.transaction("rw",t,db.erased,async()=>{
 const row=await t.get(id);
 if(!row)return;
 await db.erased.put({id:JSON.stringify([table,id]),key:id,table,updatedAt:Date.now()});
 await t.delete(id);
 })
}
export const newId = () => crypto.randomUUID();

export const SETTINGS_ID = "me";
export const DEFAULT_SETTINGS: Settings = { id: SETTINGS_ID, updatedAt: 0, name: "", theme: "auto", sounds: false, waterGoal: 8, weekStart: 1 };

export async function saveSettings(patch: Partial<Settings>) {
  // One read-write transaction, so two quick saves (name, then theme) can never overwrite each other.
  const next = await db.transaction("rw", db.settings, async () => {
    const cur = (await db.settings.get(SETTINGS_ID)) ?? DEFAULT_SETTINGS;
    const row = { ...cur, ...patch, id: SETTINGS_ID, updatedAt: Date.now() };
    await db.settings.put(row);
    return row;
  });
  if (patch.theme) localStorage.setItem("sill-theme", patch.theme);
  return next;
}

export function imageData(blob: Blob) {
 return new Promise<string>((resolve,reject)=>{
 const reader=new FileReader();
 reader.onload=()=>resolve(String(reader.result));
 reader.onerror=()=>reject(reader.error);
 reader.readAsDataURL(blob);
 });
}
export async function exportAll() {
  const out: Record<string, unknown> = { app: "sill", version: 1, exportedAt: new Date().toISOString() };
  for (const t of db.tables) {
    if(t.name==="erased")continue;
    const rows = await t.toArray();
    out[t.name] = t.name === "visions" ? await Promise.all(rows.map(async (r: Vision) => ({ ...r, image: r.image ? await imageData(r.image) : undefined }))) : rows;
  }
  return out;
}


