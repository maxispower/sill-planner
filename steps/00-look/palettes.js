/* Step 0 palettes: three directions (day + night) and five themes. */

const DIRS = {
  a: {
    name: "A. Linen & Clay", cls: "dir-a", outline: false,
    serif: "'Fraunces', Georgia, serif", sans: "'Inter', system-ui, sans-serif",
    fonts: "Fraunces + Inter",
    blurb: "Warm paper, terracotta pots, soft shadows. Feels like a sunny kitchen windowsill. Calm and grown-up.",
    day: { bg: "#f5ede3", card: "#fffaf3", ink: "#3b2f2a", muted: "#8b7a6f", accent: "#c46f55", soft: "#efe2d3", line: "rgba(59,47,42,.08)", stroke: "#3b2f2a",
      wall: "#eadbc9", wood: "#b88761", woodDark: "#966a49", frame: "#fffaf3", curtain: "#f1d3bf", pot: "#c46f55", potRim: "#ad5f48",
      leaf: "#5f8f5e", leaf2: "#8cb37f", cactus: "#6f9e74", cactusRib: "#5a8460", flower: "#ec8fa2", flower2: "#f3b670",
      cat: "#e9a66b", catDark: "#c9824a", glass: "rgba(255,255,255,.6)", glassLine: "#cdbdaa", water: "#8cc3e6", face: "#f4cf7c" },
    night: { bg: "#1f1a26", card: "#2b2433", ink: "#f3e9df", muted: "#a596a8", accent: "#e0957a", soft: "#352c3e", line: "rgba(255,255,255,.07)", stroke: "#1b1520",
      wall: "#2a2232", wood: "#6a4a38", woodDark: "#523829", frame: "#3b3145", curtain: "#46364f", pot: "#b4664f", potRim: "#9b5543",
      leaf: "#4f7d55", leaf2: "#6f9a6a", cactus: "#5b8a62", cactusRib: "#4a7351", flower: "#e07f95", flower2: "#e3a35f",
      cat: "#d39460", catDark: "#a96f42", glass: "rgba(255,255,255,.08)", glassLine: "#5a4c63", water: "#6b9fd6", face: "#e9c06d" },
  },
  b: {
    name: "B. Greenhouse Glass", cls: "dir-b", outline: false,
    serif: "'Newsreader', Georgia, serif", sans: "'Instrument Sans', system-ui, sans-serif",
    fonts: "Newsreader + Instrument Sans",
    blurb: "Frosted glass cards over a misty green room, white ceramic pots, a grey cat. Airy, modern, a bit like a design app.",
    day: { bg: "#e3ece6", card: "rgba(255,255,255,.55)", ink: "#22342b", muted: "#6a7f74", accent: "#3f8466", soft: "rgba(255,255,255,.45)", line: "rgba(255,255,255,.75)", stroke: "#22342b",
      wall: "#dbe7df", wood: "#cdbb9f", woodDark: "#b09d80", frame: "#f8fbf8", curtain: "#cfe2d6", pot: "#f1ece3", potRim: "#dcd4c6",
      leaf: "#3f8466", leaf2: "#7db291", cactus: "#5c9b78", cactusRib: "#4a8364", flower: "#f2a3b3", flower2: "#f6d27a",
      cat: "#9aa3ad", catDark: "#77808b", glass: "rgba(255,255,255,.55)", glassLine: "#b9cbc1", water: "#8fc9df", face: "#f3d58a" },
    night: { bg: "#0f1a1c", card: "rgba(255,255,255,.06)", ink: "#e4eee8", muted: "#86a094", accent: "#86d0aa", soft: "rgba(255,255,255,.05)", line: "rgba(255,255,255,.1)", stroke: "#0c1416",
      wall: "#142225", wood: "#4a4034", woodDark: "#3a3228", frame: "#1f3136", curtain: "#1d3033", pot: "#cfc8bb", potRim: "#b6ae9f",
      leaf: "#3a7a5e", leaf2: "#5f9a7a", cactus: "#4b8a69", cactusRib: "#3c7357", flower: "#e48fa1", flower2: "#e8c26b",
      cat: "#7f8893", catDark: "#636b75", glass: "rgba(255,255,255,.07)", glassLine: "#3c5258", water: "#5f9fc2", face: "#e2c47a" },
  },
  c: {
    name: "C. Storybook Ink", cls: "dir-c", outline: true,
    serif: "'DM Serif Display', Georgia, serif", sans: "'Nunito', system-ui, sans-serif",
    fonts: "DM Serif Display + Nunito",
    blurb: "Ink outlines, bold sunny colours, chunky cards with a hard shadow. Playful, like a picture book. Stands out most in a feed.",
    day: { bg: "#fbf1da", card: "#fffcf3", ink: "#2a2838", muted: "#6b6880", accent: "#e2584a", soft: "#f5e5bf", line: "#2a2838", stroke: "#2a2838",
      wall: "#f4e1b8", wood: "#b0703f", woodDark: "#8c552c", frame: "#fffcf3", curtain: "#f2a993", pot: "#ec8a3c", potRim: "#d1712a",
      leaf: "#3c975c", leaf2: "#70c07a", cactus: "#4aa56c", cactusRib: "#2f7d4d", flower: "#f05a73", flower2: "#ffd04d",
      cat: "#f29b4a", catDark: "#d17a2c", glass: "#eaf6ff", glassLine: "#2a2838", water: "#6cb8f0", face: "#ffd04d" },
    night: { bg: "#1c1a31", card: "#29264a", ink: "#f8eedd", muted: "#b4aed2", accent: "#ff8670", soft: "#332f57", line: "#0f0d22", stroke: "#0f0d22",
      wall: "#25223f", wood: "#6d4630", woodDark: "#523221", frame: "#353163", curtain: "#4c3f78", pot: "#c9733a", potRim: "#a95d2b",
      leaf: "#348758", leaf2: "#5aa86a", cactus: "#3f9462", cactusRib: "#2a6e47", flower: "#ea5a72", flower2: "#f0c03f",
      cat: "#e48f44", catDark: "#b86f2f", glass: "rgba(255,255,255,.12)", glassLine: "#0f0d22", water: "#5a9fe0", face: "#f0c03f" },
  },
};

