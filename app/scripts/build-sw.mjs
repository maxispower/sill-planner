// After `next build`: list every file in out/ and write it into out/sw.js so the whole app is cached on install.
import { readdirSync, readFileSync, writeFileSync, statSync, copyFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { createHash } from "node:crypto";

const OUT = "out";
const walk = (dir, acc = []) => {
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) walk(p, acc);
    else acc.push(p);
  }
  return acc;
};

// Static export writes prefetch data as "__next.habits/__PAGE__.txt", but the client asks for
// "__next.habits.__PAGE__.txt". Write a flat copy next to each nested one.
for (const f of walk(OUT)) {
  const parts = relative(OUT, f).split(sep);
  const i = parts.findIndex((s, k) => s.startsWith("__next.") && k < parts.length - 1);
  if (i === -1) continue;
  const flat = join(OUT, ...parts.slice(0, i), parts.slice(i).join("."));
  copyFileSync(f, flat);
}

const files = walk(OUT);

const hash = createHash("sha1");
const urls = [];
for (const f of files.sort()) {
  const rel = "/" + relative(OUT, f).split(sep).join("/");
  if (rel === "/sw.js" || rel.endsWith(".map") || rel === "/404.html" || rel.startsWith("/_not-found")) continue;
  hash.update(rel).update(readFileSync(f));
  // Pages are cached under their folder URL ("/settings/"), the way the browser asks for them.
  urls.push(rel.endsWith("/index.html") ? rel.slice(0, -"index.html".length) : rel);
}

const version = hash.digest("hex").slice(0, 10);
const swPath = join(OUT, "sw.js");
const sw = readFileSync(swPath, "utf8")
  .replace('const VERSION = "dev";', `const VERSION = "${version}";`)
  .replace("const PRECACHE = [];", `const PRECACHE = ${JSON.stringify(urls)};`);
writeFileSync(swPath, sw);
console.log(`sw.js: ${urls.length} files precached, version ${version}`);
