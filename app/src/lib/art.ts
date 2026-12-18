import type { Palette } from "./themes";
import type { Phase } from "./clock";

type P = Palette;
export type PlantType = "tulip" | "cactus" | "fern";

/* Sill art kit (ported from step 0). Code-drawn SVG: window scene, shelf, plants (6 stages), cat. */

let _id = 0;
const uid = (p: string) => p + ++_id;
const O = (p: P) => (p.outline ? ` stroke="${p.stroke}" stroke-width="2.2" stroke-linejoin="round"` : "");

const SKY: Record<Phase, Record<string, string>> = {
  morning: { top: "#bcd9ec", mid: "#dfecf0", bot: "#f8efdf", far: "#a8c6a4", near: "#84ae7e", tree: "#5e8e60", house: "#f4ede2", roof: "#c46f55", win: "#e8dcc8" },
  golden:  { top: "#efae86", mid: "#f5c896", bot: "#fae3b6", far: "#c4a487", near: "#a08a66", tree: "#76664a", house: "#f6e3c8", roof: "#b3604b", win: "#ffd98a" },
  night:   { top: "#141838", mid: "#2a2c5b", bot: "#4a3f73", far: "#2d3556", near: "#222946", tree: "#181e37", house: "#38385c", roof: "#2a2946", win: "#ffd27a" },
};

function rng(seed: number) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

/* ---------- plants ---------- */
const SEED = `<ellipse cx="0" cy="-2" rx="4.5" ry="3.2" fill="#8a5a3c"/><path d="M0,-5 q1,-4 3,-5" stroke="#8fb685" stroke-width="1.6" fill="none" stroke-linecap="round"/>`;

