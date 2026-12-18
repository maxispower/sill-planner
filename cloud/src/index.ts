/*
 * Sill sync API (Neon Function).
 *
 * Every request needs a Neon Auth token. The user id comes only from that
 * verified token, never from the request, so nobody can read another planner.
 *
 *   POST /sync/read    header x-revision: last revision the device saw
 *                      -> 204 if nothing changed, else { revision, rows }
 *   POST /sync/write   header x-revision: revision the device merged against
 *                      body { rows } -> { revision }, or 409 if another device wrote first
 *   GET  /licence      -> { active }
 *   POST /waitlist     body { email } -> 204 (no sign-in; for the website)
 */
import { createRemoteJWKSet, jwtVerify } from "jose";
import { Pool } from "pg";
import { attachDatabasePool } from "@neon/functions";

const MAX_BYTES = 48 * 1024 * 1024;
const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5 });
attachDatabasePool(pool);

const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL!).origin;
const allowed = new Set(
  (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
);

function cors(request: Request): Record<string, string> {
  const origin = request.headers.get("origin") ?? "";
  if (!allowed.has(origin)) return { vary: "origin" };
  return {
    vary: "origin",
    "access-control-allow-origin": origin,
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "authorization, content-type, x-revision",
    "access-control-max-age": "600",
  };
}

function reply(request: Request, status: number, body?: unknown) {
  const headers: Record<string, string> = {
    ...cors(request),
    "cache-control": "no-store",
  };
  if (body === undefined) return new Response(null, { status, headers });
  headers["content-type"] = "application/json";
  return new Response(JSON.stringify(body), { status, headers });
}

async function userFrom(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  if (!auth.toLowerCase().startsWith("bearer ")) return;
  try {
    const { payload } = await jwtVerify(auth.slice(7), jwks, { issuer });
    return typeof payload.sub === "string" && payload.sub ? payload.sub : undefined;
  } catch {
    return;
  }
}

function revisionFrom(request: Request) {
  const n = Number(request.headers.get("x-revision") ?? "-1");
  return Number.isInteger(n) && n >= -1 ? n : -1;
}

export default async function handler(request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return reply(request, 204);
  const path = new URL(request.url).pathname;
  if (path === "/health") return reply(request, 200, { ok: true });
  if (request.method === "POST" && path === "/waitlist") {
    if (!allowed.has(request.headers.get("origin") ?? ""))
      return reply(request, 403, { error: "Not allowed." });
    try {
      const { email } = (await request.json()) as { email?: unknown };
      const clean = typeof email === "string" ? email.trim().toLowerCase() : "";
      if (clean.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean))
        return reply(request, 400, { error: "Please enter a valid email." });
      await pool.query(
        "INSERT INTO waitlist (email) VALUES ($1) ON CONFLICT (email) DO NOTHING",
        [clean],
      );
      return reply(request, 204);
    } catch (error) {
      console.error("waitlist error", error);
      return reply(request, 500, { error: "Could not join right now." });
    }
  }

  const user = await userFrom(request);
  if (!user) return reply(request, 401, { error: "Sign in again." });

  try {
    if (request.method === "GET" && path === "/licence") {
      const { rows } = await pool.query(
        "SELECT 1 FROM licences WHERE user_id = $1 AND status = 'active'",
        [user],
      );
      return reply(request, 200, { active: rows.length > 0 });
    }

    if (request.method === "POST" && path === "/sync/read") {
      const known = revisionFrom(request);
      const { rows } = await pool.query(
        "SELECT revision, data FROM planners WHERE user_id = $1",
        [user],
      );
      const revision: number = rows[0]?.revision ?? 0;
      if (known === revision) return reply(request, 204);
      return reply(request, 200, { revision, rows: rows[0]?.data ?? {} });
    }

    if (request.method === "POST" && path === "/sync/write") {
      const base = revisionFrom(request);
      if (base < 0) return reply(request, 400, { error: "Missing revision." });
      const text = await request.text();
      const bytes = Buffer.byteLength(text);
      if (bytes > MAX_BYTES)
        return reply(request, 413, { error: "Planner is over 48 MB." });
      let rows: unknown;
      try {
        rows = (JSON.parse(text) as { rows?: unknown }).rows;
      } catch {
        return reply(request, 400, { error: "Bad data." });
      }
      if (!rows || typeof rows !== "object" || Array.isArray(rows))
        return reply(request, 400, { error: "Bad data." });
      const data = JSON.stringify(rows);

      // Only one device can move a revision forward; the other gets 409, merges again and retries.
      const updated = await pool.query(
        `UPDATE planners SET revision = revision + 1, data = $3, bytes = $4, updated_at = now()
         WHERE user_id = $1 AND revision = $2 RETURNING revision`,
        [user, base, data, bytes],
      );
      if (updated.rowCount) return reply(request, 200, { revision: updated.rows[0].revision });
      if (base === 0) {
        const inserted = await pool.query(
          `INSERT INTO planners (user_id, revision, data, bytes) VALUES ($1, 1, $2, $3)
           ON CONFLICT (user_id) DO NOTHING RETURNING revision`,
          [user, data, bytes],
        );
        if (inserted.rowCount) return reply(request, 200, { revision: 1 });
      }
      return reply(request, 409, { error: "Another device synced first." });
    }

    return reply(request, 404, { error: "Not found." });
  } catch (error) {
    console.error("sync error", error);
    return reply(request, 500, { error: "Sync is having trouble. Try again soon." });
  }
}
