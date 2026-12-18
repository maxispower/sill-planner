import { categoryFor } from "./ledger.ts";
import { parse } from "chrono-node";
import type { Habit, Area, Book } from "../db/db";

export const key = (d: Date) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const time = (d: Date) => d.toTimeString().slice(0, 5);
export const kinds = [
  "Calendar",
  "To-do",
  "Expense",
  "Income",
  "Water",
  "Habit",
  "Journal",
  "Note",
  "Mood",
  "Sleep",
  "Reading",
] as const;
export type Kind = (typeof kinds)[number];
/* ---------- smarter rules (no AI): mood, sleep, reading, loose habit names ---------- */
const MOOD_WORDS: [number, RegExp][] = [
  [5, /^(?:great|amazing|awesome|fantastic|wonderful|excellent|brilliant)$/],
  [4, /^(?:good|happy|nice|well|cheerful)$/],
  [3, /^(?:okay|ok|fine|meh|alright|so-so|average)$/],
  [2, /^(?:low|sad|down|tired|bad|stressed|anxious|blue)$/],
  [1, /^(?:rough|awful|terrible|horrible|miserable|exhausted|awful)$/],
];
/** "feeling great", "I'm tired", "mood: okay" -> 1 (Rough) to 5 (Great). */
export function moodOf(raw: string) {
  const m = raw
    .trim()
    .toLowerCase()
    .match(
      /^(?:mood:?\s*|(?:i\s+)?(?:feel|feeling|felt)\s+|i'?m\s+(?:feeling\s+)?|i\s+am\s+(?:feeling\s+)?)?(?:so\s+|very\s+|really\s+|pretty\s+|quite\s+)?([a-z-]+)(?:\s+today)?[.!]*$/,
    );
  if (!m) return 0;
  return MOOD_WORDS.find(([, re]) => re.test(m[1]))?.[0] ?? 0;
}
/** "slept 7 hours", "sleep 6.5h", "8 hours of sleep" -> hours. */
export function sleepOf(raw: string) {
  const m = raw.match(
    /\b(?:slept|sleep)\b(?:\s+(?:for|about|around|only))?\s+(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\b|\b(\d+(?:\.\d+)?)\s*(?:h|hrs?|hours?)\s+(?:of\s+)?sleep\b/i,
  );
  const h = Number(m?.[1] ?? m?.[2]);
  return m && h > 0 && h <= 24 ? h : 0;
}
/** "read 20 pages", "read 15 pages of The Salt Road" -> pages and book title. */
export function readingOf(raw: string) {
  const m = raw.match(
    /^(?:i\s+)?read\s+(\d{1,4})\s+pages?\b(?:\s+(?:of|in|from)\s+(.+?))?[.!]*$/i,
  );
  return m ? { pages: Number(m[1]), book: m[2]?.trim() ?? "" } : undefined;
}
export function bookFor(books: Book[], title: string) {
  const t = title.toLowerCase().replace(/^the\s+/, "");
  const live = books.filter((b) => !b.deletedAt);
  return (
    (t && live.find((b) => b.title.toLowerCase().includes(t))) ||
    live
      .filter((b) => b.status === "reading")
      .sort((a, b) => b.updatedAt - a.updatedAt)[0] ||
    undefined
  );
}
const STOP = new Set(
  "i my the a an did do done finished finish completed complete went go for to today just had some with check checked off in on of again this that at now earlier tonight yesterday".split(
    " ",
  ),
);
const stem = (w: string) =>
  w.length > 4 ? w.replace(/ied$/, "y").replace(/(?:ing|ed|es|s)$/, "") : w;
const words = (s: string) =>
  s
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w && !STOP.has(w))
    .map(stem);
/** "did my walk", "walked", "morning walk done" -> the habit it means. */
export function habitFor(raw: string, habits: Habit[]) {
  const exact = habits.find((h) => h.name.toLowerCase() === raw.trim().toLowerCase());
  if (exact) return exact;
  const said = words(raw);
  if (!said.length) return undefined;
  const signal =
    /^(?:i\s+)?(?:did|done|finished|completed|checked off|went)\b|\b(?:done|finished|completed)[.!]*$/i.test(
      raw.trim(),
    );
  let best: Habit | undefined, score = 0;
  for (const h of habits) {
    const name = words(h.name);
    if (!name.length) continue;
    const hit = said.filter((w) => name.includes(w)).length;
    const all = name.every((w) => said.includes(w)) && said.every((w) => name.includes(w));
    const ok = signal ? hit > 0 && said.every((w) => name.includes(w)) : all;
    if (ok && hit / name.length > score) {
      best = h;
      score = hit / name.length;
    }
  }
  return best;
}

export function capture(raw: string, now: Date, habits: Habit[], books: Book[] = []) {
  const habit = habitFor(raw, habits);
  const mood = moodOf(raw);
  const sleep = sleepOf(raw);
  const reading = readingOf(raw);
  const book = reading ? bookFor(books, reading.book) : undefined;
  const money = raw
    .replace(/(\d),(?=\d{3}\b)/g, "$1")
    .match(
      /(?:[$₹£€]\s*|\b(?:spent|paid|earned|received|inr|rs\.?)\s+)(\d+(?:\.\d+)?)|(\d+(?:\.\d+)?)\s*(?:dollars?|rupees?|inr|usd)\b/i,
    );
  const water = raw.match(
    /\b(?:(\d+)\s+glasses?\b|(?:drank|drink)\s+(?:some\s+)?water|water\s*(\d+)|a glass of water)/i,
  );
  const duration = raw.match(
    /\bfor\s+(\d+)\s*(minutes?|mins?|m|hours?|hrs?|h)\b/i,
  );
  const source = duration ? raw.replace(duration[0], "").trim() : raw;
  const result = parse(source, now, { forwardDate: true })[0];
  const start = result?.start.date() ?? now;
  const timed = result?.start.isCertain("hour");
  const kind: Kind = /^note:/i.test(raw)
    ? "Note"
    : money
      ? /\b(earned|income|received|salary)\b/i.test(raw)
        ? "Income"
        : "Expense"
      : water
        ? "Water"
        : habit
          ? "Habit"
          : /^journal:/i.test(raw)
            ? "Journal"
            : reading
              ? "Reading"
              : sleep
                ? "Sleep"
                : mood
                  ? "Mood"
                  : result
              ? "Calendar"
              : /^(?:i\s+)?(?:feel|feeling|felt|happy|sad|anxious|grateful)\b/i.test(
                    raw,
                  )
                ? "Journal"
                : "To-do";
  const title =
    kind === "Calendar" && result
      ? source.replace(result.text, "").trim() || raw
      : raw.replace(/^(?:note|journal):\s*/i, "");
  return {
    kind,
    category: categoryFor(raw),
    area: undefined as Area | undefined,
    title,
    date: key(kind === "Calendar" ? start : now),
    clock: timed ? time(start) : "09:00",
    allDay: !!result && !timed,
    minutes: duration
      ? Number(duration[1]) * (/^h/i.test(duration[2]) ? 60 : 1)
      : result?.end
        ? Math.round((+result.end.date() - +start) / 60000)
        : 60,
    amount: Number(money?.[1] || money?.[2] || water?.[1] || water?.[2] || 1),
    habitId: habit?.id ?? habits[0]?.id ?? "",
    due: "",
    face: mood || 4,
    hours: sleep || 8,
    pages: reading?.pages ?? 10,
    bookId: book?.id ?? "",
  };
}
export type Draft = ReturnType<typeof capture>;

/* Words that start a separate item: "Dentist fri 3pm and buy milk". */
const VERB =
  /^(?:buy|call|email|text|book|pay|send|pick|clean|fix|order|return|renew|finish|write|make|get|cook|wash|plan|check|read|drink|drank|spent|paid|did|slept|walk|go|went|feed|take|water)\b/i;
/**
 * One line can hold several things joined by "and", "&" or ";".
 * Parts are only split when each side clearly stands alone, so
 * "Lunch with Sam and Leo tomorrow" stays one plan.
 */
export function captureLine(line: string, now: Date, habits: Habit[], books: Book[] = []) {
  if (/^(?:note|journal):/i.test(line)) return [capture(line, now, habits, books)];
  const bits = line.split(/(\s*;\s*|\s+(?:and|&)\s+)/i);
  const strong = (k: Kind) => k !== "To-do" && k !== "Journal" && k !== "Note";
  const parts: string[] = [bits[0]];
  for (let i = 1; i < bits.length; i += 2) {
    const prev = parts[parts.length - 1], next = bits[i + 1] ?? "";
    const a = capture(prev, now, habits, books).kind, b = capture(next, now, habits, books).kind;
    const split =
      next.trim() !== "" &&
      ((strong(a) && strong(b)) ||
        (strong(a) && VERB.test(next.trim())) ||
        (strong(b) && VERB.test(prev.trim())) ||
        (VERB.test(prev.trim()) && VERB.test(next.trim()) && next.trim().split(/\s+/).length > 1));
    if (split) parts.push(next);
    else parts[parts.length - 1] = prev + bits[i] + next;
  }
  return parts.map((p) => p.trim()).filter(Boolean).map((p) => capture(p, now, habits, books));
}
