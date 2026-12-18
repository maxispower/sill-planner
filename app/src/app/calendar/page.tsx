"use client";
import { completeTask } from "@/db/milestones";
import { useRef, useState, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { useApp } from "@/components/AppProvider";
import { Tasks, fmt } from "@/components/Agenda";
import { db, newId, type CalEvent, type Area } from "@/db/db";
import { dayKey } from "@/lib/clock";
import { time } from "@/lib/capture";

const areas = {
  work: "#819dd7",
  body: "#77b69d",
  mind: "#af93d9",
  home: "#e3ae65",
  people: "#e78d93",
  money: "#63b7bb",
};
function shift(d: Date, n: number) {
  const copy = new Date(d);
  copy.setDate(copy.getDate() + n);
  return copy;
}
function at(d: Date, minutes: number) {
  const copy = new Date(d);
  copy.setHours(0, minutes, 0, 0);
  return +copy;
}
function minute(n: number) {
  const d = new Date(n);
  return d.getHours() * 60 + d.getMinutes();
}
const month = (d: Date) => d.toLocaleString("en", { month: "short" });
const weekday = (d: Date) => d.toLocaleString("en", { weekday: "short" });
type Item = CalEvent & { lane: number; columns: number };
function layout(events: CalEvent[]) {
  const result: Item[] = [];
  let group: Item[] = [];
  let until = 0;
  for (const e of events) {
    if (e.start >= until) group = [];
    let lane = 0;
    while (
      group.some(
        (o) =>
          o.lane === lane && Math.max(o.end, o.start + 25 * 60000) > e.start,
      )
    )
      lane++;
    const item = {
      ...e,
      lane,
      columns: Math.max(lane + 1, group[0]?.columns ?? 1),
    };
    group.push(item);
    result.push(item);
    for (const other of group) other.columns = item.columns;
    until = Math.max(until, e.end, e.start + 25 * 60000);
  }
  return result;
}
export default function Calendar() {
  const { now, settings } = useApp();
  const [view, changeView] = useState<"Day" | "Week" | "Month">("Week");
  const [selected, setSelected] = useState("");
  const [editing, setEditing] = useState<CalEvent>();
  const [error, setError] = useState("");
  const [target, setTarget] = useState("");
  const scroll = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    event: CalEvent;
    offset: number;
    resize: boolean;
  } | null>(null);
  const today = now ? dayKey(now) : "";
  const focus = new Date((selected || today || "2000-01-01") + "T00:00");
  const start = shift(focus, -((focus.getDay() - settings.weekStart + 7) % 7));
  const days = Array.from({ length: 7 }, (_, i) => shift(start, i));
  const first = new Date(focus.getFullYear(), focus.getMonth(), 1);
  const origin = shift(first, -((first.getDay() - settings.weekStart + 7) % 7));
  const last = new Date(focus.getFullYear(), focus.getMonth() + 1, 0);
  const length =
    Math.ceil((Math.round((+last - +origin) / 86400000) + 1) / 7) * 7;
  const monthDays = Array.from({ length }, (_, i) => shift(origin, i));
  const from = view === "Month" ? +origin : +start,
    to = view === "Month" ? +shift(origin, length) : +shift(start, 7);
  function turn(n: number) {
    if (view === "Month") {
      const target = new Date(focus.getFullYear(), focus.getMonth() + n, 1);
      target.setDate(
        Math.min(
          focus.getDate(),
          new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate(),
        ),
      );
      setSelected(dayKey(target));
    } else setSelected(dayKey(shift(focus, n * (view === "Day" ? 1 : 7))));
  }
  const events =
    useLiveQuery(
      () =>
        db.events
          .where("start")
          .below(to)
          .filter((e) => !e.deletedAt && e.end > from)
          .sortBy("start"),
      [from, to],
    ) ?? [];
  const tasks =
    useLiveQuery(() =>
      db.tasks.filter((t) => !!t.due && !t.deletedAt && !t.done).toArray(),
    ) ?? [];
  useEffect(() => {
    if (!today) return;
    if (scroll.current) scroll.current.scrollTop = 360;
    function jump() {
      const raw = sessionStorage.getItem("week-focus");
      if (!raw) return;
      sessionStorage.removeItem("week-focus");
      const { date, clock } = JSON.parse(raw);
      changeView("Week");
      setSelected(date);
      if (scroll.current)
        scroll.current.scrollTop = Math.max(
          0,
          minute(+new Date(date + "T" + clock)) - 90,
        );
    }
    jump();
    window.addEventListener("week-focus", jump);
    return () => window.removeEventListener("week-focus", jump);
  }, [today]);
  function create(day: Date, m = 540, allDay = false) {
    setError("");
    setEditing({
      id: "",
      title: "",
      start: at(day, allDay ? 0 : m),
      end: at(day, allDay ? 1440 : m + 60),
      allDay,
      updatedAt: 0,
      area: "work",
    });
  }
  useEffect(() => {
    if (view !== "Month" && scroll.current) scroll.current.scrollTop = 360;
  }, [view]);
  if (!now) return null;
  const heading =
    month(start) +
    " " +
    start.getDate() +
    " to " +
    (month(start) !== month(days[6]) ? month(days[6]) + " " : "") +
    days[6].getDate() +
    ", " +
    days[6].getFullYear();
  return (
    <div className="week-page" data-view={view}>
      <header className="flex flex-wrap items-center justify-between gap-4 mb-5">
        <div>
          <p className="label mb-1">Calendar</p>
          <h1 className="font-serif text-3xl">
            {view === "Week"
              ? heading
              : focus.toLocaleDateString(
                  "en",
                  view === "Month"
                    ? { month: "long", year: "numeric" }
                    : { weekday: "short", month: "long", day: "numeric" },
                )}
          </h1>
        </div>
        <div className="week-tools">
          <div className="view-switch">
            {(["Day", "Week", "Month"] as const).map((v) => (
              <button
                key={v}
                aria-pressed={view === v}
                onClick={() => changeView(v)}
              >
                {v}
              </button>
            ))}
          </div>
          <button
            aria-label={"Previous " + view.toLowerCase()}
            onClick={() => turn(-1)}
          >
            ‹
          </button>
          <button
            onClick={() => {
              setSelected(today);
              if (scroll.current)
                scroll.current.scrollTop = Math.max(0, minute(+now) - 130);
            }}
          >
            Today
          </button>
          <button
            aria-label={"Next " + view.toLowerCase()}
            onClick={() => turn(1)}
          >
            ›
          </button>
          <button className="plan-primary" onClick={() => create(focus)}>
            ＋ Event
          </button>
        </div>
      </header>
      {view === "Month" ? (
        <section className="card month-board">
          {days.map((d) => (
            <b key={+d}>{weekday(d)}</b>
          ))}
          {monthDays.map((d) => {
            const date = dayKey(d);
            const plans = events.filter(
              (e) => e.start < at(d, 1440) && e.end > +d,
            );
            const due = tasks.filter((t) => t.due === date);
            return (
              <div
                key={date}
                data-outside={d.getMonth() !== focus.getMonth()}
                data-current={date === today}
              >
                <button
                  className="month-date"
                  aria-label={"View " + date}
                  onClick={() => {
                    setSelected(date);
                    changeView("Day");
                  }}
                >
                  {d.getDate()}
                </button>
                <button
                  aria-label={"New event " + date}
                  className="month-new"
                  onClick={() => create(d)}
                >
                  ＋
                </button>
                {plans.slice(0, 3).map((e) => (
                  <button
                    className="month-event"
                    key={e.id}
                    title={e.title}
                    style={{
                      borderColor: areas[e.area ?? "work"],
                      background:
                        "color-mix(in srgb," +
                        areas[e.area ?? "work"] +
                        " 23%,var(--card))",
                    }}
                    onClick={() => {
                      setError("");
                      setEditing(e);
                    }}
                  >
                    {e.allDay ? "" : fmt(e.start) + " "}
                    {e.title}
                  </button>
                ))}
                {(due.length > 0 || plans.length > 3) && (
                  <button
                    className="month-count"
                    onClick={() => {
                      setSelected(date);
                      changeView("Day");
                    }}
                  >
                    {due.length
                      ? due.length + " to-do" + (due.length === 1 ? "" : "s")
                      : ""}{" "}
                    {plans.length > 3 ? "+" + (plans.length - 3) : ""}
                  </button>
                )}
              </div>
            );
          })}
        </section>
      ) : (
        <section className="card overflow-hidden">
          <div className="day-strip">
            <span className="label">Week</span>
            {days.map((d) => (
              <button
                key={+d}
                aria-pressed={+d === +focus}
                onClick={() => setSelected(dayKey(d))}
              >
                {weekday(d)}
                <b className={dayKey(d) === today ? "current" : ""}>
                  {d.getDate()}
                </b>
                <small>
                  {events.filter((e) => e.start < at(d, 1440) && e.end > +d)
                    .length || " "}
                </small>
              </button>
            ))}
          </div>
          <div className="week-grid all-day">
            <span>All day</span>
            {days.map((d) => (
              <div key={+d} data-focus={+d === +focus}>
                {events
                  .filter(
                    (e) => e.allDay && e.start < at(d, 1440) && e.end > +d,
                  )
                  .map((e) => (
                    <button
                      key={e.id}
                      className="day-note"
                      onClick={() => setEditing(e)}
                    >
                      {e.title}
                    </button>
                  ))}
                {tasks
                  .filter((t) => t.due === dayKey(d))
                  .map((t) => (
                    <button
                      className="day-note"
                      key={t.id}
                      onClick={() => completeTask(t, true)}
                    >
                      ○ {t.title}
                    </button>
                  ))}
                <button
                  className="w-full"
                  aria-label={"Add all day " + dayKey(d)}
                  onClick={() => create(d, 0, true)}
                >
                  ＋
                </button>
              </div>
            ))}
          </div>
          <div className="week-scroll" ref={scroll}>
            <div className="week-grid hours">
              <div>
                {Array.from({ length: 24 }, (_, i) => (
                  <div key={i} className="hour-label">
                    {i % 12 || 12}
                    {i < 12 ? " am" : " pm"}
                  </div>
                ))}
              </div>
              {days.map((d) => {
                const date = dayKey(d);
                const blocks = layout(
                  events.filter(
                    (e) => !e.allDay && e.start < at(d, 1440) && e.end > +d,
                  ),
                );
                return (
                  <div
                    key={date}
                    data-focus={+focus === +d}
                    className="day-column"
                    onDragOver={(e) => {
                      if (!drag.current) return;
                      e.preventDefault();
                      const m =
                        Math.round(
                          (e.clientY -
                            e.currentTarget.getBoundingClientRect().top -
                            drag.current.offset) /
                            15,
                        ) * 15;
                      setTarget(date + "|" + Math.min(1439, Math.max(0, m)));
                    }}
                    onDrop={async (e) => {
                      e.preventDefault();
                      const data = drag.current;
                      if (!data) return;
                      const { event, resize, offset } = data;
                      const m =
                        Math.round(
                          (e.clientY -
                            e.currentTarget.getBoundingClientRect().top -
                            offset) /
                            15,
                        ) * 15;
                      const n = at(
                        d,
                        Math.max(0, Math.min(resize ? 1440 : 1425, m)),
                      );
                      setTarget("");
                      drag.current = null;
                      if (resize && n <= event.start) return;
                      await db.events.update(event.id, {
                        ...(resize
                          ? { end: n }
                          : { start: n, end: n + event.end - event.start }),
                        updatedAt: Date.now(),
                      });
                    }}
                  >
                    {Array.from({ length: 24 }, (_, h) => (
                      <button
                        className="hour-slot"
                        key={h}
                        aria-label={"Add " + date + " " + h + ":00"}
                        onClick={(e) =>
                          create(
                            d,
                            h * 60 +
                              (e.detail &&
                              e.clientY -
                                e.currentTarget.getBoundingClientRect().top >=
                                30
                                ? 30
                                : 0),
                          )
                        }
                      />
                    ))}
                    {blocks.map(({ lane, columns, ...event }) => {
                      const top = event.start < +d ? 0 : minute(event.start);
                      const bottom =
                        event.end >= at(d, 1440) ? 1440 : minute(event.end);
                      return (
                        <button
                          className="event-block"
                          key={event.id}
                          draggable
                          title={
                            event.title +
                            " · " +
                            fmt(event.start) +
                            " to " +
                            fmt(event.end)
                          }
                          onDragStart={(e) => {
                            const resize =
                              (e.target as HTMLElement).dataset.resize ===
                              "true";
                            drag.current = {
                              event,
                              resize,
                              offset: resize
                                ? 0
                                : e.clientY -
                                  e.currentTarget.getBoundingClientRect().top,
                            };
                            e.dataTransfer.setData("text/plain", event.id);
                          }}
                          onDragEnd={() => {
                            drag.current = null;
                            setTarget("");
                          }}
                          onClick={() => {
                            setError("");
                            setEditing(event);
                          }}
                          style={{
                            top,
                            height: Math.max(24, bottom - top - 2),
                            left: "calc(" + (lane * 100) / columns + "% + 2px)",
                            width: "calc(" + 100 / columns + "% - 4px)",
                            borderColor: areas[event.area ?? "work"],
                            background:
                              "color-mix(in srgb," +
                              areas[event.area ?? "work"] +
                              " 33%,var(--card))",
                          }}
                        >
                          <strong>{event.title}</strong>
                          <small>
                            {fmt(event.start)} to {fmt(event.end)}
                          </small>
                          <span
                            draggable
                            data-resize="true"
                            className="resize-event"
                          />
                        </button>
                      );
                    })}
                    {date === today && (
                      <div
                        className="time-line"
                        style={{ top: minute(+now) }}
                      />
                    )}
                    {target.startsWith(date) && (
                      <div
                        className="time-line"
                        style={{ top: +target.split("|")[1] }}
                      >
                        {fmt(at(d, +target.split("|")[1]))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      )}
      {view === "Month" ? (
        <p className="label my-4">
          Select a date to see the full day, or use ＋ to add a plan.
        </p>
      ) : (
        <p className="label my-4">
          Choose a time to add a plan. Open an event to edit it, or drag it to a
          new time on desktop.
        </p>
      )}
      <Tasks
        date={dayKey(
          view === "Month" ? last : view === "Day" ? focus : days[6],
        )}
      />
      {editing && (
        <EventEditor
          event={editing}
          error={error}
          setError={setError}
          close={() => {
            setEditing(undefined);
            setError("");
          }}
          saved={(date) => {
            setSelected(date);
            setEditing(undefined);
          }}
        />
      )}
    </div>
  );
}

function EventEditor({
  event,
  error,
  setError,
  close,
  saved,
}: {
  event: CalEvent;
  error: string;
  setError: (v: string) => void;
  close: () => void;
  saved: (date: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [all, setAll] = useState(event.allDay);
  const [remove, setRemove] = useState(false);
  const [date, setDate] = useState(dayKey(new Date(event.start)));
  const [endDate, setEndDate] = useState(dayKey(new Date(event.end)));
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog ref={ref} onCancel={close} className="card planner-dialog">
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          const start = new Date(
            date + "T" + (all ? "00:00" : data.get("start")),
          );
          const end = all
            ? shift(start, 1)
            : new Date(endDate + "T" + data.get("end"));
          if (!(end > start)) return setError("Choose an end after the start.");
          try {
            const rows = Array.from(
              { length: Number(data.get("weeks") ?? 1) },
              (_, i) => ({
                ...event,
                id: event.id || newId(),
                updatedAt: Date.now(),
                title: String(data.get("title")).trim(),
                area: data.get("area") as Area,
                notes: String(data.get("notes")),
                start: +shift(start, 7 * i),
                end: +shift(end, 7 * i),
                allDay: all,
              }),
            );
            await db.transaction("rw", db.events, () =>
              db.events.bulkPut(rows),
            );
            saved(date);
          } catch {
            setError("Could not save this event. Try again.");
          }
        }}
      >
        <div className="flex justify-between">
          <h2 className="font-serif text-2xl">
            {event.id ? "Edit event" : "New event"}
          </h2>
          <button type="button" aria-label="Close" onClick={close}>
            ✕
          </button>
        </div>
        <label>
          Title
          <input
            required
            name="title"
            pattern=".*\S.*"
            defaultValue={event.title}
            placeholder="What’s planned?"
          />
        </label>
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={(e) => {
              setAll(e.target.checked);
              setEndDate(date);
            }}
          />{" "}
          All day
        </label>
        <div className="capture-row">
          <label>
            Start date
            <input
              required
              type="date"
              value={date}
              onChange={(e) => {
                if (date === endDate) setEndDate(e.target.value);
                setDate(e.target.value);
              }}
            />
          </label>
          {!all && (
            <>
              <label>
                Start time
                <input
                  type="time"
                  required
                  name="start"
                  defaultValue={
                    event.allDay ? "09:00" : time(new Date(event.start))
                  }
                />
              </label>
              <label>
                End date
                <input
                  required
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
              </label>
              <label>
                End time
                <input
                  type="time"
                  required
                  name="end"
                  defaultValue={
                    event.allDay ? "10:00" : time(new Date(event.end))
                  }
                />
              </label>
            </>
          )}
          <label>
            Area
            <select name="area" defaultValue={event.area ?? "work"}>
              {Object.keys(areas).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          {!event.id && (
            <label>
              Repeat
              <select name="weeks">
                <option value="1">Once</option>
                {[2, 4, 8, 12].map((n) => (
                  <option key={n} value={n}>
                    {n} weekly copies
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <label>
          Notes
          <textarea name="notes" defaultValue={event.notes} />
        </label>
        {error && <p role="alert">{error}</p>}
        <div className="flex justify-between">
          {event.id ? (
            <button
              type="button"
              onClick={async () => {
                if (!remove) return setRemove(true);
                await db.events.update(event.id, {
                  deletedAt: Date.now(),
                  updatedAt: Date.now(),
                });
                close();
              }}
            >
              {remove ? "Confirm delete" : "Delete"}
            </button>
          ) : (
            <button type="button" onClick={close}>
              Cancel
            </button>
          )}
          <button className="plan-primary">Save event</button>
        </div>
      </form>
    </dialog>
  );
}
