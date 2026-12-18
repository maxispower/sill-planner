import { createServer } from "node:http";
import {
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  statSync,
  createReadStream,
} from "node:fs";
import { join, resolve, sep, extname } from "node:path";
import { homedir } from "node:os";
import { createHash } from "node:crypto";

const folder = process.env.SILL_DATA || join(homedir(), ".sill-sync");
const port = Number(process.env.PORT || 3210);
const site = resolve("out");
const origins = new Set(
  [
    "http://127.0.0.1:3200",
    "http://localhost:3200",
    "http://127.0.0.1:" + port,
    "http://localhost:" + port,
    process.env.SILL_ORIGIN,
  ].filter(Boolean),
);
mkdirSync(folder, { recursive: true, mode: 0o700 });
const mime = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".css": "text/css",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".webmanifest": "application/manifest+json",
  ".txt": "text/plain",
  ".ico": "image/x-icon",
};
createServer(async (req, res) => {
  const send = (status, body = "") => {
    res.writeHead(status);
    res.end(body);
  };
  res.setHeader("Cache-Control", "no-store");
  try {
    const path = new URL(req.url, "http://localhost").pathname;
    if (!path.startsWith("/sync/")) {
      if (req.method !== "GET") return send(405);
      const file = resolve(
        site,
        "." +
          decodeURIComponent(path) +
          (path.endsWith("/") ? "index.html" : ""),
      );
      if (!file.startsWith(site + sep) || !statSync(file).isFile())
        return send(404);
      res.setHeader(
        "Content-Type",
        mime[extname(file)] || "application/octet-stream",
      );
      createReadStream(file)
        .on("error", () => res.destroy())
        .pipe(res);
      return;
    }
    const origin = req.headers.origin;
    if (!origins.has(origin)) return send(403);
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader(
      "Access-Control-Allow-Headers",
      "authorization, content-type, x-revision",
    );
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    if (req.method === "OPTIONS") return send(204);
    const token = req.headers.authorization || "";
    if (req.method !== "POST" || !/^Bearer [a-f0-9]{64}$/.test(token))
      return send(403);
    const file = join(
      folder,
      createHash("sha256").update(token).digest("hex") + ".json",
    );
    let size = 0;
    const chunks = [];
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 48 * 1024 * 1024) return send(413);
      chunks.push(chunk);
    }
    // Read and replace synchronously so two clients cannot both commit one revision.
    let current;
    try {
      current = JSON.parse(readFileSync(file, "utf8"));
    } catch (e) {
      if (e.code !== "ENOENT") throw e;
    }
    if (path === "/sync/create") {
      if (
        !origin.startsWith("http://127.0.0.1:") &&
        !origin.startsWith("http://localhost:")
      )
        return send(403);
      if (req.headers["x-forwarded-for"] || req.headers["forwarded"])
        return send(403);
      if (current) return send(409);
      writeFileSync(file, JSON.stringify({ revision: 0, data: "" }), {
        flag: "wx",
        mode: 0o600,
      });
      return send(201);
    }
    if (!current) return send(404);
    if (
      path === "/sync/read" &&
      String(current.revision) === req.headers["x-revision"]
    )
      return send(204);
    if (path === "/sync/read") return send(200, JSON.stringify(current));
    if (path !== "/sync/write" || size < 28) return send(400);
    if (String(current.revision) !== req.headers["x-revision"])
      return send(409);
    const data = Buffer.concat(chunks).toString();
    if (!/^[A-Za-z0-9+/]+=*$/.test(data)) return send(400);
    writeFileSync(
      file + ".tmp",
      JSON.stringify({ revision: current.revision + 1, data }),
      { mode: 0o600 },
    );
    renameSync(file + ".tmp", file);
    send(204);
  } catch (e) {
    send(e.code === "ENOENT" ? 404 : 500);
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Sill sync on http://127.0.0.1:" + port),
);
