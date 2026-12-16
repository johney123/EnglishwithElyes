// Saves a booking request or a contact message after checking Cloudflare Turnstile.
// The website only uses this when CONFIG.turnstileSiteKey is set in index.html.
// It needs two environment variables in Vercel (Project → Settings → Environment Variables):
//   TURNSTILE_SECRET_KEY  the Turnstile widget's secret key (Cloudflare dashboard)
//   SUPABASE_SECRET_KEY   a Supabase secret key, sb_secret_... (Supabase → Settings → API Keys)
// Neither value ever reaches the browser.

const SUPABASE_URL = process.env.SUPABASE_URL || "https://zbwgsvunvivrfxlkskex.supabase.co";
function envAny(name) {
  if (process.env[name]) return process.env[name];
  const k = Object.keys(process.env).find(x => x.toUpperCase() === name && process.env[x]);
  return k ? process.env[k] : "";
}
const COLLECTIONS = ["bookings", "messages"];
const MAX_BYTES = 15000;

function reply(res, status, code) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(status < 300 ? { ok: true } : { ok: false, code }));
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  if (typeof req.body === "string") return JSON.parse(req.body);
  let raw = "";
  for await (const chunk of req) { raw += chunk; if (raw.length > MAX_BYTES * 2) throw new Error("too large"); }
  return JSON.parse(raw || "{}");
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return reply(res, 405, "method"); }
  // Names are case-sensitive in Vercel; also accept any capitalisation (e.g. "TurnStile_Secret_Key").
  const secret = envAny("TURNSTILE_SECRET_KEY"), dbKey = envAny("SUPABASE_SECRET_KEY");
  if (!secret || !dbKey) return reply(res, 503, "not_configured");

  let body;
  try { body = await readBody(req); } catch (e) { return reply(res, 400, "bad_request"); }
  const { collection, id, data, token } = body || {};
  if (!COLLECTIONS.includes(collection) || typeof id !== "string" || !/^[A-Za-z0-9_-]{4,64}$/.test(id)
      || !data || typeof data !== "object" || Array.isArray(data)) return reply(res, 400, "bad_request");
  if ((data.status ?? "new") !== "new") return reply(res, 400, "bad_request");
  if (Buffer.byteLength(JSON.stringify(data)) > MAX_BYTES) return reply(res, 413, "too_large");
  if (typeof token !== "string" || !token || token.length > 4096) return reply(res, 400, "captcha");

  const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim();
  const form = new URLSearchParams({ secret, response: token });
  if (ip) form.set("remoteip", ip);
  let check = null;
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body: form });
    check = await r.json();
  } catch (e) { console.error("turnstile check failed", e); return reply(res, 502, "captcha_unavailable"); }
  if (!check || check.success !== true) return reply(res, 400, "captcha");

  try {
    const r = await fetch(SUPABASE_URL + "/rest/v1/private_docs", {
      method: "POST",
      headers: { apikey: dbKey, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ collection, id, data })
    });
    if (!r.ok) { console.error("save failed", r.status, await r.text().catch(() => "")); return reply(res, 502, "save_failed"); }
  } catch (e) { console.error("save failed", e); return reply(res, 502, "save_failed"); }
  return reply(res, 201);
};
