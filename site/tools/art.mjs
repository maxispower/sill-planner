// Exports the app's own SVG art for the website: node tools/art.mjs
import { writeFileSync } from "node:fs";
import { scene, plantSVG, catSVG, STAGES } from "../../app/src/lib/art.ts";
import { THEMES } from "../../app/src/lib/themes.ts";

const T = THEMES;
const bloom = [["tulip", 5], ["fern", 5], ["cactus", 5], ["tulip", 4], ["fern", 5]];
const out = {
  hero: {
    morning: scene(T.linen.p, "morning", { plants: bloom, awake: true }),
    golden: scene(T.clay.p, "golden", { plants: bloom, awake: true }),
    night: scene(T.dusk.p, "night", { plants: bloom, awake: false }),
  },
  themes: Object.fromEntries(
    [["linen", "morning"], ["sage", "morning"], ["clay", "golden"], ["dusk", "night"], ["ink", "night"]].map(([id, ph]) => [
      id,
      { name: T[id].name, note: T[id].note, bg: T[id].p.bg, ink: T[id].p.ink, accent: T[id].p.accent, svg: scene(T[id].p, ph, { plants: bloom, awake: ph !== "night" }) },
    ]),
  ),
  plants: Object.fromEntries(["tulip", "fern", "cactus"].map((t) => [t, STAGES.map((_, s) => plantSVG(t, s, T.linen.p))])),
  stages: STAGES,
  cat: { awake: catSVG(T.linen.p, true), asleep: catSVG(T.linen.p, false) },
  nightScene: scene(T.dusk.p, "night", { plants: [["tulip", 3], ["fern", 4], ["cactus", 2]], awake: false }),
};
writeFileSync("art.js", "window.SILL_ART=" + JSON.stringify(out) + ";\n");
console.log("art.js", Math.round(JSON.stringify(out).length / 1024) + " KB");
