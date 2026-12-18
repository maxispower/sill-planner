"use client";
import "./world.css";
import { useEffect } from "react";
import { db } from "@/db/db";
import { dayKey } from "@/lib/clock";
import { useApp } from "./AppProvider";
import { saveSettings } from "@/db/db";
import { QuickAdd } from "./QuickAdd";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Icon } from "./Icons";

export const NAV = [
  { href: "/dreams/", label: "Dreams", icon: "goal" },
  { href: "/room/", label: "My Room", icon: "habits" },
  { href: "/review/", label: "Recap", icon: "reset" },
  { href: "/", label: "Today", icon: "today" },
  { href: "/calendar/", label: "Calendar", icon: "calendar" },
  { href: "/habits/", label: "Habits", icon: "habits" },
  { href: "/journal/", label: "Journal", icon: "journal" },
  { href: "/goals/", label: "Goals", icon: "goal" },
  { href: "/money/", label: "Money", icon: "money" },
  { href: "/forest/", label: "Forest & trophies", icon: "forest" },
  { href: "/shelf/", label: "Reading shelf", icon: "shelf" },
  { href: "/board/", label: "Vision board", icon: "board" },
  { href: "/notes/", label: "Notes", icon: "notes" },
  { href: "/balance/", label: "Life balance", icon: "balance" },
  { href: "/reset/", label: "Sunday reset", icon: "reset" },
];
const groups = [
  ["Today", "/", "/habits/"],
  ["Plan", "/calendar/"],
  ["Dreams", "/dreams/", "/goals/", "/board/"],
  ["My Room", "/room/", "/shelf/", "/forest/"],
  ["Life", "/journal/", "/money/", "/notes/"],
  ["Review", "/review/", "/balance/", "/reset/"],
];
const primary = groups.map(([label, href]) => ({
  ...NAV.find((n) => n.href === href)!,
  label,
}));
const MOBILE = primary.slice(0, 4).map((n) => n.href);

function isOn(path: string, href: string) {
  return href === "/" ? path === "/" : path.startsWith(href.replace(/\/$/, ""));
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || "/";
  const { settings } = useApp();
  const group = groups.find((g) => g.slice(1).some((h) => isOn(path, h)));
  useEffect(() => {
    if (isOn(path, "/room/")) return;
    async function finish() {
      const key = "sill-focus-v1",
        raw = localStorage.getItem(key);
      if (!raw) return;
      const timer = JSON.parse(raw);
      if (!timer.end || timer.end > Date.now()) return;
      if (!timer.rest)
        await db.activities.put({
          id: timer.id,
          date: dayKey(new Date(timer.end)),
          minutes: timer.duration / 60000,
          updatedAt: timer.end,
        });
      if (localStorage.getItem(key) === raw) localStorage.removeItem(key);
    }
    void finish();
    const interval = setInterval(finish, 1000);
    return () => clearInterval(interval);
  }, [path]);
  const compact = settings.compactRail ?? false;
  return (
    <div className={"sill-shell" + (compact ? " rail-only" : "")}>
      <QuickAdd />
      <aside className="sill-rail">
        <div className="sill-brand">
          <Link href="/">
            <Icon name="habits" size={27} />
            Sill
          </Link>
          <button
            title="Toggle sidebar"
            aria-label="Toggle sidebar"
            aria-expanded={!compact}
            onClick={() => saveSettings({ compactRail: !compact })}
          >
            <Icon name="panel" size={18} />
          </button>
        </div>
        <div className="rail-links">
          {primary.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              title={n.label}
              aria-label={n.label}
              aria-current={group?.[1] === n.href ? "page" : undefined}
            >
              <Icon name={n.icon} size={19} />
              <span>{n.label}</span>
            </Link>
          ))}
        </div>
        <Link
          href="/settings/"
          className="rail-settings"
          aria-label="Settings"
          title="Settings"
          aria-current={isOn(path, "/settings/") ? "page" : undefined}
        >
          <Icon name="settings" />
          <span>Settings</span>
        </Link>
      </aside>
      <main
        className="min-w-0 pb-28 md:pb-10"
        data-screen={path.split("/")[1] || "today"}
      >
        {group && group.length > 2 && (
          <nav className="subworld">
            {group.slice(1).map((h) => (
              <Link
                key={h}
                aria-current={isOn(path, h) ? "page" : undefined}
                href={h}
              >
                {h === "/forest/"
                  ? "Forest"
                  : h === "/shelf/"
                    ? "Shelf"
                    : NAV.find((n) => n.href === h)?.label}
              </Link>
            ))}
          </nav>
        )}
        {children}
      </main>

      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 bg-card/90 backdrop-blur border-t border-line px-2 pt-2 pb-[max(8px,env(safe-area-inset-bottom))] grid grid-cols-5">
        {MOBILE.map((h) => {
          const n = primary.find((x) => x.href === h)!;
          return (
            <Link
              key={h}
              href={h}
              className={`flex flex-col items-center gap-0.5 text-[11px] py-1 ${isOn(path, h) ? "text-accent" : "text-muted"}`}
            >
              <Icon name={n.icon} size={22} /> {n.label}
            </Link>
          );
        })}
        <Link
          href="/more/"
          className={`flex flex-col items-center gap-0.5 text-[11px] py-1 ${isOn(path, "/more/") || isOn(path, "/settings/") || !MOBILE.some((h) => isOn(path, h)) ? "text-accent" : "text-muted"}`}
        >
          <Icon name="more" size={22} /> More
        </Link>
      </nav>
    </div>
  );
}
