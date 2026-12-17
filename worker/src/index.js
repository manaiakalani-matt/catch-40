// Catch 40 global leaderboard API (Cloudflare Worker + D1)
//   GET  /scores?period=all|month|week&limit=50
//   POST /scores  {name, res:[40 x 0|2..6], game_id, device}
const ALLOWED = ["https://manaiakalani-matt.github.io", "http://localhost:8740", "http://127.0.0.1:8740"];
const N = 40;
const pts = d => d === 2 ? 3 : d === 3 ? 2 : d >= 4 ? 1 : 0;

function cors(req){
  const o = req.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED.includes(o) ? o : ALLOWED[0],
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    "Vary": "Origin",
  };
}
const json = (req, data, status = 200, extra = {}) =>
  new Response(JSON.stringify(data), {status, headers: {"Content-Type": "application/json", ...cors(req), ...extra}});

async function sha(s){
  const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
  return [...new Uint8Array(b)].slice(0, 12).map(x => x.toString(16).padStart(2, "0")).join("");
}

const SINCE = {week: 7 * 864e5, month: 30 * 864e5};

export default {
  async fetch(req, env){
    const url = new URL(req.url);
    if (req.method === "OPTIONS") return new Response(null, {headers: cors(req)});
    if (url.pathname !== "/scores") return json(req, {ok: true, service: "catch40"});

    if (req.method === "GET"){
      const period = url.searchParams.get("period") || "all";
      const limit = Math.min(Math.max(parseInt(url.searchParams.get("limit")) || 50, 1), 100);
      const since = SINCE[period] ? Date.now() - SINCE[period] : 0;
      const {results} = await env.DB.prepare(
        "SELECT name, score, two, created_at, game_id, device FROM scores WHERE created_at >= ? ORDER BY score DESC, two DESC, created_at ASC LIMIT ?"
      ).bind(since, limit).all();
      const {total} = await env.DB.prepare("SELECT COUNT(*) AS total FROM scores WHERE created_at >= ?").bind(since).first();
      return json(req, {period, total, scores: results}, 200, {"Cache-Control": "public, max-age=10"});
    }

    if (req.method === "POST"){
      let b;
      try { b = await req.json(); } catch { return json(req, {error: "Bad JSON"}, 400); }
      const res = b && b.res;
      if (!Array.isArray(res) || res.length !== N || !res.every(d => d === 0 || (Number.isInteger(d) && d >= 2 && d <= 6)))
        return json(req, {error: "Invalid game"}, 400);
      const name = String(b.name || "").replace(/[\u0000-\u001f<>]/g, "").trim().slice(0, 16) || "Player";
      const game_id = String(b.game_id || "").slice(0, 40);
      const device = String(b.device || "").slice(0, 40);
      if (!game_id) return json(req, {error: "Missing game id"}, 400);
      const score = res.reduce((s, d) => s + pts(d), 0);
      const two = res.filter(d => d === 2).length;
      const ip = await sha((req.headers.get("CF-Connecting-IP") || "") + "|catch40");
      const now = Date.now();

      const dup = await env.DB.prepare("SELECT id FROM scores WHERE game_id = ?").bind(game_id).first();
      if (!dup){
        const recent = await env.DB.prepare("SELECT COUNT(*) AS c FROM scores WHERE ip = ? AND created_at > ?").bind(ip, now - 60e3).first();
        if (recent.c >= 5) return json(req, {error: "Slow down"}, 429);
        await env.DB.prepare("INSERT INTO scores (name, score, two, res, game_id, device, ip, created_at) VALUES (?,?,?,?,?,?,?,?)")
          .bind(name, score, two, res.join(""), game_id, device, ip, now).run();
      }
      const {rank} = await env.DB.prepare("SELECT COUNT(*) + 1 AS rank FROM scores WHERE score > ?").bind(score).first();
      return json(req, {ok: true, score, rank});
    }
    return json(req, {error: "Method not allowed"}, 405);
  },
};