const A = DIRS.a.day, AN = DIRS.a.night;
const THEMES = [
  { name: "Linen", note: "Default day", time: "morning", p: A },
  { name: "Dusk", note: "Default night", time: "night", p: AN },
  { name: "Sage", note: "Cool and fresh", time: "morning",
    p: { ...A, bg: "#e8efe6", card: "#f7faf5", ink: "#26372d", muted: "#6d8074", accent: "#5d8b6c", soft: "#dde8dc", wall: "#dde8dc", curtain: "#cfe0cf", pot: "#e9e3d6", potRim: "#d4ccbb", frame: "#f7faf5", cat: "#9aa3ad", catDark: "#77808b" } },
  { name: "Clay", note: "Golden hour", time: "golden",
    p: { ...A, bg: "#f3e3d6", card: "#fff6ef", ink: "#3f2a22", muted: "#8d6d60", accent: "#b5523b", soft: "#ecd3c2", wall: "#e8c9b3", curtain: "#e3a98f", pot: "#a9533c", potRim: "#8f4431" } },
  { name: "Ink", note: "High contrast dark", time: "night",
    p: { ...AN, bg: "#121317", card: "#1c1d23", ink: "#f1efe9", muted: "#a3a19c", accent: "#f2c14e", soft: "#25262e", wall: "#17181d", curtain: "#25262e", frame: "#26272f", pot: "#3a3b44", potRim: "#2f3038", cat: "#e9e6df", catDark: "#b9b5ad" } },
];
