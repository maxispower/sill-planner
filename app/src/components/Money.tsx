"use client";
import { CURRENCIES, currencyOf } from "@/lib/currency";
import {erase} from "@/db/db";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { useApp } from "./AppProvider";
import { db, newId, saveSettings, type Money, type Budget } from "@/db/db";
import { dayKey } from "@/lib/clock";
import { ledger, categories } from "@/lib/ledger";
import "./progress.css";

function monthShift(month: string, delta: number) {
  const d = new Date(month + "-01T12:00");
  d.setMonth(d.getMonth() + delta);
  return dayKey(d).slice(0, 7);
}
const colors = [
  "#d88d65",
  "#829f85",
  "#859bc6",
  "#b289b4",
  "#e2b568",
  "#77b8b2",
  "#d77676",
  "#768391",
  "#ad977c",
];
export function Wallet({ compact = false }: { compact?: boolean }) {
  const { now, settings } = useApp();
  const [pick, choose] = useState("");
  const [editor, edit] = useState<Money | "budget">();
  const [filter, setFilter] = useState("All");
  const [query, search] = useState("");
  const today = now ? dayKey(now) : "";
  const month = pick || today.slice(0, 7);
  const data = useLiveQuery(async () => ({
    entries: await db.money.toArray(),
    budgets: await db.budgets.toArray(),
  }));
  if (!month || !data) return null;
  const currency = currencyOf(settings);
  const formatter = new Intl.NumberFormat(
    currency === "INR" ? "en-IN" : "en-US",
    {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    },
  );
  const fmt = (value: number) => formatter.format(value / 100);
  const { rows, income, spent, net, cap, left, breakdown } = ledger(
    month,
    data.entries,
    data.budgets,
  );
  const history = Array.from({ length: 6 }, (_, i) => {
    const m = monthShift(month, i - 5);
    return { m, ...ledger(m, data.entries, []) };
  });
  const peak = Math.max(1, ...history.flatMap((r) => [r.income, r.spent]));
  const name = new Date(month + "-01T12:00").toLocaleDateString("en", {
    month: "long",
    year: "numeric",
  });
  function add(type: "out" | "in") {
    edit({
      id: "",
      date: today.startsWith(month) ? today : month + "-01",
      type,
      category: type === "in" ? "Salary" : "Other",
      amount: 0,
      updatedAt: 0,
    });
  }
  const matching = rows.filter(
    (r) =>
      (filter === "All" || filter === r.type || filter === r.category) &&
      [r.note, r.category, r.amount]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const summary = (
    <section className="card tracker balance">
      <div className="track-row">
        <Link className="font-serif text-xl" href="/money/">
          Money ↗
        </Link>
        <span>{name}</span>
      </div>
      <p className="mt-6">
        {left === undefined
          ? "Net income"
          : left < 0
            ? "Over budget"
            : "Left in budget"}
      </p>
      <strong className="money-big">
        {fmt(left === undefined ? net : Math.abs(left))}
      </strong>
      {cap !== undefined && (
        <>
          <div className="meter">
            <i
              style={{
                width: Math.min(100, (spent / cap) * 100) + "%",
                background: spent > cap ? "#c86552" : "#64977c",
              }}
            />
          </div>
          <p className="mt-2 text-xs">
            {fmt(spent)} spent of {fmt(cap)}
          </p>
        </>
      )}
      <div className="track-row mt-5">
        {[
          ["Income", income],
          ["Spent", spent],
          ["Net", net],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <b className="block">{fmt(Number(v))}</b>
          </div>
        ))}
      </div>
      <div className="track-row mt-5">
        <button className="plan-primary" onClick={() => add("out")}>
          ＋ Expense
        </button>
        <button onClick={() => add("in")}>＋ Income</button>
        <button onClick={() => edit("budget")}>
          {cap ? "Edit budgets" : "Set budget"}
        </button>
      </div>
    </section>
  );
  const modal = editor && (
    <MoneyForm
      item={editor}
      month={month}
      budgets={data.budgets.filter((b) => b.month === month)}
      currency={currency}
      close={() => edit(undefined)}
      saved={(m) => {
        choose(compact ? "" : m);
        edit(undefined);
        setFilter("All");
        search("");
      }}
    />
  );
  if (compact)
    return (
      <>
        {summary}
        {modal}
      </>
    );
  return (
    <div className="tracker-page">
      <div className="track-row">
        <h1>Money</h1>
        <div className="track-row month-switch">
          <button
            aria-label="Previous month"
            onClick={() => choose(monthShift(month, -1))}
          >
            ‹
          </button>
          <input
            type="month"
            aria-label="Month"
            value={month}
            onChange={(e) => choose(e.target.value)}
          />
          <button
            aria-label="Next month"
            onClick={() => choose(monthShift(month, 1))}
          >
            ›
          </button>
          <button onClick={() => choose("")}>This month</button>
        </div>
      </div>
      <div className="tracker-pair">
        {summary}
        <section className="card tracker">
          <h2>Spending by category</h2>
          {!breakdown.length && (
            <p className="label mt-6">
              Add an expense or set category limits to start the chart.
            </p>
          )}
          {breakdown.map(({ category, used, limit }) => (
            <div key={category} className="mt-4">
              <div className="track-row">
                <button onClick={() => setFilter(category)}>{category}</button>
                <span>
                  {fmt(used)} {limit ? "/ " + fmt(limit) : ""}
                </span>
              </div>
              <div className="meter">
                <i
                  style={{
                    width:
                      Math.min(100, (100 * used) / (limit || spent || 1)) + "%",
                    background: colors[categories.indexOf(category)],
                  }}
                />
              </div>
              {limit && used > limit && (
                <small>{fmt(used - limit)} over limit</small>
              )}
            </div>
          ))}
          <p className="label mt-5">
            Bars show each limit used, or share of spending when no limit is
            set.
          </p>
        </section>
      </div>
      <section className="card tracker">
        <div className="track-row">
          <h2>Six months at a glance</h2>
          <div className="chart-key">
            <span>Income</span>
            <span>Spent</span>
          </div>
        </div>
        <div className="cash-chart">
          {history.map((h) => (
            <button
              key={h.m}
              onClick={() => choose(h.m)}
              aria-pressed={month === h.m}
              title={"Income " + fmt(h.income) + " · Spent " + fmt(h.spent)}
            >
              <div>
                <i style={{ height: (h.income / peak) * 100 + "%" }} />
                <i style={{ height: (h.spent / peak) * 100 + "%" }} />
              </div>
              {new Date(h.m + "-01T12:00").toLocaleString("en", {
                month: "short",
              })}
            </button>
          ))}
        </div>
      </section>
      <section className="card tracker">
        <div className="track-row">
          <h2>Transactions</h2>
          <div className="track-row">
            <input
              aria-label="Search transactions"
              placeholder="Search transactions"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
            <select
              aria-label="Filter transactions"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option>All</option>
              <option value="out">Expenses</option>
              <option value="in">Income</option>
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
        </div>
        {!matching.length && (
          <p className="label mt-4">No matching transactions this month.</p>
        )}
        {matching.map((r) => (
          <button key={r.id} className="transaction" onClick={() => edit(r)}>
            <i style={{ background: colors[categories.indexOf(r.category)] }} />
            <span>
              {r.note || r.category}
              <small>
                {r.date} · {r.category}
              </small>
            </span>
            <b>
              {r.type === "in" ? "+" : "−"}
              {fmt(Math.round(r.amount * 100))}
            </b>
          </button>
        ))}
      </section>
      <label className="label">
        Display currency{" "}
        <select
          aria-label="Display currency"
          value={currency}
          onChange={(e) => saveSettings({ currency: e.target.value })}
        >
          {CURRENCIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>{" "}
        One currency for all entries. Changing it relabels amounts without
        conversion.
      </label>
      {modal}
    </div>
  );
}

function MoneyForm({
  item,
  month,
  budgets,
  currency,
  close,
  saved,
}: {
  item: Money | "budget";
  month: string;
  budgets: Budget[];
  currency: string;
  close: () => void;
  saved: (month: string) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [remove, confirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const keys = ["Total", ...categories];
  return (
    <dialog ref={ref} className="card planner-dialog" onCancel={close}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          const f = new FormData(e.currentTarget);
          try {
            if (item === "budget") {
              await db.transaction("rw", db.budgets, db.erased, async () => {
                for (const category of keys) {
                  const old = await db.budgets
                    .where({ month, category })
                    .first();
                  const limit = Number(f.get(category));
                  if (limit)
                    await db.budgets.put({
                      id: old?.id ?? newId(),
                      month,
                      category,
                      limit,
                      updatedAt: Date.now(),
                    });
                  else if (old) await erase("budgets",old.id);
                }
              });
              saved(month);
            } else {
              const date = String(f.get("date"));
              await db.money.put({
                id: item.id || newId(),
                date,
                category: String(f.get("category")),
                amount: Number(f.get("amount")),
                type: f.get("type") === "in" ? "in" : "out",
                note: String(f.get("note")).trim(),
                updatedAt: Date.now(),
              });
              saved(date.slice(0, 7));
            }
          } catch {
            setBusy(false);
            setError("Could not save. Please try again.");
          }
        }}
      >
        <div className="track-row">
          <h2 className="font-serif text-2xl">
            {item === "budget"
              ? "Budgets · " + month
              : item.id
                ? "Edit transaction"
                : "New transaction"}
          </h2>
          <button type="button" aria-label="Close" onClick={close}>
            ✕
          </button>
        </div>
        {item === "budget" ? (
          <>
            <p>
              Enter limits in {currency}. Category limits are separate from the
              total. Leave a field blank to remove its limit.
            </p>
            <div className="grid grid-cols-2 gap-3">
              {keys.map((c) => (
                <label key={c}>
                  {c}
                  <input
                    type="number"
                    name={c}
                    step=".01"
                    min=".01"
                    max="99999999999"
                    defaultValue={budgets.find((b) => b.category === c)?.limit}
                  />
                </label>
              ))}
            </div>
          </>
        ) : (
          <>
            <label>
              Type
              <select name="type" defaultValue={item.type}>
                <option value="out">Expense</option>
                <option value="in">Income</option>
              </select>
            </label>
            <label>
              Amount ({currency})
              <input
                required
                type="number"
                name="amount"
                step=".01"
                min=".01"
                max="99999999999"
                defaultValue={item.amount || ""}
              />
            </label>
            <label>
              Category
              <select name="category" defaultValue={item.category}>
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </label>
            <label>
              Date
              <input
                type="date"
                required
                name="date"
                defaultValue={item.date}
              />
            </label>
            <label>
              Note
              <input name="note" defaultValue={item.note} />
            </label>
          </>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="track-row">
          {item !== "budget" && item.id ? (
            <button
              type="button"
              onClick={async () => {
                if (!remove) return confirm(true);
                await db.money.update(item.id, {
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
          <button className="plan-primary" disabled={busy}>
            {item === "budget" ? "Save budgets" : "Save transaction"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
