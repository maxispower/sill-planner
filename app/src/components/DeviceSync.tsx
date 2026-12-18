"use client";
/*
 * Account + background sync.
 * AutoSync runs everywhere (mounted in AppProvider). DeviceSync is the Settings panel.
 */
import { useEffect, useState, useSyncExternalStore } from "react";
import { Dexie } from "dexie";
import {
  cloudSync,
  currentAccount,
  sendCode,
  signInWithCode,
  signOut,
  type Account,
} from "@/lib/cloud";

const signal = "sill-account";
const REV_KEY = "sill-cloud-rev";
let account: Account | null | undefined; // undefined = still checking
let message = "";
let busy = false;
let dirty = true; // first sync after load always merges
let lastSynced = 0;

function emit() {
  window.dispatchEvent(new Event(signal));
}
function subscribe(fn: () => void) {
  window.addEventListener(signal, fn);
  return () => window.removeEventListener(signal, fn);
}
function setStatus(text: string) {
  message = text;
  emit();
}

/* The last revision this device saw, remembered per account. */
function knownRevision(id: string) {
  try {
    const saved = JSON.parse(localStorage.getItem(REV_KEY) ?? "{}");
    return saved.id === id && Number.isInteger(saved.rev) ? saved.rev : -1;
  } catch {
    return -1;
  }
}
function rememberRevision(id: string, rev: number) {
  localStorage.setItem(REV_KEY, JSON.stringify({ id, rev }));
}

async function refreshAccount() {
  try {
    account = await currentAccount();
  } catch {
    account = account ?? null; // offline: keep what we knew
  }
  emit();
  return account;
}

export async function syncNow() {
  const me = account;
  if (busy || !me) return;
  if (!navigator.onLine) return setStatus("Offline. Changes will sync when you reconnect.");
  busy = true;
  setStatus("Syncing…");
  const changed = dirty;
  dirty = false;
  try {
    const rev = await cloudSync(knownRevision(me.id), changed, () => account?.id === me.id);
    if (account?.id === me.id) {
      rememberRevision(me.id, rev);
      lastSynced = Date.now();
      setStatus("Synced at " + new Date(lastSynced).toLocaleTimeString());
    }
  } catch (e) {
    dirty = dirty || changed; // try those changes again next time
    setStatus(
      navigator.onLine
        ? e instanceof Error
          ? e.message
          : "Sync is having trouble. Trying again soon."
        : "Offline. Changes will sync when you reconnect.",
    );
  } finally {
    busy = false;
  }
}

export function AutoSync() {
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const now = () => {
      if (!document.hidden) void syncNow();
    };
    const queue = () => {
      dirty = true;
      clearTimeout(timer);
      timer = setTimeout(now, 1500);
    };
    void refreshAccount().then(now);
    Dexie.on("storagemutated", queue);
    window.addEventListener("online", now);
    document.addEventListener("visibilitychange", now);
    // Check for other devices' changes every 10 seconds while the app is open.
    const interval = setInterval(now, 10000);
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      Dexie.on("storagemutated").unsubscribe(queue);
      window.removeEventListener("online", now);
      document.removeEventListener("visibilitychange", now);
    };
  }, []);
  return null;
}

export function DeviceSync() {
  const me = useSyncExternalStore(subscribe, () => account, () => undefined);
  const status = useSyncExternalStore(subscribe, () => message, () => "");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  async function step(fn: () => Promise<void>) {
    setError("");
    setWorking(true);
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <section className="card p-6 space-y-3 text-sm" id="account">
      <h2 className="font-serif text-xl">Account and sync</h2>
      {me === undefined ? (
        <p className="text-muted">Checking your account…</p>
      ) : me ? (
        <>
          <p>
            Signed in as <b>{me.email}</b>. Your planner syncs to your other
            devices on its own.
          </p>
          <p role="status" className="text-muted">
            {status || "Waiting to sync"}
          </p>
          <div className="flex flex-wrap gap-3 items-center">
            <button
              className="plan-primary"
              disabled={status === "Syncing…"}
              onClick={() => void syncNow()}
            >
              Sync now
            </button>
            <button
              onClick={() =>
                step(async () => {
                  await signOut();
                  localStorage.removeItem(REV_KEY);
                  account = null;
                  setStatus("");
                })
              }
            >
              Sign out
            </button>
          </div>
          <p className="text-muted">
            Signing out keeps your planner on this device. Your synced copy stays
            safe in your account.
          </p>
        </>
      ) : !sent ? (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void step(async () => {
              await sendCode(email.trim());
              setSent(true);
            });
          }}
        >
          <p>
            Sign in to keep your planner safe and use it on your phone and
            laptop. We email you a 6-digit code, no password needed.
          </p>
          <div className="flex gap-2">
            <input
              type="email"
              required
              autoComplete="email"
              aria-label="Email"
              placeholder="you@example.com"
              className="flex-1 min-w-0 rounded-full bg-soft px-5 h-11"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button className="plan-primary" disabled={working}>
              {working ? "Sending…" : "Email me a code"}
            </button>
          </div>
        </form>
      ) : (
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void step(async () => {
              await signInWithCode(email.trim(), code.trim());
              setCode("");
              setSent(false);
              dirty = true;
              await refreshAccount();
              void syncNow();
            });
          }}
        >
          <p>
            We sent a code to <b>{email}</b>. It can take a minute. Check spam
            too.
          </p>
          <div className="flex gap-2">
            <input
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="[0-9]{6}"
              maxLength={6}
              aria-label="6-digit code"
              placeholder="123456"
              className="flex-1 min-w-0 rounded-full bg-soft px-5 h-11 tracking-widest"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
            />
            <button className="plan-primary" disabled={working}>
              {working ? "Signing in…" : "Sign in"}
            </button>
          </div>
          <button
            type="button"
            className="label"
            onClick={() => {
              setSent(false);
              setCode("");
            }}
          >
            Use a different email
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}
