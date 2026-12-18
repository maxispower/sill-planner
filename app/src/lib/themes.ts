/* Palettes for the five themes (look A: Linen & Clay). Art colours live here because SVG strings embed them. */

export type Palette = {
  bg: string; card: string; ink: string; muted: string; accent: string; soft: string; line: string; stroke: string;
  wall: string; wood: string; woodDark: string; frame: string; curtain: string; pot: string; potRim: string;
  leaf: string; leaf2: string; cactus: string; cactusRib: string; flower: string; flower2: string;
  cat: string; catDark: string; glass: string; glassLine: string; water: string; face: string;
  outline?: boolean;
};

export type ThemeId = "linen" | "dusk" | "sage" | "clay" | "ink";
export type ThemeChoice = ThemeId | "auto";

const linen: Palette = {
  bg: "#f5ede3", card: "#fffaf3", ink: "#3b2f2a", muted: "#8b7a6f", accent: "#c46f55", soft: "#efe2d3", line: "rgba(59,47,42,.08)", stroke: "#3b2f2a",
  wall: "#eadbc9", wood: "#b88761", woodDark: "#966a49", frame: "#fffaf3", curtain: "#f1d3bf", pot: "#c46f55", potRim: "#ad5f48",
  leaf: "#5f8f5e", leaf2: "#8cb37f", cactus: "#6f9e74", cactusRib: "#5a8460", flower: "#ec8fa2", flower2: "#f3b670",
  cat: "#e9a66b", catDark: "#c9824a", glass: "rgba(255,255,255,.6)", glassLine: "#cdbdaa", water: "#8cc3e6", face: "#f4cf7c",
};
const dusk: Palette = {
  bg: "#1f1a26", card: "#2b2433", ink: "#f3e9df", muted: "#a596a8", accent: "#e0957a", soft: "#352c3e", line: "rgba(255,255,255,.07)", stroke: "#1b1520",
  wall: "#2a2232", wood: "#6a4a38", woodDark: "#523829", frame: "#3b3145", curtain: "#46364f", pot: "#b4664f", potRim: "#9b5543",
  leaf: "#4f7d55", leaf2: "#6f9a6a", cactus: "#5b8a62", cactusRib: "#4a7351", flower: "#e07f95", flower2: "#e3a35f",
  cat: "#d39460", catDark: "#a96f42", glass: "rgba(255,255,255,.08)", glassLine: "#5a4c63", water: "#6b9fd6", face: "#e9c06d",
};

export const THEMES: Record<ThemeId, { name: string; note: string; dark: boolean; p: Palette }> = {
  linen: { name: "Linen", note: "Warm and bright", dark: false, p: linen },
  dusk: { name: "Dusk", note: "Soft night purple", dark: true, p: dusk },
  sage: { name: "Sage", note: "Cool and fresh", dark: false,
    p: { ...linen, bg: "#e8efe6", card: "#f7faf5", ink: "#26372d", muted: "#6d8074", accent: "#5d8b6c", soft: "#dde8dc", line: "rgba(38,55,45,.08)", wall: "#dde8dc", curtain: "#cfe0cf", pot: "#e9e3d6", potRim: "#d4ccbb", frame: "#f7faf5", cat: "#9aa3ad", catDark: "#77808b" } },
  clay: { name: "Clay", note: "Golden hour", dark: false,
    p: { ...linen, bg: "#f3e3d6", card: "#fff6ef", ink: "#3f2a22", muted: "#8d6d60", accent: "#b5523b", soft: "#ecd3c2", line: "rgba(63,42,34,.08)", wall: "#e8c9b3", curtain: "#e3a98f", pot: "#a9533c", potRim: "#8f4431" } },
  ink: { name: "Ink", note: "High contrast dark", dark: true,
    p: { ...dusk, bg: "#121317", card: "#1c1d23", ink: "#f1efe9", muted: "#a3a19c", accent: "#f2c14e", soft: "#25262e", line: "rgba(255,255,255,.08)", wall: "#17181d", curtain: "#25262e", frame: "#26272f", pot: "#3a3b44", potRim: "#2f3038", cat: "#e9e6df", catDark: "#b9b5ad" } },
};

export const THEME_IDS = Object.keys(THEMES) as ThemeId[];

/** Auto theme: Linen by day, Dusk from 7pm to 6am. */
export function resolveTheme(choice: ThemeChoice, hour: number): ThemeId {
  if (choice !== "auto") return choice;
  return hour >= 19 || hour < 6 ? "dusk" : "linen";
}
