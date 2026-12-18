/*
 * Sill accounts and cloud sync (Neon).
 * Sign-in: a 6-digit code sent by email (Neon Auth).
 * Sync: the whole planner is merged on the device, then saved to the user's
 * row in Neon with a revision number. If another device saved first, we get
 * 409, merge again and retry. Offline edits simply wait for the next sync.
 */
import { createAuthClient, type VanillaBetterAuthClient } from "@neon/auth";
import { apply, merge, snapshot, type Snapshot } from "@/db/sync";

// Public addresses (not secrets). Can be overridden at build time.
export const AUTH_URL =
  process.env.NEXT_PUBLIC_SILL_AUTH_URL ??
  "https://ep-royal-dew-av0i658n.neonauth.c-11.us-east-1.aws.neon.tech/neondb/auth";
export const SYNC_URL =
  process.env.NEXT_PUBLIC_SILL_SYNC_URL ??
  "https://br-soft-fire-avyjn3gg-sync.compute.c-11.us-east-1.aws.neon.tech";

let client: VanillaBetterAuthClient | undefined;
const auth = (): VanillaBetterAuthClient =>
  (client ??= createAuthClient(AUTH_URL) as VanillaBetterAuthClient);

export type Account = { id: string; email: string };

function message(error: unknown, fallback: string) {
  if (error && typeof error === "object" && "message" in error) {
    const text = String((error as { message: unknown }).message);
    if (text) return text;
  }
  return fallback;
}

export async function sendCode(email: string) {
  const { error } = await auth().emailOtp.sendVerificationOtp({
    email,
    type: "sign-in",
  });
  if (error) throw Error(message(error, "Could not send the code. Try again."));
}

export async function signInWithCode(email: string, otp: string) {
  const { error } = await auth().signIn.emailOtp({ email, otp });
  if (error) throw Error(message(error, "That code did not work. Check it and try again."));
}

export async function currentAccount(): Promise<Account | null> {
  const { data } = await auth().getSession();
  const user = data && "user" in data ? data.user : undefined;
  return user ? { id: user.id, email: user.email } : null;
}

export async function signOut() {
  await auth().signOut();
}

async function token() {
  const { data, error } = await auth().token();
  if (error || !data?.token) throw Error("Please sign in again.");
  return data.token;
}

async function call(path: string, init: RequestInit & { revision?: number } = {}) {
  const res = await fetch(SYNC_URL + path, {
    method: init.method ?? "POST",
    body: init.body,
    cache: "no-store",
    credentials: "omit",
    signal: AbortSignal.timeout(30000),
    headers: {
      authorization: "Bearer " + (await token()),
      "content-type": "application/json",
      "x-revision": String(init.revision ?? -1),
    },
  });
  if (res.status === 409) throw new Conflict();
  if (res.status === 401) throw Error("Please sign in again.");
  if (res.status === 413) throw Error("Your planner is over the 48 MB sync limit.");
  if (!res.ok && res.status !== 204) throw Error("Sync is having trouble (" + res.status + "). Trying again soon.");
  return res;
}
class Conflict extends Error {
  constructor() {
    super("Another device synced first.");
  }
}

/**
 * One sync round. `known` is the last revision this device saw (-1 = unknown).
 * `changed` says whether anything was edited here since that sync.
 * Returns the new revision. Retries a few times if another device writes at the same moment.
 */
export async function cloudSync(
  known: number,
  changed: boolean,
  active: () => boolean = () => true,
) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await call("/sync/read", { revision: known });
    let revision = known;
    let remote: Snapshot = {};
    if (res.status !== 204) {
      const body = (await res.json()) as { revision: number; rows: Snapshot };
      revision = body.revision;
      remote = body.rows ?? {};
    } else if (!changed) {
      return known; // nothing new anywhere
    }
    const before = await snapshot();
    // Nothing new on the server and nothing changed here: done.
    const next = res.status === 204 ? merge(before, {}) : merge(before, remote);
    const serverHasIt = res.status !== 204 && JSON.stringify(next) === JSON.stringify(remote);
    try {
      if (!serverHasIt) {
        const saved = await call("/sync/write", {
          revision,
          body: JSON.stringify({ rows: next }),
        });
        revision = ((await saved.json()) as { revision: number }).revision;
      }
      if (res.status !== 204) await apply(before, next, active);
      return revision;
    } catch (e) {
      if (!(e instanceof Conflict)) throw e;
      known = -1; // someone else wrote; read everything again and re-merge
      changed = true;
    }
  }
  throw Error("Another device is busy syncing. Trying again soon.");
}

export async function hasLicence() {
  const res = await call("/licence", { method: "GET" });
  return ((await res.json()) as { active: boolean }).active;
}
