import express from "express";
import pg from "pg";
import { createRemoteJWKSet, jwtVerify } from "jose";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const port = Number(process.env.PORT || 3000);
const required = ["DATABASE_URL", "NEON_AUTH_JWKS_URL"];
for (const key of required) if (!process.env[key]) throw new Error("Falta variable de entorno: " + key);

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 10000
});
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL));

app.disable("x-powered-by");
app.use(express.json({ limit: "2mb" }));
app.use(express.static(__dirname, { index: "index.html" }));

async function requireUser(req, res, next) {
  try {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Inicia sesión para continuar." });
    const { payload } = await jwtVerify(token, jwks);
    if (!payload.sub) return res.status(401).json({ error: "Sesión no válida." });
    req.userId = String(payload.sub);
    req.userEmail = typeof payload.email === "string" ? payload.email : null;
    next();
  } catch {
    return res.status(401).json({ error: "La sesión expiró o no es válida. Vuelve a iniciar sesión." });
  }
}

app.get("/healthz", async (_req, res) => {
  try {
    await pool.query("SELECT 1");
    res.json({ ok: true, service: "imperio-ganadero-api" });
  } catch {
    res.status(503).json({ ok: false });
  }
});

app.get("/api/save", requireUser, async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT game_state, revision, updated_at FROM game_saves WHERE owner_user_id = $1",
      [req.userId]
    );
    if (!result.rowCount) return res.json({ save: null, revision: 0 });
    res.json({ save: result.rows[0].game_state, revision: Number(result.rows[0].revision), updatedAt: result.rows[0].updated_at });
  } catch (error) {
    console.error("load-save", error);
    res.status(500).json({ error: "No se pudo cargar la partida." });
  }
});

app.put("/api/save", requireUser, async (req, res) => {
  const state = req.body?.save;
  const expectedRevision = Number(req.body?.revision ?? 0);
  if (!state || typeof state !== "object" || Array.isArray(state)) return res.status(400).json({ error: "La partida enviada no es válida." });
  if (Buffer.byteLength(JSON.stringify(state), "utf8") > 1_500_000) return res.status(413).json({ error: "La partida es demasiado grande." });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query("SELECT revision FROM game_saves WHERE owner_user_id=$1 FOR UPDATE", [req.userId]);
    const revision = current.rowCount ? Number(current.rows[0].revision) : 0;
    if (revision !== expectedRevision) {
      await client.query("ROLLBACK");
      return res.status(409).json({ error: "La partida cambió en otro dispositivo. Recarga antes de guardar.", revision });
    }
    const nextRevision = revision + 1;
    await client.query(
      `INSERT INTO game_saves(owner_user_id, game_state, revision, updated_at)
       VALUES($1,$2::jsonb,$3,now())
       ON CONFLICT(owner_user_id) DO UPDATE
       SET game_state=EXCLUDED.game_state, revision=EXCLUDED.revision, updated_at=now()`,
      [req.userId, JSON.stringify(state), nextRevision]
    );
    await client.query("COMMIT");
    res.json({ ok: true, revision: nextRevision });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("save-game", error);
    res.status(500).json({ error: "No se pudo guardar la partida." });
  } finally {
    client.release();
  }
});

app.get("/api/me", requireUser, async (req, res) => {
  try {
    const result = await pool.query(
      `INSERT INTO player_profiles(user_id, player_name)
       VALUES($1,$2)
       ON CONFLICT(user_id) DO UPDATE SET updated_at=now()
       RETURNING user_id, player_name, created_at`,
      [req.userId, (req.userEmail || "Ganadero").split("@")[0].slice(0,24) || "Ganadero"]
    );
    await pool.query(
      "INSERT INTO ranches(owner_user_id) VALUES($1) ON CONFLICT(owner_user_id) DO NOTHING",
      [req.userId]
    );
    res.json({ player: result.rows[0] });
  } catch (error) {
    console.error("player-profile", error);
    res.status(500).json({ error: "No se pudo cargar el perfil." });
  }
});

app.get(/.*/, (req, res, next) => {
  if (req.path.startsWith("/api/")) return res.status(404).json({ error: "Ruta no encontrada." });
  res.sendFile(path.join(__dirname, "index.html"), error => error && next(error));
});

app.listen(port, "0.0.0.0", () => console.log("Imperio Ganadero online escuchando en " + port));
