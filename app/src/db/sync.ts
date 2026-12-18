import { db, imageData } from "./db.ts";
import { refreshTasks } from "./milestones.ts";
import type { Goal } from "./db.ts";

type Row = { id: string; updatedAt: number; [k: string]: unknown };
export type Snapshot = Record<string, Row[]>;
export type Pair = { url: string; code: string };
const encode = new TextEncoder();
const hex = (b: ArrayBuffer) =>
  Array.from(new Uint8Array(b), (x) => x.toString(16).padStart(2, "0")).join(
    "",
  );
export const makeCode = () =>
  hex(crypto.getRandomValues(new Uint8Array(32)).buffer);
export const storageKey = "sill-pair-v1";
function logical(name: string, r: Row) {
  switch (name) {
    case "water":
    case "sleep":
    case "moods":
    case "journal":
      return r.date;
    case "resets":
      return r.weekStart;
    case "checkins":
      return JSON.stringify([r.habitId, r.date]);
    case "budgets":
      return JSON.stringify([r.month, r.category]);
    default:
      return r.id;
  }
}
export function merge(local: Snapshot, remote: Snapshot) {
  const out: Snapshot = {};
  const deleted = new Map<string, number>();
  for (const name of [
    "erased",
    ...Object.keys(local).filter((n) => n !== "erased"),
  ]) {
    const winners = new Map<unknown, Row>();
    for (const row of [...(remote[name] ?? []), ...(local[name] ?? [])]) {
      if (name === "tasks" && row.milestoneId) continue;
      if ((deleted.get(JSON.stringify([name, row.id])) ?? -1) >= row.updatedAt)
        continue;
      const k = logical(name, row),
        old = winners.get(k);
      if (!old || old.updatedAt < row.updatedAt) winners.set(k, row);
    }
    out[name] = [...winners.values()].sort((a, b) =>
      a.id < b.id ? -1 : a.id > b.id ? 1 : 0,
    );
    if (name === "erased")
      for (const r of out[name]) deleted.set(r.id, r.updatedAt);
  }
  return out;
}
export async function snapshot() {
  const all: Snapshot = {};
  await db.transaction("r", db.tables, async () => {
    for (const table of db.tables) all[table.name] = await table.toArray();
  });
  all.tasks = all.tasks.filter((t) => !t.milestoneId);
  for (const r of all.visions)
    if (r.image instanceof Blob) r.image = await imageData(r.image);
  return all;
}
const version = (rows: Row[]) =>
  JSON.stringify(rows.map((r) => [r.id, r.updatedAt]));
export async function apply(before: Snapshot, next: Snapshot, active: () => boolean) {
  const changed = Object.keys(next).filter(
    (n) => JSON.stringify(before[n]) !== JSON.stringify(next[n]),
  );
  if (!changed.length) return;
  if (changed.includes("visions"))
    for (const r of next.visions)
      if (typeof r.image === "string") {
        if (!/^data:image\/(webp|png|jpeg);base64,/.test(r.image))
          throw Error("Unsupported image format");
        r.image = await (await fetch(r.image)).blob();
      }
  await db.transaction("rw", db.tables, async () => {
    for (const n of changed) {
      const table = db.table(n);
      const current: Row[] = await table.toArray();
      const rows = current.filter((r) => n !== "tasks" || !r.milestoneId);
      if (!active() || version(rows) !== version(before[n]))
        throw Error("Planner changed during sync. Retrying soon.");
      const ids = new Set(next[n].map((r) => r.id));
      await table.bulkDelete(
        rows.filter((r) => !ids.has(r.id)).map((r) => r.id),
      );
      await table.bulkPut(next[n]);
    }
    if (changed.includes("goals"))
      for (const g of next.goals) await refreshTasks(g as Goal);
  });
}
function base64(bytes: Uint8Array) {
  let text = "";
  for (let i = 0; i < bytes.length; i += 8192)
    text += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(text);
}
export async function exchange(
  pair: Pair,
  create = false,
  active = () => true,
  known = -1,
) {
  const { url, code } = pair;
  if (!/^[a-f0-9]{64}$/.test(code)) throw Error("Enter the full pairing code.");
  const endpoint = new URL(url);
  if (
    endpoint.origin !== url ||
    !(
      endpoint.protocol === "https:" ||
      /^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(url)
    )
  )
    throw Error("Use an HTTPS address or a local server.");
  const token = hex(
    await crypto.subtle.digest("SHA-256", encode.encode("sill/auth/" + code)),
  );
  const key = await crypto.subtle.importKey(
    "raw",
    Uint8Array.from(code.match(/../g)!, (v) => parseInt(v, 16)),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
  async function call(action: string, body = "", rev = -1) {
    if (!active()) throw Error("Disconnected");
    const result = await fetch(url + "/sync/" + action, {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      cache: "no-store",
      signal: AbortSignal.timeout(30000),
      headers: { authorization: "Bearer " + token, "x-revision": String(rev) },
      body,
    });
    if (!result.ok)
      throw Error(
        result.status === 409
          ? "Another device synced. Retrying soon."
          : result.status === 404
            ? "Check your pairing code and server."
            : result.status === 413
              ? "Planner exceeds the 48 MB sync limit."
              : "Sync server unavailable (" + result.status + ").",
      );
    return result;
  }
  if (create) await call("create");
  const res = await call("read", "", known);
  if (res.status === 204) return known;
  const { revision, data } = await res.json();
  let finalRevision = revision;
  let remote: Snapshot = {};
  if (data) {
    const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: bytes.slice(0, 12) },
      key,
      bytes.slice(12),
    );
    const payload = JSON.parse(new TextDecoder().decode(plain));
    if (payload.version !== 1) throw Error("Update Sill to sync.");
    remote = payload.rows;
  }
  const before = await snapshot();
  const next = merge(before, remote);
  if (JSON.stringify(next) !== JSON.stringify(remote)) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encrypted = await crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      encode.encode(JSON.stringify({ version: 1, rows: next })),
    );
    const packed = new Uint8Array(12 + encrypted.byteLength);
    packed.set(iv);
    packed.set(new Uint8Array(encrypted), 12);
    await call("write", base64(packed), revision);
    finalRevision++;
  }
  await apply(before, next, active);
  return finalRevision;
}
