"use client";
import { useApp } from "./AppProvider";
import { erase, saveSettings } from "@/db/db";
import { useState, useRef, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import Link from "next/link";
import { db, newId, type Vision } from "@/db/db";
import { Print, prints } from "./Print";
import "./collections.css";
import "./board.css";
const papers = ["Ivory", "Butter", "Rose", "Sage", "Lilac", "Sky"];
const styles = ["Linen", "Cork", "Midnight"];
const ideas = [
  "Watch the sun set by the sea",
  "Walk a mountain trail",
  "Explore a new city",
  "Grow a kitchen garden",
  "Stay in a forest cabin",
  "Take a road trip",
];
function Gallery({
  items,
  first,
  close,
}: {
  items: Vision[];
  first: number;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [index, select] = useState(first);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const change = (n: number) =>
    select((index + n + items.length) % items.length);
  const v = items[index % items.length];
  return (
    <dialog
      className="pin-show"
      ref={ref}
      onCancel={close}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") change(1);
        if (e.key === "ArrowLeft") change(-1);
      }}
    >
      <div className="collection-head">
        <span>
          Vision board &nbsp; / &nbsp; {(index % items.length) + 1} of{" "}
          {items.length}
        </span>
        <button onClick={close} aria-label="Close gallery">
          ✕
        </button>
      </div>
      <div className="slide-art" key={v.id} data-paper={v.paper ?? 0}>
        <Picture image={v.image} art={v.art} />
        {!v.image && (v.art ?? -1) < 0 && <blockquote>{v.caption}</blockquote>}
      </div>
      <div className="slide-nav">
        <button
          disabled={items.length === 1}
          aria-label="Previous pin"
          onClick={() => change(-1)}
        >
          ←
        </button>
        <div>
          {(v.image || (v.art ?? -1) >= 0) && <h2>{v.caption}</h2>}
          {v.nextStep && <p>{v.nextStep}</p>}
        </div>
        <button
          disabled={items.length === 1}
          aria-label="Next pin"
          onClick={() => change(1)}
        >
          →
        </button>
      </div>
    </dialog>
  );
}

function Picture({ image, art }: { image?: Blob; art?: number }) {
  const photo = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!image || !photo.current) return;
    const url = URL.createObjectURL(image);
    photo.current.style.backgroundImage = "url(" + url + ")";
    return () => URL.revokeObjectURL(url);
  }, [image]);
  if (image) return <div className="pinned-photo" ref={photo} />;
  if (art === undefined || art < 0) return null;
  return <Print index={art} />;
}

