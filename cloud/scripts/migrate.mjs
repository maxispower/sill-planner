// Applies schema.sql to the linked Neon branch. Run: node scripts/migrate.mjs
import { readFileSync } from "node:fs";
import pg from "pg";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => /^[A-Z_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]),
);
const client = new pg.Client({ connectionString: env.DATABASE_URL_UNPOOLED });
await client.connect();
await client.query(readFileSync("schema.sql", "utf8"));
const { rows } = await client.query(
  "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1",
);
console.log("tables:", rows.map((r) => r.table_name).join(", "));
await client.end();
