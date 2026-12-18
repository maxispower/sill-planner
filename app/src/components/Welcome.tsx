"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { db, newId, saveSettings } from "@/db/db";
import { THEMES, THEME_IDS, type ThemeChoice } from "@/lib/themes";
import { scene } from "@/lib/art";
import { starters } from "./Garden";
import { Svg } from "./Svg";

const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];

/* First-run setup: name, up to 3 starter habits, a theme. About a minute, and every step can be skipped. */
export function Welcome() {
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [theme, setTheme] = useState<ThemeChoice>("auto");

  useEffect(() => {
    if (!dialog.current?.open) dialog.current?.showModal();
  }, []);

  async function finish() {
    const time = Date.now();
    const chosen = starters.filter((s) => picked.includes(s.name));
    await db.transaction("rw", db.habits, async () => {
      for (const [i, s] of chosen.entries()) {
        await db.habits.put({
          id: newId(),
          name: s.name,
          area: s.area,
          plantType: s.plant,
          days: ALL_DAYS,
          target: 1,
          order: time + i,
          createdAt: time,
          updatedAt: time,
          archived: 0,
        });
      }
    });
    await saveSettings({ name: name.trim(), theme, onboarded: true });
    dialog.current?.close();
  }

  const toggle = (n: string) =>
    setPicked((p) =>
      p.includes(n) ? p.filter((x) => x !== n) : p.length < 3 ? [...p, n] : p,
    );

  return (
    <dialog
      ref={dialog}
      className="card planner-dialog welcome-dialog"
      aria-labelledby="welcome-title"
      onCancel={(e) => e.preventDefault()}
    >
      <div className="welcome-art">
        <Svg
          html={scene(THEMES.linen.p, "morning", {
            plants: [
              ["tulip", step >= 1 ? 3 : 0],
              ["fern", step >= 1 ? 2 : 0],
              ["cactus", step >= 2 ? 4 : 0],
            ],
            awake: step === 2,
          })}
        />
      </div>
      <p className="label">Step {step + 1} of 3</p>

      {step === 0 && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setStep(1);
          }}
        >
          <h2 id="welcome-title" className="font-serif text-3xl">
            Welcome to Sill
          </h2>
          <p className="mt-2">
            Your habits grow as plants on this windowsill. What should we call
            you?
          </p>
          <input
            className="block w-full bg-soft rounded-xl p-3 mt-4"
            placeholder="Your name"
            aria-label="Your name"
            autoFocus
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <div className="track-row mt-6">
            <button type="button" className="label" onClick={() => setStep(1)}>
              Skip
            </button>
            <button className="plan-primary">Next</button>
          </div>
          <p className="mt-5 text-sm">
            Already use Sill on another device?{" "}
            <button
              type="button"
              className="underline"
              onClick={async () => {
                await saveSettings({ onboarded: true });
                dialog.current?.close();
                router.push("/settings/#account");
              }}
            >
              Sign in instead
            </button>
          </p>
        </form>
      )}

      {step === 1 && (
        <div>
          <h2 id="welcome-title" className="font-serif text-3xl">
            Pick up to 3 habits
          </h2>
          <p className="mt-2">
            Start small. You can change or add habits any time.
          </p>
          <div className="welcome-picks">
            {starters.map((s) => {
              const on = picked.includes(s.name);
              return (
                <button
                  key={s.name}
                  type="button"
                  aria-pressed={on}
                  className={on ? "on" : ""}
                  disabled={!on && picked.length >= 3}
                  onClick={() => toggle(s.name)}
                >
                  {on ? "✓ " : "＋ "}
                  {s.name}
                </button>
              );
            })}
          </div>
          <div className="track-row mt-6">
            <button type="button" className="label" onClick={() => setStep(0)}>
              Back
            </button>
            <button className="plan-primary" onClick={() => setStep(2)}>
              {picked.length ? "Next" : "Skip"}
            </button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <h2 id="welcome-title" className="font-serif text-3xl">
            Choose a look
          </h2>
          <p className="mt-2">Auto is light by day and dark at night.</p>
          <div className="welcome-picks">
            {(["auto", ...THEME_IDS] as ThemeChoice[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={theme === t}
                className={theme === t ? "on" : ""}
                onClick={() => setTheme(t)}
              >
                {t === "auto" ? "Auto" : THEMES[t].name}
              </button>
            ))}
          </div>
          <div className="track-row mt-6">
            <button type="button" className="label" onClick={() => setStep(1)}>
              Back
            </button>
            <button className="plan-primary" onClick={finish}>
              Start planning
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