export function Board({ compact = false }: { compact?: boolean }) {
  const items =
    useLiveQuery(() =>
      db.visions
        .orderBy("order")
        .filter((v) => !v.deletedAt)
        .toArray(),
    ) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray()) ?? [];
  const { settings } = useApp();
  const goals = useLiveQuery(() => db.goals.toArray()) ?? [];
  const [gallery, show] = useState<number>();
  const [inspire, inspiration] = useState(false);
  const [edit, setEdit] = useState<Vision>();
  const [over, setOver] = useState("");
  const [error, setError] = useState("");
  const moving = useRef("");
  function create(art: number, caption = "") {
    setEdit({
      id: "",
      updatedAt: 0,
      order: Date.now(),
      caption,
      paper: art < 0 ? 1 : 0,
      tilt: [-3, 2, -1, 3][items.length % 4],
      art,
    });
  }
  async function move(from: number, to: number) {
    if (from === to || from < 0 || to < 0 || to >= items.length) return;
    const list = items.slice();
    list.splice(to, 0, ...list.splice(from, 1));
    try {
      await db.transaction("rw", db.visions, async () => {
        for (const [order, v] of list.entries())
          if (v.order !== order)
            await db.visions.update(v.id, { order, updatedAt: Date.now() });
      });
    } catch {
      setError("Could not move that card. Try again.");
    }
  }
  async function step(v: Vision) {
    if (!v.nextStep) return;
    const title = v.nextStep;
    try {
      await db.transaction("rw", db.tasks, db.visions, async () => {
        const latest = await db.visions.get(v.id);
        if (!latest || latest.deletedAt || latest.nextStep !== title) return;
        if (latest.taskId) {
          const task = await db.tasks.get(latest.taskId);
          if (task && !task.deletedAt) return;
        }
        const id = newId();
        await db.tasks.add({
          id,
          title,
          done: 0,
          list: "today",
          updatedAt: Date.now(),
        });
        await db.visions.update(v.id, { taskId: id, updatedAt: Date.now() });
      });
    } catch {
      setError("Could not add that to-do.");
    }
  }
  return (
    <section
      className={compact ? "card board-preview" : "collection-page scrapbook"}
    >
      <header className="collection-head">
        {compact ? (
          <Link className="font-serif text-2xl" href="/board/">
            Vision board ↗
          </Link>
        ) : (
          <div>
            <h1>Vision board</h1>
            <p className="label mt-2">
              {items.length
                ? items.length +
                  " " +
                  (items.length === 1 ? "pin" : "pins") +
                  " · Select to edit or drag to rearrange."
                : "What would you love to make room for?"}
            </p>
          </div>
        )}
        <div className="pin-actions">
          <button onClick={() => create(-1)}>＋ Note</button>
          <button
            className="plan-primary"
            onClick={() => create(items.length % 6)}
          >
            ＋ Pin a picture
          </button>
        </div>
      </header>
      {error && <p role="alert">{error}</p>}
      {!compact && (
        <div className="board-bar">
          <div>
            {styles.map((style, i) => (
              <button
                key={style}
                aria-pressed={(settings.boardStyle ?? 0) === i}
                onClick={() => saveSettings({ boardStyle: i })}
              >
                <i data-mat={i} />
                {style}
              </button>
            ))}
          </div>
          {items.length > 0 && (
            <div>
              <button
                aria-pressed={inspire}
                onClick={() => inspiration(!inspire)}
              >
                ✦ Ideas
              </button>
              <button onClick={() => show(0)}>View gallery ↗</button>
            </div>
          )}
        </div>
      )}
      <div
        className={compact ? "small-mat" : "pin-mat"}
        data-mat={settings.boardStyle ?? 0}
      >
        {(!items.length || inspire) && (
          <div className="samples">
            {!compact && (
              <div className="idea-title">
                <span>✦</span> Pick an idea to make it yours
              </div>
            )}
            <div className="pin-grid">
              {(compact ? [0, 1, 3] : [0, -1, 1, 3, 2, -2, 4, -3, 5]).map(
                (i, k) => {
                  const text =
                    i === -1
                      ? "More mornings without a rush."
                      : i === -2
                        ? "Make something with my hands."
                        : i === -3
                          ? "A little braver every day."
                          : ideas[i];
                  return (
                    <button
                      key={i}
                      className={"polaroid " + (i < 0 ? "words" : "")}
                      data-paper={i < 0 ? -i : 0}
                      style={{
                        transform:
                          "rotate(" +
                          [-3, 2, 3, 2, -2, 1, -2, 3, -3][k] +
                          "deg)",
                      }}
                      onClick={() => create(i < 0 ? -1 : i, text)}
                    >
                      {i >= 0 && <Print index={i} />}
                      <span>{text}</span>
                    </button>
                  );
                },
              )}
            </div>
          </div>
        )}
        {!!items.length && (
          <div className="pin-grid saved">
            {items.slice(0, compact ? 3 : undefined).map((v, i) => {
              const words = !v.image && (v.art ?? -1) < 0;
              const task = tasks.find((t) => t.id === v.taskId && !t.deletedAt);
              const linked = goals.filter(
                (g) => !g.deletedAt && g.dream?.vision === v.id,
              );
              return (
                <article
                  key={v.id}
                  className={
                    "pin " +
                    (!compact && v.large ? "wide " : "") +
                    (over === v.id ? "over" : "")
                  }
                  onDragOver={(e) => {
                    if (moving.current) {
                      e.preventDefault();
                      setOver(v.id);
                    }
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOver("");
                    move(
                      items.findIndex((o) => o.id === moving.current),
                      i,
                    );
                    moving.current = "";
                  }}
                >
                  <button
                    className={"polaroid " + (words ? "words" : "")}
                    data-paper={v.paper ?? 0}
                    style={{ transform: "rotate(" + (v.tilt ?? 0) + "deg)" }}
                    onClick={() => setEdit(v)}
                    draggable={!compact}
                    onDragStart={(e) => {
                      moving.current = v.id;
                      e.dataTransfer.setData("text/plain", v.id);
                    }}
                    onDragEnd={() => {
                      moving.current = "";
                      setOver("");
                    }}
                  >
                    <Picture image={v.image} art={v.art} />
                    <span>{v.caption}</span>
                  </button>
                  {!compact && (
                    <div className="pin-tools">
                      <button
                        aria-label={"Move earlier " + v.caption}
                        disabled={i === 0}
                        onClick={() => move(i, i - 1)}
                      >
                        ←
                      </button>
                      <button onClick={() => setEdit(v)}>Edit</button>
                      <button onClick={() => show(i)}>View</button>
                      <button
                        aria-label={"Move later " + v.caption}
                        disabled={i === items.length - 1}
                        onClick={() => move(i, i + 1)}
                      >
                        →
                      </button>
                    </div>
                  )}
                  {!compact &&
                    linked.map((g) => (
                      <Link className="linked-pin" key={g.id} href="/dreams/">
                        <span>{g.title}</span>
                        <b>{g.progress}%</b>
                        <progress value={g.progress} max={100} />
                        Milestones ↗
                      </Link>
                    ))}
                  {v.nextStep && (
                    <div className="next-step">
                      <p>{v.nextStep}</p>
                      {task ? (
                        <Link href="/calendar/">
                          {task.done ? "✓ Completed" : "In to-dos ↗"}
                        </Link>
                      ) : (
                        <button onClick={() => step(v)}>
                          ＋ Add to to-dos
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
      {gallery !== undefined && !!items.length && (
        <Gallery items={items} first={gallery} close={() => show(undefined)} />
      )}
      {edit && <PinEditor item={edit} close={() => setEdit(undefined)} />}
    </section>
  );
}
function PinEditor({ item, close }: { item: Vision; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  const [image, picture] = useState(item.image);
  const [art, illustrate] = useState(item.art ?? -1);
  const [tilt, rotate] = useState(item.tilt ?? 0);
  const [large, resize] = useState(item.large ?? false);
  const [paper, tint] = useState(item.paper ?? 0);
  const [caption, write] = useState(item.caption);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, confirm] = useState(false);
  async function upload(file: File) {
    setBusy(true);
    setError("");
    try {
      if (
        !["image/png", "image/jpeg", "image/webp", "image/avif"].includes(
          file.type,
        ) ||
        file.size > 20 * 1024 * 1024
      )
        throw Error();
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      canvas
        .getContext("2d")!
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob((b) => (b ? resolve(b) : reject()), "image/webp", 0.9),
      );
      picture(blob);
      illustrate(-1);
    } catch {
      setError("Choose a readable JPG, PNG, WebP or AVIF up to 20 MB.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog className="card planner-dialog pin-edit" ref={ref} onCancel={close}>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (busy) return;
          const nextStep = String(
            new FormData(e.currentTarget).get("step"),
          ).trim();
          setBusy(true);
          try {
            await db.visions.put({
              ...item,
              id: item.id || newId(),
              image,
              art,
              paper,
              tilt,
              large,
              caption: caption.trim(),
              nextStep,
              taskId: item.nextStep === nextStep ? item.taskId : undefined,
              updatedAt: Date.now(),
            });
            close();
          } catch {
            setError("Could not save the card. Check available storage.");
            setBusy(false);
          }
        }}
      >
        <div className="collection-head">
          <h2 className="font-serif text-2xl">
            {item.id ? "Edit card" : "New card"}
          </h2>
          <button aria-label="Close" type="button" onClick={close}>
            ✕
          </button>
        </div>
        <div
          data-paper={paper}
          className={"polaroid mini " + (!image && art < 0 ? "words" : "")}
          style={{ transform: "rotate(" + tilt + "deg)" }}
        >
          <Picture image={image} art={art} />
          <span>{caption || "Your words"}</span>
        </div>
        <div className="art-options">
          {prints.map((name, i) => (
            <button
              aria-label={name}
              aria-pressed={i === art}
              key={name}
              disabled={busy}
              type="button"
              onClick={() => {
                picture(undefined);
                illustrate(i);
                setError("");
              }}
            >
              <Print index={i} />
            </button>
          ))}
          <button
            type="button"
            disabled={busy}
            aria-pressed={!image && art < 0}
            onClick={() => {
              picture(undefined);
              illustrate(-1);
              setError("");
            }}
          >
            Aa
          </button>
        </div>
        <div className="pin-papers">
          Paper{" "}
          {papers.map((name, i) => (
            <button
              key={name}
              type="button"
              data-paper={i}
              title={name}
              aria-label={name + " paper"}
              aria-pressed={i === paper}
              onClick={() => tint(i)}
            />
          ))}
        </div>
        <label>
          Photo from this device
          <input
            type="file"
            disabled={busy}
            accept="image/jpeg,image/png,image/webp,image/avif"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = "";
            }}
          />
        </label>
        <label>
          Caption
          <input
            required
            pattern=".*\S.*"
            maxLength={140}
            value={caption}
            onChange={(e) => write(e.target.value)}
            placeholder="A weekend in the mountains"
          />
        </label>
        <label>
          Next step (optional)
          <input
            name="step"
            maxLength={200}
            defaultValue={item.nextStep}
            placeholder="Pick a weekend"
          />
        </label>
        {item.taskId && (
          <small>
            Editing or removing this card keeps your existing to-do.
          </small>
        )}
        <div className="capture-row">
          <label>
            Tilt · {tilt}°
            <input
              type="range"
              min="-6"
              max="6"
              value={tilt}
              onChange={(e) => rotate(+e.target.value)}
            />
          </label>
          <label>
            <input
              type="checkbox"
              checked={large}
              onChange={(e) => resize(e.target.checked)}
            />{" "}
            Wide card
          </label>
        </div>
        {error && <p role="alert">{error}</p>}
        <div className="collection-head pin-footer">
          {item.id ? (
            <button
              type="button"
              onClick={async () => {
                if (!remove) return confirm(true);
                await erase("visions", item.id);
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
          <button className="plan-primary" disabled={busy}>
            Save card
          </button>
        </div>
      </form>
    </dialog>
  );
}
