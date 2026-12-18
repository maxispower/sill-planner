import {scene} from "../app/src/lib/art.ts";
import {THEMES} from "../app/src/lib/themes.ts";
import fs from "node:fs";
const src=fs.readFileSync('art.js','utf8');
const data=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1));
for (const [phase,theme] of Object.entries({morning:"linen",golden:"clay",night:"dusk"})) {
data.hero[phase]=scene(THEMES[theme].p,phase,{awake:phase!=="night"}).replaceAll('id="s','id="heroS').replaceAll('url(#s','url(#heroS');
}
fs.writeFileSync("art.js","window.SILL_ART="+JSON.stringify(data)+";")