function leaf(x: number, y: number, len: number, ang: number, w: number, fill: string, p: P) {
  return `<path d="M0,0 Q${w},${-len * 0.5} 0,${-len} Q${-w},${-len * 0.5} 0,0Z" fill="${fill}" transform="translate(${x},${y}) rotate(${ang})"${O(p)}/>`;
}
function stem(x1: number, y1: number, x2: number, y2: number, p: P, w = 3) {
  return `<path d="M${x1},${y1} Q${(x1 + x2) / 2 + 3},${(y1 + y2) / 2} ${x2},${y2}" stroke="${p.leaf}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
}
function pot(p: P) {
  return `<ellipse cx="0" cy="1" rx="30" ry="4.5" fill="#000" opacity=".13"/>
  <path d="M-21,0 L-25,-34 L25,-34 L21,0 Z" fill="${p.pot}"${O(p)}/>
  <path d="M-23,-14 L23,-14" stroke="#000" opacity=".07" stroke-width="5"/>
  <rect x="-29" y="-44" width="58" height="11" rx="4" fill="${p.potRim}"${O(p)}/>
  <ellipse cx="0" cy="-44" rx="24" ry="3.4" fill="#6b4a36"/>`;
}

function tulipHead(x: number, y: number, c: string, p: P) {
  return `<path transform="translate(${x},${y})" d="M-9,0 Q-12,-13 -7,-21 L-3.5,-12 L0,-23 L3.5,-12 L7,-21 Q12,-13 9,0 Q0,6 -9,0Z" fill="${c}"${O(p)}/>`;
}
function tulip(s: number, p: P) {
  if (s === 0) return SEED;
  if (s === 1) return leaf(-2, 0, 14, -28, 5, p.leaf2, p) + leaf(2, 0, 14, 28, 5, p.leaf, p);
  const H = [0, 0, 34, 52, 60, 60][s];
  let stems = "", heads = "";
  if (s === 5) {
    stems = stem(-6, 0, -17, -50, p) + stem(6, 0, 18, -44, p) + stem(0, 0, 0, -64, p);
    heads = tulipHead(-17, -50, p.flower2, p) + tulipHead(18, -44, p.flower, p) + tulipHead(0, -64, p.flower, p);
  } else {
    stems = stem(0, 0, 0, -H, p);
    if (s === 3) heads = `<ellipse cx="0" cy="${-H - 6}" rx="5" ry="8" fill="${p.leaf2}"${O(p)}/><path d="M-2.5,${-H - 9} q2.5,-7 5,0" fill="${p.flower}"/>`;
    if (s === 4) heads = tulipHead(0, -H, p.flower, p);
  }
  const L = s >= 3 ? 40 : 30;
  return stems + leaf(-3, 0, L, -24, 8, p.leaf, p) + leaf(3, 0, L - 4, 26, 7, p.leaf2, p) + heads;
}

function cactusFlower(x: number, y: number, p: P) {
  let f = "";
  for (let i = 0; i < 5; i++) f += `<ellipse cx="0" cy="-4" rx="2.8" ry="4.6" fill="${p.flower}" transform="translate(${x},${y}) rotate(${i * 72})"/>`;
  return f + `<circle cx="${x}" cy="${y}" r="2.3" fill="${p.flower2}"/>`;
}
function cactus(s: number, p: P) {
  if (s === 0) return SEED;
  if (s === 1) return `<ellipse cx="0" cy="-8" rx="9" ry="9" fill="${p.cactus}"${O(p)}/><path d="M0,-14 V-3" stroke="${p.cactusRib}" stroke-width="1.5" stroke-linecap="round"/>`;
  const H = [0, 0, 32, 46, 52, 58][s];
  const yl = -H * 0.45, yr = -H * 0.6;
  let g = "";
  if (s >= 3) g += `<path d="M-8,${yl} h-8 a5,5 0 0 1 -5,-5 v-14 a5,5 0 0 1 10,0 v9 h3 Z" fill="${p.cactus}"${O(p)}/>`;
  if (s >= 5) g += `<path d="M8,${yr} h8 a5,5 0 0 0 5,-5 v-12 a5,5 0 0 0 -10,0 v7 h-3 Z" fill="${p.cactus}"${O(p)}/>`;
  g += `<rect x="-11" y="${-H}" width="22" height="${H}" rx="11" fill="${p.cactus}"${O(p)}/>`;
  g += `<path d="M-4,${-H + 9} V-5 M4,${-H + 9} V-5" stroke="${p.cactusRib}" stroke-width="1.5" stroke-linecap="round"/>`;
  if (s >= 4) g += cactusFlower(0, -H, p);
  if (s >= 5) g += cactusFlower(-16, yl - 19, p) + cactusFlower(16, yr - 17, p);
  return g;
}

function frond(ang: number, len: number, c: string) {
  let g = `<g transform="rotate(${ang})"><path d="M0,0 Q4,${-len * 0.5} 0,${-len}" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const n = Math.max(3, Math.round(len / 6));
  for (let i = 1; i < n; i++) {
    const t = i / n, y = (-len * t).toFixed(1), w = (1 - t) * 9 + 3;
    g += `<ellipse cx="${-w / 2 - 1}" cy="${y}" rx="${w / 2}" ry="2.2" fill="${c}" transform="rotate(-25 -1 ${y})"/>`;
    g += `<ellipse cx="${w / 2 + 1}" cy="${y}" rx="${w / 2}" ry="2.2" fill="${c}" transform="rotate(25 1 ${y})"/>`;
  }
  return g + "</g>";
}
function fern(s: number, p: P) {
  if (s === 0) return SEED;
  const curl = (x: number, sc: number) => `<path transform="translate(${x},0) scale(${sc})" d="M0,0 C0,-12 9,-16 7,-9 C6,-5 2,-7 3,-10" stroke="${p.leaf}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  if (s === 1) return curl(0, 1);
  const sets: Record<number, number[][]> = {
    2: [[-22, 26], [16, 24], [0, 30]],
    3: [[-36, 34], [-12, 42], [12, 40], [34, 32]],
    4: [[-52, 36], [-28, 46], [-8, 52], [10, 50], [30, 44], [52, 34]],
    5: [[-64, 40], [-44, 50], [-24, 58], [-7, 62], [8, 60], [25, 56], [45, 48], [66, 38]],
  };
  return sets[s].map((f, i) => frond(f[0], f[1], i % 2 ? p.leaf : p.leaf2)).join("") + (s >= 4 ? curl(-3, 0.9) : "");
}

const PLANTS: Record<PlantType, (s: number, p: P) => string> = { tulip, cactus, fern };
export const STAGES = ["Seed", "Sprout", "Leafy", "Budding", "First flower", "Full bloom"];

export function plantG(type: PlantType, stage: number, p: P, droop = false) {
  const inner = PLANTS[type](stage, p);
  const t = droop ? "translate(0,-44) rotate(10) scale(1,.92)" : "translate(0,-44)";
  const f = droop ? ` style="filter:saturate(.45) brightness(.96)"` : "";
  return `${pot(p)}<g transform="${t}"${f}>${inner}</g>`;
}
export function plantSVG(type: PlantType, stage: number, p: P, droop = false) {
  return `<svg viewBox="-75 -140 150 150" class="plant">${plantG(type, stage, p, droop)}</svg>`;
}

/* ---------- cat ---------- */
function catSleep(p: P) {
  const c = p.cat, d = p.catDark;
  return `<ellipse cx="0" cy="1" rx="46" ry="5" fill="#000" opacity=".12"/>
  <ellipse cx="4" cy="-20" rx="40" ry="21" fill="${c}"${O(p)}/>
  <path d="M-4,-39 q5,9 0,18 M10,-40 q5,9 0,18 M24,-36 q4,8 0,15" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M-32,-30 L-36,-48 L-25,-38 Z M-19,-37 L-13,-50 L-9,-33 Z" fill="${c}"${O(p)}/>
  <circle cx="-26" cy="-24" r="15" fill="${c}"${O(p)}/>
  <path d="M-34,-25 q3,3 6,0 M-23,-25 q3,3 6,0" stroke="${p.stroke}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
  <path d="M-27.5,-20 l3,0 l-1.5,2 z" fill="#d9777f"/>
  <path d="M40,-10 Q48,4 14,2 Q-10,1 -22,-5" stroke="${c}" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M-16,-6 Q-20,-4 -24,-6" stroke="${d}" stroke-width="9" fill="none" stroke-linecap="round"/>`;
}
function catAwake(p: P) {
  const c = p.cat, d = p.catDark;
  return `<ellipse cx="0" cy="1" rx="34" ry="5" fill="#000" opacity=".12"/>
  <path d="M18,-4 Q44,-2 38,-34" stroke="${c}" stroke-width="8" fill="none" stroke-linecap="round"/>
  <ellipse cx="0" cy="-28" rx="22" ry="28" fill="${c}"${O(p)}/>
  <ellipse cx="0" cy="-22" rx="11" ry="17" fill="#fff" opacity=".35"/>
  <ellipse cx="-9" cy="-2" rx="7" ry="4" fill="${c}"${O(p)}/><ellipse cx="9" cy="-2" rx="7" ry="4" fill="${c}"${O(p)}/>
  <path d="M-15,-66 L-13,-86 L-2,-74 Z M15,-66 L13,-86 L2,-74 Z" fill="${c}"${O(p)}/>
  <circle cx="0" cy="-62" r="17" fill="${c}"${O(p)}/>
  <path d="M-10,-74 q3,-4 6,0 M4,-74 q3,-4 6,0" stroke="${d}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
  <circle cx="-6.5" cy="-63" r="2.8" fill="${p.stroke}"/><circle cx="6.5" cy="-63" r="2.8" fill="${p.stroke}"/>
  <circle cx="-5.6" cy="-64" r="1" fill="#fff"/><circle cx="7.4" cy="-64" r="1" fill="#fff"/>
  <path d="M-1.6,-57 l3.2,0 l-1.6,2 z" fill="#d9777f"/>
  <path d="M-4,-53 q2,2 4,0 q2,2 4,0" stroke="${p.stroke}" stroke-width="1.3" fill="none" stroke-linecap="round"/>`;
}
export function catSVG(p: P, awake: boolean) {
  return `<svg viewBox="-70 -100 140 108" class="cat">${awake ? catAwake(p) : catSleep(p)}</svg>`;
}

