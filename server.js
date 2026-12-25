// Serves the roadmap page and a tiny progress API backed by SQLite.
// No dependencies: node:sqlite ships with Node 24.
import { DatabaseSync } from "node:sqlite";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const PORT = Number(process.env.PORT || 8080);
const DB_PATH = process.env.DB_PATH || "/data/roadmap.db";
const here = dirname(fileURLToPath(import.meta.url));
const page = readFileSync(join(here, "public", "index.html"));

const db = new DatabaseSync(DB_PATH);
// WAL keeps readers and the writer from blocking each other and survives a
// kill mid-write; the -wal and -shm files live next to the database.
db.exec("PRAGMA journal_mode = WAL");
db.exec(`
  CREATE TABLE IF NOT EXISTS progress (
    key        TEXT PRIMARY KEY,   -- "<phase index>-<objective index>"
    completed  INTEGER NOT NULL CHECK (completed IN (0, 1)),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )
`);

const selectAll = db.prepare("SELECT key, completed FROM progress");
const upsert = db.prepare(`
  INSERT INTO progress (key, completed) VALUES (?, ?)
  ON CONFLICT(key) DO UPDATE SET
    completed = excluded.completed,
    updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
`);

const KEY = /^\d{1,2}-\d{1,2}$/;
const MAX_BODY = 1024;

function send(res, status, body, type = "application/json") {
  res.writeHead(status, {
    "content-type": type,
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(body);
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", (c) => {
      size += c.length;
      if (size > MAX_BODY) {
        reject(Object.assign(new Error("body too large"), { status: 413 }));
        req.destroy();
      } else chunks.push(c);
    });
    req.on("end", () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString() || "null"));
      } catch {
        reject(Object.assign(new Error("invalid JSON"), { status: 400 }));
      }
    });
    req.on("error", reject);
  });
}

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, "http://x");
  try {
    if (req.method === "GET" && (pathname === "/" || pathname === "/index.html")) {
      return send(res, 200, page, "text/html; charset=utf-8");
    }
    if (req.method === "GET" && pathname === "/healthz") {
      db.prepare("SELECT 1").get();
      return send(res, 200, '{"ok":true}');
    }
    if (req.method === "GET" && pathname === "/api/progress") {
      const out = {};
      for (const row of selectAll.all()) out[row.key] = row.completed === 1;
      return send(res, 200, JSON.stringify(out));
    }
    const m = pathname.match(/^\/api\/progress\/([^/]+)$/);
    if (req.method === "PUT" && m) {
      const key = decodeURIComponent(m[1]);
      if (!KEY.test(key)) return send(res, 400, '{"error":"bad key"}');
      const body = await readJson(req);
      if (!body || typeof body.completed !== "boolean") {
        return send(res, 400, '{"error":"completed must be a boolean"}');
      }
      upsert.run(key, body.completed ? 1 : 0);
      return send(res, 200, JSON.stringify({ key, completed: body.completed }));
    }
    send(res, 404, '{"error":"not found"}');
  } catch (e) {
    const status = e.status || 500;
    if (status === 500) console.error(e);
    send(res, status, JSON.stringify({ error: e.message }));
  }
});

server.listen(PORT, () => console.log(`listening on :${PORT}, db ${DB_PATH}`));

// Close the database cleanly so the WAL is checkpointed on a rollout.
for (const sig of ["SIGTERM", "SIGINT"]) {
  process.on(sig, () => server.close(() => { db.close(); process.exit(0); }));
}
