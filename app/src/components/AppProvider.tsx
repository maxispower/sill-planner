"use client";
import { setSoundsOn } from "@/lib/sound";
import {AutoSync} from "@/components/DeviceSync";
import { createContext, useContext, useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, DEFAULT_SETTINGS, SETTINGS_ID, type Settings } from "@/db/db";
import { THEMES, resolveTheme, type Palette, type ThemeId } from "@/lib/themes";
import { phaseFor, type Phase } from "@/lib/clock";

type Ctx = { now: Date | null; settings: Settings; theme: ThemeId; palette: Palette; phase: Phase; ready: boolean };
const AppCtx = createContext<Ctx | null>(null);

/** Ticks every 30s. Null on the server so the static HTML never bakes in a time. */
const subscribe = (cb: () => void) => { const t = setInterval(cb, 30_000); return () => clearInterval(t); };
const tick = () => Math.floor(Date.now() / 30_000);
function useNow() {
  const t = useSyncExternalStore(subscribe, tick, () => 0);
  return useMemo(() => (t ? new Date(t * 30_000) : null), [t]);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const now = useNow();
  const stored = useLiveQuery(async () => (await db.settings.get(SETTINGS_ID)) ?? null, []);
  const settings = stored ?? DEFAULT_SETTINGS;
  const hour = now?.getHours() ?? 12;
  const theme = resolveTheme(settings.theme, hour);
  const palette = THEMES[theme].p;

  useEffect(() => {
    if (!now) return;
    const el = document.documentElement;
    el.dataset.theme = theme;
    if(settings.accent){
      el.style.setProperty("--accent",settings.accent);
      const rgb=settings.accent.slice(1).match(/../g)?.map(n=>parseInt(n,16))??[0,0,0];
      el.style.setProperty("--on-accent",rgb[0]*.299+rgb[1]*.587+rgb[2]*.114>145?"#241e29":"#fff");
    }else{el.style.removeProperty("--accent");el.style.removeProperty("--on-accent")}
    el.dataset.dark=String(THEMES[theme].dark);
    el.style.colorScheme = THEMES[theme].dark ? "dark" : "light";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", palette.bg);
  }, [theme, palette.bg, now,settings.accent]);

  useEffect(() => setSoundsOn(!!settings.sounds), [settings.sounds]);

  return (
    <AppCtx.Provider value={{ now, settings, theme, palette, phase: phaseFor(hour), ready: !!now && stored !== undefined }}>
      <AutoSync/>
      {children}
    </AppCtx.Provider>
  );
}

export function useApp() {
  const c = useContext(AppCtx);
  if (!c) throw new Error("useApp outside AppProvider");
  return c;
}