/* ---------- window scene ---------- */
export type ScenePlant = [PlantType, number, boolean?];
export function scene(p: P, time: Phase, opts: { room?:string; plants?: ScenePlant[]; awake?: boolean } = {}) {
  const k = SKY[time], id = uid("s"), r = rng(7);
  const plants: ScenePlant[] = opts.plants || [["tulip", 5], ["fern", 4], ["cactus", 3], ["tulip", 2], ["fern", 5]];
  const wx = 150, wy = 34, ww = 500, wh = 292;
  const win = `M${wx},${wy + wh} V${wy + 120} A${ww / 2},120 0 0 1 ${wx + ww},${wy + 120} V${wy + wh} Z`;
  let sky = `<rect x="0" y="0" width="800" height="400" fill="url(#${id}g)"/>`;
  if (time === "night") {
    for (let i = 0; i < 46; i++) sky += `<circle cx="${(150 + r() * 500).toFixed(0)}" cy="${(40 + r() * 180).toFixed(0)}" r="${(0.6 + r() * 1.4).toFixed(1)}" fill="#fff" opacity="${(0.4 + r() * 0.6).toFixed(2)}"/>`;
    sky += `<circle cx="540" cy="104" r="46" fill="#f6efd2" opacity=".12"/><circle cx="540" cy="104" r="22" fill="#f6efd2"/><circle cx="533" cy="99" r="4" fill="#e6dcb8"/><circle cx="547" cy="111" r="3" fill="#e6dcb8"/>`;
  } else {
    const sun: [number, number, number, string] = time === "morning" ? [520, 108, 24, "#fff6d8"] : [440, 160, 35, "#ffd28e"];
    sky += `<circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2] * 2.2}" fill="${sun[3]}" opacity=".35"/><circle cx="${sun[0]}" cy="${sun[1]}" r="${sun[2]}" fill="${sun[3]}"/>`;
    const cloud = (x: number, y: number, s: number) => `<g transform="translate(${x},${y}) scale(${s})" fill="#fff" opacity="${time === "morning" ? 0.85 : 0.55}"><circle cx="0" cy="0" r="14"/><circle cx="16" cy="-6" r="18"/><circle cx="34" cy="0" r="13"/><rect x="-6" y="0" width="46" height="12" rx="6"/></g>`;
    sky += cloud(230, 120, 1) + cloud(600, 160, 0.7) + cloud(360, 84, 0.6);
  }
  const view = opts.room==="Loft" ? Array.from({length:19},(_,i)=>{
    const x=140+29*i, y=150+Math.floor(r()*115);
    return `<rect x="${x}" y="${y}" width="32" height="230" fill="${i%2?k.near:k.far}"/>`+Array.from({length:8},(_,j)=>`<rect x="${x+5+11*(j%2)}" y="${y+7+17*Math.floor(j/2)}" width="7" height="10" rx="1" fill="${time==="night"&&r()>.45?"#ffd489":k.tree}"/>`).join("");
  }).join("") : opts.room==="Cottage" ? `<path fill="${k.far}" d="M120 250L290 108L404 220L512 134L700 267V380H120Z"/><path fill="#fffaf0" d="M235 154L290 108L342 159L294 143L277 156L266 141Z"/><path fill="${k.near}" d="M120 250Q375 191 680 249V380H120Z"/>${Array.from({length:16},(_,i)=>`<path fill="${k.tree}" transform="translate(${150+33*i} ${280+r()*45}) scale(${.5+r()})" d="M-24 0L0 -83L24 0Z"/>`).join("")}` : "";
  const night=time==="night",gold=time==="golden";
  const [high,haze,edge,rock,shade,pine,water]=night?
  ["#151f51","#595da5","#feb09c","#56518c","#363e78","#182c50","#38477d"]:gold?
  ["#987cc5","#f69a87","#ffe399","#b96e80","#815076","#493b60","#c47b83"]:
  ["#72bde0","#b9e4ea","#fff4c8","#81b2ba","#508d92","#235c5f","#59abae"];
  const repeat=(n:number,draw:(i:number)=>string)=>Array.from({length:n},(_,i)=>draw(i)).join("");
  const fir=(x:number,y:number,h:number,color:string)=>`<path transform="translate(${x} ${y}) scale(${h/100})" fill="${color}" d="M-3 0v-8h-23l15-24h-10l13-25h-7L0-100l15 43H8l13 25H11L26-8H3v8Z"/>`;
  const lake=`<defs>
  <linearGradient id="${id}lake" x2="0" y2="1"><stop stop-color="${edge}"/><stop offset="1" stop-color="${water}"/></linearGradient>
  </defs>
  <path fill="${rock}" d="M125 190L225 117 266 166 318 130 367 176 396 146 467 204 505 175 531 182 620 104 692 171V290H120Z"/>
  <path fill="#fff3e8" opacity=".62" d="M192 141l33-24 25 30-21-13-7 10-5-11ZM292 148l26-18 23 22-24-11-8 9-2-7ZM573 145l47-41 33 31-31-14-14 17-4-9Z"/>
  <path fill="${shade}" d="M118 163Q250 179 330 219T526 204L656 168V261H128Z"/>
  ${repeat(105,i=>{const x=145+i*5;return fir(x,246-57*((x-400)/260)**2,8+r()*20,shade)})}
  <path fill="url(#${id}lake)" d="M127 238H673V330H127Z"/>
  ${repeat(58,()=>`<rect x="${152+490*r()}" y="${240+r()*74}" width="${3+r()*31}" height="1.3" rx="1" fill="#ffeed4" opacity=".38"/>`)}
  <g class="shimmer">${repeat(23,i=>`<rect x="${(gold?440:523)-r()*30}" y="${239+i*3}" width="${5+r()*36}" height="2" rx="1" fill="#fff6cb" opacity=".7"/>`)}</g>
  <path fill="${pine}" d="M140 212Q259 232 350 259L203 264 328 328H120ZM688 211Q568 237 482 253L622 257 525 326H695Z"/>
  ${repeat(27,i=>{const x=145+i*6;return fir(x,233+i*.88,16+r()*23+(27-i)*2,pine)})}
  ${repeat(17,i=>fir(562+i*6,245-i,24+r()*39+i*2,pine))}
  <g transform="translate(535 219)"><rect width="36" height="24" fill="#e6ae83"/><path fill="#87454d" d="M-6 1L10-14H31L43 1Z"/><path fill="#61394b" d="M0 1H19V24H0Z"/><path fill="#fff6a4" d="M5 6H13V15H5ZM23 6H31V15H23Z"/><circle fill="#ffcb66" opacity=".24" r="18" cx="10" cy="10"/></g>
  ${repeat(6,i=>fir(155+i*13,327,72+r()*88,pine))}
  ${repeat(5,i=>fir(609+i*10,326,65+r()*58,pine))}`;
  const curtainL = `<path d="M96,22 L134,22 Q140,90 158,150 Q172,240 150,348 L96,348 Z" fill="${p.curtain}"${O(p)}/><path d="M116,30 Q124,160 120,344" stroke="#000" opacity=".06" stroke-width="6" fill="none"/>`;
  const curtainR = `<g transform="translate(800,0) scale(-1,1)">${curtainL}</g>`;
  let lights = "";
  if (time === "night") {
    for (let i = 0; i <= 14; i++) {
      const x = 110 + i * 41.4, y = 22 + Math.sin((i / 14) * Math.PI) * 18 + (i % 2) * 2;
      const c = ["#ffd27a", "#ffb08a", "#fff1b8"][i % 3];
      lights += `<circle cx="${x}" cy="${y}" r="9" fill="${c}" opacity=".22"/><circle cx="${x}" cy="${y}" r="3" fill="${c}"/>`;
    }
    lights = `<path d="M110,22 Q400,58 690,22" stroke="#00000055" stroke-width="1.2" fill="none"/>` + lights;
  }
  const n = plants.length, gap = n > 1 ? Math.min(80, 340 / (n - 1)) : 0, x0 = 365 - (gap * (n - 1)) / 2;
  const xs = plants.map((_, i) => x0 + i * gap);
  const pl = plants.map(([t, s, dr], i) => `<g transform="translate(${xs[i]},330) scale(.92)">${plantG(t, s, p, !!dr)}</g>`).join("");
  const cat = `<g transform="translate(628,330)">${opts.awake ? catAwake(p) : catSleep(p)}${!opts.awake && time === "night" ? `<text x="-30" y="-62" font-family="Georgia,serif" font-size="13" fill="${p.ink}" opacity=".55">z z</text>` : ""}</g>`;
  return `<svg viewBox="0 0 800 372" class="scene-svg" preserveAspectRatio="xMidYMax slice">
  <defs><linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${high}"/><stop offset=".4" stop-color="${haze}"/><stop offset=".61" stop-color="${edge}"/></linearGradient>
  <clipPath id="${id}c"><path d="${win}"/></clipPath>
  <radialGradient id="${id}r" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="${time === "night" ? "#ffd27a" : "#fff"}" stop-opacity="${time === "night" ? 0.1 : 0.35}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
  <rect width="800" height="372" fill="${p.wall}"/>
  <rect width="800" height="372" fill="url(#${id}r)"/>
  <g clip-path="url(#${id}c)">${sky}${view||lake}</g>
  <path d="${win}" fill="none" stroke="${p.frame}" stroke-width="14"/>
  <path d="M400,${wy} V${wy + wh}" stroke="${p.frame}" stroke-width="8"/>
  ${p.outline ? `<path d="${win}" fill="none" stroke="${p.stroke}" stroke-width="2.2"/>` : ""}
  <line x1="86" y1="20" x2="714" y2="20" stroke="${p.woodDark}" stroke-width="5" stroke-linecap="round"/>
  ${curtainL}${curtainR}${lights}
  <rect x="84" y="326" width="632" height="18" rx="4" fill="${p.wood}"${O(p)}/>
  <rect x="92" y="344" width="616" height="11" fill="${p.woodDark}"/>
  <rect x="92" y="355" width="616" height="9" fill="#000" opacity=".08"/>
  ${pl}${cat}
  </svg>`;
}

