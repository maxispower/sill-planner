"use client";
import {erase} from "@/db/db";
import Link from "next/link";
import { useEffect, useState, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, newId, type Note, type Area } from "@/db/db";
import { areas, title } from "@/lib/week";
import "./weekly.css";

const paper = ["#edbd70", "#90b79b", "#da858c", "#92b3da", "#b795cf"];
const tint = (i = 0) => "color-mix(in srgb," + paper[i] + " 25%,var(--card))";
const names = ["Honey", "Sage", "Rose", "Sky", "Lilac"];
export function Notebook({ compact = false }: { compact?: boolean }) {
  const [query, search] = useState("");
  const [tag, filter] = useState("");
  const [area, scope] = useState("");
  const [trash, setTrash] = useState(false);
  const [editing, edit] = useState<Note>();
  const notes =
    useLiveQuery(() => db.notes.orderBy("updatedAt").reverse().toArray()) ?? [];
  const active = notes
    .filter((n) => !!n.deletedAt === trash)
    .sort((a, b) => Number(!!b.pinned) - Number(!!a.pinned));
  const tags = [...new Set(active.flatMap((n) => n.tags))].sort();
  const visible = active.filter(
    (n) =>
      (!area || n.area === area) &&
      (!tag || n.tags.includes(tag)) &&
      [n.title, n.body, ...n.tags]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  function create() {
    edit({
      id: "",
      body: "",
      title: "",
      tags: tag ? [tag] : [],
      area: (area as Area) || undefined,
      color: active.length % paper.length,
      updatedAt: 0,
    });
  }
  return (
    <section className={compact ? "card notebook-small" : "weekly-page"}>
      <header className="weekly-head">
        {compact ? (
          <Link className="font-serif text-2xl" href="/notes/">
            Notes ↗
          </Link>
        ) : (
          <h1>Notes</h1>
        )}
        <div className="weekly-head">
          {!compact && (
            <button
              onClick={() => {
                setTrash(!trash);
                filter("");
                scope("");
                search("");
              }}
            >
              {trash ? "All notes" : "Recently removed"}
            </button>
          )}
          {!trash && (
            <button className="plan-primary" onClick={create}>
              ＋ New note
            </button>
          )}
        </div>
      </header>
      {!compact && (
        <div className="notebook-tools">
          <input
            type="search"
            aria-label="Search notes"
            placeholder="Search titles, text and tags"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <select
            aria-label="Filter life area"
            value={area}
            onChange={(e) => scope(e.target.value)}
          >
            <option value="">All areas</option>
            {areas.map((a) => (
              <option key={a} value={a}>
                {title(a)}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter tag"
            value={tag}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="">All tags</option>
            {tags.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
      )}
      {!visible.length && (
        <p className="label mt-4">
          {trash
            ? "No removed notes here."
            : active.length
              ? "No notes match those filters."
              : "Capture a thought here or type “note: …” in Quick add."}
        </p>
      )}
      <div className="note-wall">
        {visible.slice(0, compact ? 3 : undefined).map((n) => (
          <article key={n.id} style={{ background: tint(n.color) }}>
            <div className="weekly-head">
              <small>
                {n.area
                  ? title(n.area)
                  : new Date(n.updatedAt).toLocaleDateString()}
              </small>
              {trash ? (
                <button
                  onClick={() =>
                    db.notes.update(n.id, {
                      deletedAt: undefined,
                      updatedAt: Date.now(),
                    })
                  }
                >
                  Restore
                </button>
              ) : (
                <button
                  aria-label={(n.pinned ? "Unpin " : "Pin ") + n.title}
                  onClick={() =>
                    db.notes.update(n.id, {
                      pinned: !n.pinned,
                      updatedAt: Date.now(),
                    })
                  }
                >
                  {n.pinned ? "★ Pinned" : "☆ Pin"}
                </button>
              )}
            </div>
            <button className="note-copy" onClick={() => edit(n)}>
              <b>{n.title}</b>
              <span>{n.body}</span>
            </button>
            <div className="note-tags">
              {n.tags.map((t) => (
                <button
                  key={t}
                  onClick={() =>
                    compact ? edit(n) : filter(tag === t ? "" : t)
                  }
                >
                  #{t}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
      {editing && <NoteEditor note={editing} close={() => edit(undefined)} />}
    </section>
  );
}
function NoteEditor({ note, close }: { note: Note; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const [color, setColor] = useState(note.color ?? 0);
  const [error, show] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  return (
    <dialog className="card planner-dialog" ref={dialog} onCancel={close}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (saving) return;
          const f = new FormData(e.currentTarget);
          const body = String(f.get("body")).trim(),
            heading =
              String(f.get("heading")).trim() ||
              body.split("\n")[0].slice(0, 70);
          if (!heading) return show("Write a title or a thought first.");
          const tags = Array.from(
            new Set(
              String(f.get("tags"))
                .split(",")
                .map((t) => t.trim().replace(/^#+/, "").toLowerCase())
                .filter(Boolean),
            ),
          );
          setSaving(true);
          try {
            await db.notes.put({
              ...note,
              id: note.id || newId(),
              title: heading,
              body,
              tags,
              area: (f.get("area") as Area) || undefined,
              color,
              pinned: f.has("pin"),
              deletedAt: undefined,
              updatedAt: Date.now(),
            });
            close();
          } catch {
            show("Could not save this note. Please try again.");
            setSaving(false);
          }
        }}
      >
        <div className="weekly-head">
          <h2 className="font-serif text-2xl">
            {note.deletedAt
              ? "Removed note"
              : note.id
                ? "Edit note"
                : "New note"}
          </h2>
          <button type="button" onClick={close} aria-label="Close">
            ✕
          </button>
        </div>
        <input
          name="heading"
          aria-label="Note title"
          defaultValue={note.title}
          placeholder="Title"
        />
        <textarea
          style={{ background: tint(color) }}
          rows={7}
          name="body"
          aria-label="Note text"
          defaultValue={note.body}
          placeholder="What’s on your mind?"
        />
        <label>
          Tags
          <input
            name="tags"
            defaultValue={note.tags.join(", ")}
            placeholder="ideas, recipes, travel"
          />
        </label>
        <div className="capture-row">
          <label>
            Life area
            <select name="area" defaultValue={note.area ?? ""}>
              <option value="">Unassigned</option>
              {areas.map((a) => (
                <option key={a} value={a}>
                  {title(a)}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" name="pin" defaultChecked={note.pinned} />{" "}
            Pin to top
          </label>
        </div>
        <div className="paper-colors">
          {paper.map((c, i) => (
            <button
              key={c}
              type="button"
              style={{ background: c }}
              aria-label={names[i]}
              aria-pressed={color === i}
              onClick={() => setColor(i)}
            >
              {color === i ? "✓" : ""}
            </button>
          ))}
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="weekly-head">
          {note.id ? (
            <button
              type="button"
              onClick={async () => {
                if (!confirm) return setConfirm(true);
                if (note.deletedAt) await erase("notes",note.id);
                else
                  await db.notes.update(note.id, {
                    deletedAt: Date.now(),
                    updatedAt: Date.now(),
                  });
                close();
              }}
            >
              {confirm
                ? "Confirm removal"
                : note.deletedAt
                  ? "Delete forever"
                  : "Remove"}
            </button>
          ) : (
            <button type="button" onClick={close}>
              Cancel
            </button>
          )}
          <button className="plan-primary" disabled={saving}>
            {note.deletedAt ? "Restore note" : "Save note"}
          </button>
        </div>
      </form>
    </dialog>
  );
}
