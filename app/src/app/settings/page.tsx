"use client";
import { play } from "@/lib/sound";
import {DeviceSync} from "@/components/DeviceSync";
import { useEffect, useState } from "react";
import { useApp } from "@/components/AppProvider";
import { Svg } from "@/components/Svg";
import { saveSettings, exportAll } from "@/db/db";
import { THEMES, THEME_IDS, type ThemeChoice } from "@/lib/themes";
import { scene } from "@/lib/art";
import { dayKey } from "@/lib/clock";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

export default function SettingsPage() {
  const { settings, ready } = useApp();
  const [install, setInstall] = useState<InstallEvent | null>(null);

  useEffect(() => {
    const h = (e: Event) => {
      e.preventDefault();
      setInstall(e as InstallEvent);
    };
    window.addEventListener("beforeinstallprompt", h);
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);

  async function download() {
    const data = await exportAll();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
    );
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: `sill-backup-${dayKey()}.json`,
    });
    a.click();
    URL.revokeObjectURL(url);
  }

  const [photoError, setPhotoError] = useState("");
  async function upload(file: File) {
    setPhotoError("");
    try {
      if (!file.type.startsWith("image/") || file.size > 20 * 1024 * 1024)
        throw Error();
      const img = await createImageBitmap(file);
      const scale = Math.min(1, 1920 / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas
        .getContext("2d")!
        .drawImage(img, 0, 0, canvas.width, canvas.height);
      img.close();
      await saveSettings({ wallpaper: canvas.toDataURL("image/webp", 0.87) });
    } catch {
      setPhotoError(
        "Choose a supported photo under 20 MB and check local storage.",
      );
    }
  }
  const choices: { id: ThemeChoice; name: string; note: string }[] = [
    { id: "auto", name: "Auto", note: "Linen by day, Dusk at night" },
    ...THEME_IDS.map((id) => ({
      id,
      name: THEMES[id].name,
      note: THEMES[id].note,
    })),
  ];

  return (
    <div className="mx-auto max-w-[900px] px-4 sm:px-6 md:px-10 pt-8 md:pt-12 space-y-6">
      <h1 className="font-serif text-[34px] md:text-[42px] tracking-tight">
        Settings
      </h1>

      <section className="card p-6">
        <h2 className="font-serif text-xl">Your name</h2>
        <p className="label mt-1">Used for the greeting on Today.</p>
        <NameForm key={ready ? "ready" : "loading"} initial={settings.name} />
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-xl">Theme</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-4">
          {choices.map((c) => {
            const on = settings.theme === c.id;
            const t = c.id === "auto" ? null : THEMES[c.id];
            return (
              <button
                key={c.id}
                onClick={() => saveSettings({ theme: c.id })}
                aria-pressed={on}
                aria-label={`${c.name} theme`}
                className={`text-left rounded-2xl overflow-hidden border-2 transition ${on ? "border-accent" : "border-transparent hover:border-line"}`}
                style={t ? { background: t.p.bg, color: t.p.ink } : undefined}
              >
                <div className="art aspect-[800/372]">
                  {ready &&
                    (t ? (
                      <Svg
                        className="h-full"
                        html={scene(
                          t.p,
                          c.id === "clay"
                            ? "golden"
                            : t.dark
                              ? "night"
                              : "morning",
                          {
                            plants: [
                              ["tulip", 4],
                              ["fern", 3],
                              ["cactus", 2],
                            ],
                          },
                        )}
                      />
                    ) : (
                      <div className="h-full grid grid-cols-2">
                        <Svg
                          className="h-full"
                          html={scene(THEMES.linen.p, "morning", {
                            plants: [["tulip", 4]],
                          })}
                        />
                        <Svg
                          className="h-full"
                          html={scene(THEMES.dusk.p, "night", {
                            plants: [["tulip", 4]],
                          })}
                        />
                      </div>
                    ))}
                </div>
                <div className={`px-3 py-2.5 ${t ? "" : "bg-soft"}`}>
                  <div className="font-medium text-sm">{c.name}</div>
                  <div className="text-xs opacity-70">{c.note}</div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-xl">Personal touches</h2>
        <div className="track-row my-5">
          <label className="flex gap-4 items-center">
            Accent colour
            <input
              type="color"
              aria-label="Accent colour"
              value={
                settings.accent ??
                THEMES[settings.theme === "auto" ? "linen" : settings.theme].p
                  .accent
              }
              onChange={(e) => saveSettings({ accent: e.target.value })}
            />
          </label>
          <button
            className="label"
            onClick={() => saveSettings({ accent: undefined })}
          >
            Use theme colour
          </button>
        </div>
        <label className="block">
          Window photo (shows in place of the window on Today)
          <input
            className="block mt-2 w-full text-sm file:rounded-full file:bg-soft file:px-4 file:py-2 file:mr-2"
            type="file"
            accept="image/png,image/webp,image/jpeg"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) upload(file);
              e.target.value = "";
            }}
          />
        </label>
        {settings.wallpaper && (
          <>
            <div
              className="h-32 rounded-xl bg-cover bg-center my-3"
              style={{ backgroundImage: "url(" + settings.wallpaper + ")" }}
            />
            <button onClick={() => saveSettings({ wallpaper: undefined })}>
              Use the window again
            </button>
          </>
        )}
        {photoError && <p role="alert">{photoError}</p>}
        <label className="flex gap-3 items-center mt-6">
          <input
            type="checkbox"
            checked={!!settings.sounds}
            onChange={async (e) => {
              const on = e.target.checked;
              await saveSettings({ sounds: on });
              if (on) play("chime", true);
            }}
          />
          Soft sounds (check-ins, water, all done)
        </label>
        <div className="track-row mt-6">
          <label>
            Water goal{" "}
            <select
              className="rounded-lg bg-soft p-2"
              value={settings.waterGoal}
              onChange={(e) =>
                saveSettings({ waterGoal: Number(e.target.value) })
              }
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i} value={i + 1}>
                  {i + 1} glasses
                </option>
              ))}
            </select>
          </label>
          <label>
            Week starts{" "}
            <select
              className="rounded-lg bg-soft p-2"
              value={settings.weekStart}
              onChange={(e) =>
                saveSettings({ weekStart: e.target.value === "0" ? 0 : 1 })
              }
            >
              <option value="1">Monday</option>
              <option value="0">Sunday</option>
            </select>
          </label>
        </div>
      </section>
      <DeviceSync/>
      <section className="card p-6">
        <h2 className="font-serif text-xl">Install</h2>
        <p className="text-muted text-sm mt-1">
          Sill works offline and can live on your home screen like a normal app.
        </p>
        {install ? (
          <button
            onClick={async () => {
              await install.prompt();
              setInstall(null);
            }}
            className="mt-4 rounded-full bg-accent text-bg px-5 h-11 text-sm font-medium"
          >
            Install Sill
          </button>
        ) : (
          <p className="label mt-3">
            On iPhone: tap Share, then Add to Home Screen. On a laptop: use the
            install icon in the address bar.
          </p>
        )}
      </section>

      <section className="card p-6">
        <h2 className="font-serif text-xl">Your data</h2>
        <p className="text-muted text-sm mt-1">
          Everything is stored on this device. Download a copy any time.
        </p>
        <button
          onClick={download}
          disabled={!ready}
          className="mt-4 rounded-full bg-soft px-5 h-11 text-sm font-medium disabled:opacity-40"
        >
          Download a backup (JSON)
        </button>
      </section>
    </div>
  );
}

function NameForm({ initial }: { initial: string }) {
  const [name, setName] = useState(initial);
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="flex gap-2 mt-4"
      onSubmit={async (e) => {
        e.preventDefault();
        await saveSettings({ name: name.trim() });
        setSaved(true);
        setTimeout(() => setSaved(false), 1500);
      }}
    >
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="What should we call you?"
        maxLength={30}
        aria-label="Your name"
        className="flex-1 min-w-0 rounded-full bg-soft px-5 h-11 outline-none focus:ring-2 focus:ring-accent/50"
      />
      <button className="rounded-full bg-accent text-bg px-5 h-11 text-sm font-medium">
        {saved ? "Saved" : "Save"}
      </button>
    </form>
  );
}
