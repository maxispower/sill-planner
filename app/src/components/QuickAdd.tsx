"use client";
import { areas, title as areaName } from "@/lib/week";
import type { Area } from "@/db/db";
import { useApp } from "./AppProvider";
import { categories } from "@/lib/ledger";
import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { captureLine, kinds, type Draft, type Kind } from "@/lib/capture";
import { moods } from "./Wellbeing";
import { currencyOf } from "@/lib/currency";
import { saveCapture } from "@/lib/saveCapture";
import Link from "next/link";

export function openQuick() {
  window.dispatchEvent(new Event("quick-add"));
}
export function QuickAdd() {
  const currency = currencyOf(useApp().settings);
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [groups, setGroups] = useState<{ line: string; drafts: Draft[] }[]>([]);
  const rows = groups.flatMap((g) => g.drafts);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{
    message: string;
    undo?: () => Promise<void>;
    calendar?: boolean;
    focus?: Draft;
  }>();
  const habits =
    useLiveQuery(() => db.habits.where("archived").equals(0).toArray()) ?? [];
  const books =
    useLiveQuery(() => db.books.filter((b) => !b.deletedAt && b.status !== "done").toArray()) ?? [];
  useEffect(() => {
    const open = () => ref.current?.showModal();
    function shortcut(e: KeyboardEvent) {
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key.toLowerCase() === "k" &&
        !document.querySelector("dialog[open]")
      ) {
        e.preventDefault();
        open();
      }
    }
    window.addEventListener("quick-add", open);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("quick-add", open);
      window.removeEventListener("keydown", shortcut);
    };
  }, []);
  useEffect(() => {
    if (notice) {
      const id = setTimeout(() => setNotice(undefined), 12000);
      return () => clearTimeout(id);
    }
  }, [notice]);
  function change(value: string) {
    setText(value);
    setError("");
    setGroups(
      value
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((line, i) =>
          line === groups[i]?.line
            ? groups[i]
            : { line, drafts: captureLine(line, new Date(), habits, books) },
        ),
    );
  }
  return (
    <>
      <button
        className="quick-launch"
        onClick={openQuick}
        aria-label="Quick add"
        title="Quick add (Ctrl or Command + K)"
      >
        <b>＋</b> <span>Quick add</span>
        <kbd>⌘ / Ctrl K</kbd>
      </button>
      <dialog className="card planner-dialog" ref={ref}>
        <form
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy || !rows.length) return;
            setBusy(true);
            try {
              const undo = await saveCapture(rows);
              setNotice({
                message:
                  rows.length === 1
                    ? "Saved to " + rows[0].kind
                    : rows.length + " items saved",
                undo,
                focus: rows.find((r) => r.kind === "Calendar"),
                calendar: rows.some(
                  (r) => r.kind === "Calendar" || r.kind === "To-do",
                ),
              });
              change("");
              ref.current?.close();
            } catch (err) {
              setError(
                err instanceof Error
                  ? err.message
                  : "Could not save. Try again.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          <div className="flex justify-between">
            <h2 className="font-serif text-2xl">Quick add</h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => ref.current?.close()}
            >
              ✕
            </button>
          </div>
          <p className="label">
            Write it like you would say it. Use a new line or &ldquo;and&rdquo; for more
            than one thing. Check the details before saving.
          </p>
          <textarea
            autoFocus
            aria-label="Quick add text"
            rows={4}
            placeholder={"Dentist Friday 3pm\nGroceries $42\nRenew passport"}
            value={text}
            onChange={(e) => change(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
          />
          {rows.map((d, i) => {
            function patch(p: Partial<Draft>) {
              setError("");
              let n = 0;
              setGroups(
                groups.map((g) => ({
                  ...g,
                  drafts: g.drafts.map((v) => (n++ === i ? { ...v, ...p } : v)),
                })),
              );
            }
            return (
              <div className="capture-row" key={i}>
                <select
                  aria-label="Destination"
                  value={d.kind}
                  onChange={(e) => patch({ kind: e.target.value as Kind })}
                >
                  {kinds.map((k) => (
                    <option
                      key={k}
                      disabled={
                        (k === "Habit" && !habits.length) ||
                        (k === "Reading" && !books.length)
                      }
                    >
                      {k}
                    </option>
                  ))}
                </select>
                {d.kind === "Habit" ? (
                  <select
                    aria-label="Habit"
                    required
                    value={d.habitId}
                    onChange={(e) => patch({ habitId: e.target.value })}
                  >
                    <option value="">Choose habit</option>
                    {habits.map((h) => (
                      <option key={h.id} value={h.id}>
                        {h.name}
                      </option>
                    ))}
                  </select>
                ) : d.kind === "Mood" ? (
                  <select
                    aria-label="Mood"
                    value={d.face}
                    onChange={(e) => patch({ face: +e.target.value })}
                  >
                    {moods.map((m, j) => (
                      <option key={m} value={j + 1}>
                        {m}
                      </option>
                    ))}
                  </select>
                ) : d.kind === "Sleep" ? (
                  <label>
                    Hours slept
                    <input
                      type="number"
                      required
                      min="0.5"
                      max="24"
                      step="0.5"
                      value={d.hours || ""}
                      onChange={(e) => patch({ hours: +e.target.value })}
                    />
                  </label>
                ) : d.kind === "Reading" ? (
                  <>
                    <select
                      aria-label="Book"
                      required
                      value={d.bookId}
                      onChange={(e) => patch({ bookId: e.target.value })}
                    >
                      <option value="">Choose book</option>
                      {books.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.title}
                        </option>
                      ))}
                    </select>
                    <label>
                      Pages read
                      <input
                        type="number"
                        required
                        min="1"
                        max="5000"
                        value={d.pages || ""}
                        onChange={(e) => patch({ pages: +e.target.value })}
                      />
                    </label>
                  </>
                ) : (
                  <input
                    aria-label="Title"
                    required
                    pattern=".*\S.*"
                    value={d.title}
                    onChange={(e) => patch({ title: e.target.value })}
                  />
                )}
                {d.kind === "Calendar" && (
                  <>
                    <input
                      aria-label="Date"
                      type="date"
                      required
                      value={d.date}
                      onChange={(e) => patch({ date: e.target.value })}
                    />
                    <label>
                      <input
                        type="checkbox"
                        checked={d.allDay}
                        onChange={(e) => patch({ allDay: e.target.checked })}
                      />{" "}
                      All day
                    </label>
                    {!d.allDay && (
                      <>
                        <input
                          aria-label="Start"
                          required
                          type="time"
                          value={d.clock}
                          onChange={(e) => patch({ clock: e.target.value })}
                        />
                        <label>
                          Minutes
                          <input
                            required
                            type="number"
                            min="1"
                            max="1440"
                            value={d.minutes || ""}
                            onChange={(e) =>
                              patch({ minutes: +e.target.value })
                            }
                          />
                        </label>
                      </>
                    )}
                  </>
                )}
                {["To-do", "Calendar", "Note"].includes(d.kind) && (
                  <label>
                    Life area
                    <select
                      value={d.area ?? ""}
                      onChange={(e) =>
                        patch({ area: (e.target.value as Area) || undefined })
                      }
                    >
                      <option value="">Unassigned</option>
                      {areas.map((a) => (
                        <option key={a} value={a}>
                          {areaName(a)}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {d.kind === "To-do" && (
                  <label>
                    Due (optional)
                    <input
                      type="date"
                      value={d.due}
                      onChange={(e) => patch({ due: e.target.value })}
                    />
                  </label>
                )}
                {["Income", "Expense"].includes(d.kind) && (
                  <label>
                    Category
                    <select
                      value={d.category}
                      onChange={(e) => patch({ category: e.target.value })}
                    >
                      {categories.map((c) => (
                        <option key={c}>{c}</option>
                      ))}
                    </select>
                  </label>
                )}
                {["Expense", "Income", "Water"].includes(d.kind) && (
                  <label>
                    {d.kind === "Water"
                      ? "Glasses"
                      : "Amount (" + currency + ")"}
                    <input
                      type="number"
                      required
                      max={d.kind === "Water" ? undefined : 99999999999}
                      min={d.kind === "Water" ? 1 : 0.01}
                      step={d.kind === "Water" ? 1 : 0.01}
                      value={d.amount || ""}
                      onChange={(e) => patch({ amount: +e.target.value })}
                    />
                  </label>
                )}
              </div>
            );
          })}
          {rows.some((r) => r.kind === "Expense" || r.kind === "Income") && (
            <p className="label">
              All amounts save in {currency}. No currency conversion.
            </p>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="sticky bottom-0 bg-card py-2 flex justify-between items-center">
            <button type="button" onClick={() => change("")}>
              Clear
            </button>
            <button disabled={busy || !rows.length} className="plan-primary">
              Save {rows.length || ""} {rows.length === 1 ? "item" : "items"}
            </button>
          </div>
        </form>
      </dialog>
      {notice && (
        <div role="status" className="plan-notice card">
          {notice.message}
          {notice.calendar && (
            <Link
              href="/calendar/"
              onClick={() => {
                if (notice.focus) {
                  const { date, clock, allDay } = notice.focus;
                  sessionStorage.setItem(
                    "week-focus",
                    JSON.stringify({ date, clock: allDay ? "08:00" : clock }),
                  );
                  window.dispatchEvent(new Event("week-focus"));
                }
                setNotice(undefined);
              }}
            >
              Calendar
            </Link>
          )}
          {notice.undo && (
            <button
              onClick={async () => {
                try {
                  await notice.undo?.();
                  setNotice({ message: "Undone" });
                } catch {
                  setNotice({ message: "Items have changed. Undo cancelled." });
                }
              }}
            >
              Undo
            </button>
          )}
          <button aria-label="Dismiss" onClick={() => setNotice(undefined)}>
            ✕
          </button>
        </div>
      )}
    </>
  );
}
