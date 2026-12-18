// Checks the MySQL connection from .env.local and shows what's in each table.
// Run with:  npm run db:check
import { readFileSync } from "node:fs";
import mysql from "mysql2/promise";

function loadEnv() {
  try {
    for (const line of readFileSync(".env.local", "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
    }
  } catch {
    /* no .env.local */
  }
}

loadEnv();
const raw = process.env.DATABASE_URL;
if (!raw) {
  console.log("DATABASE_URL is not set in .env.local, so the shop is using files (content/ and uploads/).");
  console.log("Add for example:  DATABASE_URL=mysql://root:@localhost:3306/aura_store");
  process.exit(1);
}

const u = new URL(raw);
const database = decodeURIComponent(u.pathname.slice(1)) || "aura_store";
const cfg = { host: u.hostname || "localhost", port: Number(u.port || 3306), user: decodeURIComponent(u.username || "root"), password: decodeURIComponent(u.password || "") };

try {
  const conn = await mysql.createConnection(cfg);
  const [[ver]] = await conn.query("SELECT VERSION() AS v");
  console.log(`✓ Connected to MySQL ${ver.v} at ${cfg.host}:${cfg.port} as ${cfg.user}`);
  const [dbs] = await conn.query("SHOW DATABASES LIKE ?", [database]);
  if (!dbs.length) {
    console.log(`• Database "${database}" doesn't exist yet. It is created automatically the first time you open the shop (npm run dev).`);
    await conn.end();
    process.exit(0);
  }
  await conn.query(`USE \`${database}\``);
  for (const t of ["store_content", "inventory", "orders", "customers", "media", "app_secrets"]) {
    try {
      const [[r]] = await conn.query(`SELECT COUNT(*) AS n FROM \`${t}\``);
      console.log(`  ${t.padEnd(14)} ${r.n} row(s)`);
    } catch {
      console.log(`  ${t.padEnd(14)} not created yet (open the shop once)`);
    }
  }
  await conn.end();
  console.log(`✓ Database "${database}" is ready.`);
} catch (e) {
  console.error("✗ Couldn't connect:", e.message);
  if (e.code === "ECONNREFUSED") console.error("  MySQL isn't running. Start it in XAMPP (Start next to MySQL) or the MySQL service.");
  if (e.code === "ER_ACCESS_DENIED_ERROR") console.error("  Wrong user or password in DATABASE_URL.");
  process.exit(1);
}
