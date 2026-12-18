"use client";
import { useEffect, useRef, useState } from "react";
import { play } from "@/lib/sound";
import Link from "next/link";
import { useApp } from "./AppProvider";
import { useRewards } from "./Rewards";
import { scene, type ScenePlant } from "@/lib/art";
import { Svg } from "./Svg";
import { greetingFor, longDate, phaseFor, type Phase } from "@/lib/clock";
import type { useGarden } from "./Garden";
import { Icon } from "./Icons";

const PHASES: Phase[] = ["morning", "golden", "night"];
const SEEDS: ScenePlant[] = [
  ["tulip", 0],
  ["fern", 0],
  ["cactus", 0],
];

/* Today's hero: a greeting card next to Sill's window, where each habit is a pot on the sill. */
export function Horizon({
  garden,
  customise,
}: {
  garden: ReturnType<typeof useGarden>;
  customise: () => void;
}) {
  const { now, settings, palette, theme } = useApp();
  const stats = useRewards();
  const [preview, setPreview] = useState<Phase>();
  const hour = now?.getHours() ?? 9;
  const live: Phase =
    theme === "ink" || theme === "dusk" ? "night" : phaseFor(hour);
  const phase = preview ?? live;
  const due = garden.due.length;
  const awake = due > 0 && garden.total === due;
  const plants: ScenePlant[] = garden.active.length
    ? garden.active
        .slice(0, 5)
        .map((r) => [
          r.h.plantType,
          Math.min(5, r.stage + (r.done ? 1 : 0)),
          r.droop,
        ])
    : SEEDS;
  // Little chime the moment the last habit of the day is done (not on page load).
  const wasAwake = useRef<boolean>(undefined);
  useEffect(() => {
    if (garden.rows === undefined) return;
    if (wasAwake.current === false && awake) play("chime");
    wasAwake.current = awake;
  }, [awake, garden.rows]);
  const name = settings.name?.trim();
  const next = PHASES[(PHASES.indexOf(phase) + 1) % 3];

  return (
    <section className="sill-hero">
      <div className="card hero-note">
        <div>
          <h1>
            {greetingFor(hour)}
            {name ? ", " + name : ""}
          </h1>
          <p className="hero-date">{now && longDate(now)}</p>
        </div>
        <div className="hero-progress">
          {due > 0 ? (
            <>
              <b>
                {garden.total}/{due}
              </b>
              habits done today
              <div className="hero-bar">
                <i style={{ width: (garden.total / due) * 100 + "%" }} />
              </div>
            </>
          ) : (
            <span>
              No habits yet. Add one and watch it grow.
            </span>
          )}
        </div>
        <div className="hero-tools">
          <Link href="/forest/" title="Open your forest">
            <Icon name="forest" size={15} /> Level {stats?.level ?? 1}
          </Link>
          {!settings.wallpaper && (
            <button
              title="Preview the window at another time of day"
              aria-label="Change time of day"
              onClick={() => setPreview(next === live ? undefined : next)}
            >
              <Icon name={phase === "night" ? "moon" : "sun"} size={15} />
              {preview ? "Back to now" : "Time of day"}
            </button>
          )}
          <button aria-label="Customize Today" onClick={customise}>
            <Icon name="tune" size={15} /> Customize
          </button>
        </div>
      </div>
      <Link
        href="/habits/"
        className="hero-window"
        aria-label={
          awake
            ? "All habits done. Open habits"
            : "Open habits"
        }
      >
        {settings.wallpaper ? (
          <div
            className="personal-view"
            style={{ backgroundImage: "url(" + settings.wallpaper + ")" }}
          />
        ) : (
          <Svg html={scene(palette, phase, { plants, awake })} />
        )}
        <span className="hero-tag">
          {awake
            ? "All done today!"
            : due
              ? "Finish your habits to wake the cat"
              : "Add your first habit"}
        </span>
      </Link>
    </section>
  );
}
