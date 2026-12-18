import {erase} from "@/db/db";
import { db, newId } from "@/db/db";
import type { Draft } from "./capture";
import type { Table, EntityTable } from "dexie";

const tables = [db.erased,
  db.events,
  db.notes,
  db.tasks,
  db.money,
  db.water,
  db.checkins,
  db.journal,
  db.habits,
  db.moods,
  db.sleep,
  db.books,
  db.readingLogs,
];
export async function saveCapture(items: Draft[]) {
  const changes = new Map<
    string,
    { table: Table; id: string; before: unknown; stamp: number }
  >();
  async function write<T extends { id: string; updatedAt: number }>(
    table: EntityTable<T, "id">,
    row: NoInfer<T>,
  ) {
    const k = table.name + ":" + row.id;
    if (!changes.has(k))
      changes.set(k, {
        table,
        id: row.id,
        before: await table.get({ id: row.id }),
        stamp: row.updatedAt,
      });
    changes.get(k)!.stamp = row.updatedAt;
    await table.put(row);
  }
  await db.transaction("rw", tables, async () => {
    for (const d of items) {
      const { kind, date, title, amount, habitId } = d;
      const base = { id: newId(), updatedAt: Date.now() };
      if (kind === "Note") {
        await write(db.notes, {
          ...base,
          title,
          body: "",
          tags: [],
          area: d.area,
        });
      } else if (kind === "Calendar") {
        const start = new Date(date + "T" + (d.allDay ? "00:00" : d.clock));
        const end = new Date(start);
        if (d.allDay) end.setDate(end.getDate() + 1);
        else end.setMinutes(end.getMinutes() + d.minutes);
        await write(db.events, {
          ...base,
          title,
          area: d.area,
          start: +start,
          end: +end,
          allDay: d.allDay,
        });
      } else if (kind === "To-do") {
        await write(db.tasks, {
          ...base,
          title,
          area: d.area,
          done: 0,
          list: "inbox",
          due: d.due || undefined,
        });
      } else if (kind === "Income" || kind === "Expense") {
        await write(db.money, {
          ...base,
          date,
          amount,
          type: kind === "Income" ? "in" : "out",
          category: d.category,
          note: title,
        });
      } else if (kind === "Water") {
        const old = await db.water.where({ date }).first();
        await write(db.water, {
          ...base,
          id: old?.id ?? base.id,
          date,
          glasses: (old?.glasses ?? 0) + amount,
        });
      } else if (kind === "Mood") {
        const old = await db.moods.where({ date }).first();
        await write(db.moods, {
          ...base,
          id: old?.id ?? base.id,
          date,
          energy: old?.energy ?? 5,
          face: Math.min(5, Math.max(1, Math.round(d.face))),
        });
      } else if (kind === "Sleep") {
        if (!(d.hours > 0 && d.hours <= 24))
          throw Error("Sleep needs between 0 and 24 hours.");
        const old = await db.sleep.where({ date }).first();
        await write(db.sleep, {
          ...base,
          id: old?.id ?? base.id,
          date,
          hours: d.hours,
          quality: old?.quality,
        });
      } else if (kind === "Reading") {
        const book = await db.books.get(d.bookId);
        if (!book || book.deletedAt)
          throw Error("Choose a book for the reading line.");
        const read = Math.min(book.pages, book.pagesRead + Math.max(0, Math.round(d.pages)));
        if (read === book.pagesRead)
          throw Error(book.title + " is already finished. Remove that line to save the rest.");
        const done = read >= book.pages;
        await write(db.books, {
          ...book,
          updatedAt: base.updatedAt,
          pagesRead: read,
          status: done ? "done" : "reading",
          startedAt: book.startedAt ?? base.updatedAt,
          finishedAt: done ? (book.finishedAt ?? base.updatedAt) : undefined,
        });
        await write(db.readingLogs, {
          ...base,
          date,
          bookId: book.id,
          pages: read - book.pagesRead,
        });
      } else if (kind === "Journal") {
        const old = await db.journal.where({ date }).first();
        await write(db.journal, {
          ...base,
          goodThings: [],
          ...old,
          updatedAt: base.updatedAt,
          date,
          text: [old?.text, title].filter(Boolean).join("\n"),
        });
      } else {
        const h = await db.habits.get(habitId);
        if (!h || h.archived) throw Error("Choose an active habit.");
        const old = await db.checkins.where({ habitId, date }).first();
        if ((old?.value ?? 0) >= h.target)
          throw Error(
            h.name + " is already complete. Remove that line to save the rest.",
          );
        await write(db.checkins, {
          ...base,
          id: old?.id ?? base.id,
          habitId,
          date,
          value: (old?.value ?? 0) + 1,
        });
      }
    }
  });
  return () =>
    db.transaction("rw", tables, async () => {
      for (const { table, id, before, stamp } of changes.values()) {
        if ((await table.get(id))?.updatedAt !== stamp)
          throw Error("An item changed since saving. Undo cancelled.");
        if (before) await table.put({...before,updatedAt:Date.now()});
        else await erase(table.name,id);
      }
    });
}
