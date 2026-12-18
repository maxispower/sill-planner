"use client";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { openQuick } from "@/components/QuickAdd";
export function Entries({ journal = false }: { journal?: boolean }) {
  const rows = useLiveQuery(
    async () =>
      journal
        ? (await db.journal.toArray())
            .filter((r) => !r.deletedAt)
            .map((r) => ({
              id: r.id,
              date: r.date,
              text: r.text,
              value: "",
              stamp: r.updatedAt,
            }))
        : (await db.money.toArray())
            .filter((r) => !r.deletedAt)
            .map((r) => ({
              id: r.id,
              date: r.date,
              text: r.note || r.category,
              value: (r.type === "in" ? "+" : "−") + r.amount.toFixed(2),
              stamp: r.updatedAt,
            })),
    [journal],
  );
  return (
    <div className="max-w-3xl mx-auto p-5 md:p-10 space-y-4">
      <h1 className="font-serif text-4xl">{journal ? "Journal" : "Money"}</h1>
      <button onClick={openQuick} className="label">
        {journal
          ? "Try “journal: Today I noticed…”"
          : "Try “groceries $42” or “earned 100”"}{" "}
        →
      </button>
      {rows?.length === 0 && (
        <p className="card p-6">Entries from Quick add will appear here.</p>
      )}
      {rows
        ?.slice()
        .sort((a, b) => b.date.localeCompare(a.date) || b.stamp - a.stamp)
        .map((r) => (
          <article key={r.id} className="card p-5">
            <p className="label">{r.date}</p>
            <div className="flex justify-between gap-3 mt-2">
              <p className="whitespace-pre-wrap wrap-anywhere">{r.text}</p>
              <strong>{r.value}</strong>
            </div>
          </article>
        ))}
    </div>
  );
}