/* ---------- small widgets ---------- */
export function glass(fill: number, p: P) {
  const id = uid("gl"), h = 76 * fill, cup = "M14,10 L20,90 Q40,96 60,90 L66,10Z";
  return `<svg viewBox="0 0 80 100" class="glass"><clipPath id="${id}"><path d="${cup}"/></clipPath>
  <path d="${cup}" fill="${p.glass}"/>
  <g clip-path="url(#${id})"><rect x="0" y="${92 - h}" width="80" height="${h + 10}" fill="${p.water}"/><ellipse cx="40" cy="${92 - h}" rx="30" ry="3" fill="#fff" opacity=".45"/>
  <circle cx="30" cy="${80 - h * 0.4}" r="2" fill="#fff" opacity=".6"/><circle cx="48" cy="${86 - h * 0.6}" r="1.5" fill="#fff" opacity=".6"/></g>
  <path d="${cup}" fill="none" stroke="${p.glassLine}" stroke-width="2"/><path d="M22,18 L26,80" stroke="#fff" stroke-width="3" opacity=".5" stroke-linecap="round"/></svg>`;
}
export function face(n: number, p: P, on: boolean) {
  const m = [["M-6,6 q6,-6 12,0"], ["M-6,5 q6,-3 12,0"], ["M-6,4 h12"], ["M-6,3 q6,4 12,0"], ["M-7,2 q7,8 14,0"]][n][0];
  return `<svg viewBox="-16 -16 32 32" class="face${on ? " on" : ""}"><circle r="14" fill="${p.face}"/><circle cx="-5" cy="-3" r="1.8" fill="${p.stroke}"/><circle cx="5" cy="-3" r="1.8" fill="${p.stroke}"/><path d="${m}" stroke="${p.stroke}" stroke-width="1.8" fill="none" stroke-linecap="round"/></svg>`;
}
