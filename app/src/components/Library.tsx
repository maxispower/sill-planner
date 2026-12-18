"use client";
import { useRef, useState, useEffect } from "react";
import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId, type Book } from "@/db/db";
import { dayKey } from "@/lib/clock";
import { useApp } from "./AppProvider";
import { plantSVG, catSVG } from "@/lib/art";
import { Svg } from "./Svg";
import { Print } from "./Print";
import "./collections.css";

const colors = [
  "#365778",
  "#ac5943",
  "#44736c",
  "#764560",
  "#986525",
  "#594e86",
  "#873e42",
  "#385638",
];
const labels = { want: "Want to read", reading: "Reading", done: "Finished" };
const empty: Book = {
  id: "",
  title: "",
  author: "",
  colour: colors[0],
  status: "want",
  pages: 0,
  pagesRead: 0,
  updatedAt: 0,
};
function Volume({
  book: b,
  open,
  front = false,
}: {
  book: Book;
  open: () => void;
  front?: boolean;
}) {
  const pct = Math.round((b.pagesRead / b.pages) * 100);
  const index = Math.max(0, colors.indexOf(b.colour));
  return (
    <button
      title={b.title + " · " + b.pagesRead + " / " + b.pages + " pages"}
      aria-label={"Open " + b.title}
      onClick={open}
      className={front ? "volume cover" : "volume spine"}
      style={{
        backgroundColor: b.colour,
        height: front ? 150 : 119 + index * 4,
      }}
    >
      {front ? (
        <>
          <b>{b.title}</b>
          <Print index={index % 6} />
          <small>{b.author || labels[b.status]}</small>
        </>
      ) : (
        <span>{b.title}</span>
      )}
      {b.status === "reading" && (
        <i style={{ height: 10 + pct * 0.76 + "%" }} />
      )}
    </button>
  );
}
export function Library({ compact = false }: { compact?: boolean }) {
  const { palette, now } = useApp();
  const [edit, setEdit] = useState<Book>();
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
  const books =
    useLiveQuery(() =>
      db.books
        .orderBy("updatedAt")
        .reverse()
        .filter((b) => !b.deletedAt)
        .toArray(),
    ) ?? [];
  const finished = books.filter(
    (b) =>
      b.status === "done" &&
      b.finishedAt &&
      new Date(b.finishedAt).getFullYear() === now?.getFullYear(),
  ).length;
  const list = books.filter(
    (b) =>
      (filter === "All" || filter === b.status) &&
      (b.title + " " + (b.author || ""))
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const current = list.filter((b) => b.status === "reading");
  const rest = list.filter((b) => b.status !== "reading");
  const add = () =>
    setEdit({ ...empty, colour: colors[books.length % colors.length] });
  return (
    <section className={compact ? "" : "collection-page"}>
      {!compact && (
        <header className="collection-head">
          <h1>Reading shelf</h1>
          <button className="plan-primary" onClick={add}>
            ＋ Add book
          </button>
        </header>
      )}
      {!compact && books.length > 0 && (
        <div className="collection-head filters">
          <div>
            {["All", "reading", "want", "done"].map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => setFilter(f)}
              >
                {f === "All" ? "All books" : labels[f as Book["status"]]}
              </button>
            ))}
          </div>
          <input
            type="search"
            placeholder="Find a title or author"
            aria-label="Search books"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      )}
      <div className="bookcase">
        <div className="collection-head">
          <div>
            <Link href="/shelf/" className="font-serif text-2xl">
              Library
            </Link>
            <span className="text-xs ml-3">{finished} finished this year</span>
          </div>
          {compact && (
            <button aria-label="Add book" onClick={add}>
              ＋
            </button>
          )}
        </div>
        <div className="plank">
          {current.slice(0, compact ? 2 : undefined).map((b) => (
            <div key={b.id} className="featured">
              <Volume book={b} open={() => setEdit(b)} front />
              <button onClick={() => setEdit(b)}>
                <b>{b.title}</b>
                <span>
                  Page {b.pagesRead} of {b.pages}
                </span>
                <progress value={b.pagesRead} max={b.pages} />
                <span>Log pages ↗</span>
              </button>
            </div>
          ))}
          {!current.length && (
            <button className="book-empty" onClick={add}>
              {!books.length
                ? "＋ Start your first book"
                : list.length
                  ? "＋ Start another book"
                  : "No matching books"}
            </button>
          )}
          <Svg
            className="art shelf-plant"
            html={plantSVG("fern", 5, palette)}
          />
        </div>
        <div className="plank lower">
          {rest.slice(0, compact ? 10 : undefined).map((b) => (
            <div key={b.id} className="shelved">
              <Volume
                book={b}
                open={() => setEdit(b)}
                front={b.status === "done"}
              />
            </div>
          ))}
          {!rest.length && (
            <button className="book-empty" onClick={add}>
              ＋ Add to your reading list
            </button>
          )}
          <div className="shelf-objects">
            <div className="candle" />
            <Svg className="art shelf-cat" html={catSVG(palette, false)} />
          </div>
        </div>
      </div>
      {!compact && (
        <div className="book-index">
          {list.map((b) => (
            <button key={b.id} onClick={() => setEdit(b)}>
              <span style={{ background: b.colour }} />
              <div>
                <b>{b.title}</b>
                <small>{b.author}</small>
              </div>
              <small>
                {labels[b.status]} · {b.pagesRead}/{b.pages}
              </small>
            </button>
          ))}
        </div>
      )}
      {edit && <BookEditor book={edit} close={() => setEdit(undefined)} />}
    </section>
  );
}
function BookEditor({ book, close }: { book: Book; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [count, setCount] = useState(book.pagesRead);
  const [pages, total] = useState(book.pages);
  const [color, choose] = useState(book.colour);
  const [remove, confirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const logs =
    useLiveQuery(
      () =>
        db.readingLogs
          .where("bookId")
          .equals(book.id)
          .reverse()
          .sortBy("updatedAt"),
      [book.id],
    ) ?? [];
  const status = count === 0 ? "want" : count >= pages ? "done" : "reading";
  return (
    <dialog className="card planner-dialog" ref={dialog} onCancel={close}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          setBusy(true);
          const f = new FormData(e.currentTarget);
          const t = Date.now(),
            id = book.id || newId();
          try {
            await db.transaction("rw", db.books, db.readingLogs, async () => {
              await db.books.put({
                ...book,
                id,
                title: String(f.get("title")).trim(),
                author: String(f.get("author")).trim(),
                pages,
                pagesRead: count,
                status,
                colour: color,
                updatedAt: t,
                startedAt: count ? (book.startedAt ?? t) : undefined,
                finishedAt:
                  status === "done" ? (book.finishedAt ?? t) : undefined,
              });
              if (count !== book.pagesRead)
                await db.readingLogs.add({
                  id: newId(),
                  date: dayKey(),
                  bookId: id,
                  pages: count - book.pagesRead,
                  updatedAt: t,
                });
            });
            close();
          } catch {
            setError("Could not save the book. Please try again.");
            setBusy(false);
          }
        }}
      >
        <div className="collection-head">
          <h2 className="font-serif text-2xl">
            {book.id ? "Reading progress" : "Add book"}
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
            maxLength={140}
            pattern=".*\S.*"
            defaultValue={book.title}
          />
        </label>
        <label>
          Author
          <input name="author" defaultValue={book.author} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label>
            Total pages
            <input
              type="number"
              min={1}
              max={100000}
              required
              value={pages || ""}
              onChange={(e) => total(+e.target.value)}
            />
          </label>
          <label>
            Current page
            <input
              type="number"
              min={0}
              max={pages}
              required
              value={count}
              onChange={(e) => setCount(+e.target.value)}
            />
          </label>
        </div>
        <div className="book-actions">
          <button type="button" onClick={() => setCount(0)}>
            Want to read
          </button>
          {[1, 10, 25].map((n) => (
            <button
              type="button"
              key={n}
              disabled={!pages}
              onClick={() => setCount(Math.min(pages, count + n))}
            >
              +{n}
            </button>
          ))}
          <button
            type="button"
            disabled={!pages}
            onClick={() => setCount(pages)}
          >
            Finish
          </button>
        </div>
        <p>
          {labels[status]} · {pages ? Math.round((count / pages) * 100) : 0}%
        </p>
        <div className="swatches">
          {colors.map((c, i) => (
            <button
              key={c}
              type="button"
              aria-label={"Binding " + (i + 1)}
              aria-pressed={color === c}
              style={{ background: c }}
              onClick={() => choose(c)}
            >
              {color === c ? "✓" : ""}
            </button>
          ))}
        </div>
        {logs.length > 0 && (
          <details>
            <summary>Reading history</summary>
            {logs.map((l) => (
              <p key={l.id}>
                {l.date} · {l.pages > 0 ? "+" : ""}
                {l.pages} pages
              </p>
            ))}
          </details>
        )}
        {error && <p role="alert">{error}</p>}
        <div className="collection-head">
          {book.id ? (
            <button
              type="button"
              onClick={async () => {
                if (!remove) return confirm(true);
                await db.books.update(book.id, {
                  deletedAt: Date.now(),
                  updatedAt: Date.now(),
                });
                close();
              }}
            >
              {remove ? "Confirm removal" : "Remove"}
            </button>
          ) : (
            <button type="button" onClick={close}>
              Cancel
            </button>
          )}
          <button disabled={busy} className="plan-primary">
            Save book
          </button>
        </div>
      </form>
    </dialog>
  );
}
