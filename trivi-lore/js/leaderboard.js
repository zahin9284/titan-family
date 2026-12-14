// Leaderboard: Supabase (public) or on-device preview mode. All names are untrusted text.
import { LEADERBOARD as CFG } from "./config.js";

const LOCAL_KEY = "trivi.ch1.board";
const ONLINE = !!(CFG.url && CFG.anonKey);
const MIN_SECONDS = 90, MAX_SECONDS = 86400;

// A short block list for public nicknames (the community is anti-toxic; the owner can also delete rows).
const BLOCK_PART = ["fuck", "shit", "bitch", "cunt", "nigg", "faggot", "slut", "whore", "porn", "pussy", "asshole",
  "madarchod", "behenchod", "bokachoda", "khanki", "chudi", "choda", "harami", "kuttar", "gandu"];
const BLOCK_WORD = ["dick", "fag", "sex", "rape", "kill", "nazi", "hitler", "suicide", "magi", "bal", "baal", "shala"];

export const Board = { online: ONLINE };

export function fmtTime(s) {
  s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
}

// Returns { ok, name } or { ok:false, why }
export function checkName(raw) {
  const name = String(raw || "").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 16) return { ok: false, why: "Use 2 to 16 characters." };
  if (!/^[A-Za-z0-9 _.\-]+$/.test(name)) return { ok: false, why: "Letters, numbers, spaces, _ . - only." };
  const flat = name.toLowerCase().replace(/[^a-z]/g, "").replace(/0/g, "o");
  const words = name.toLowerCase().split(/[^a-z0-9]+/);
  if (BLOCK_PART.some((b) => flat.includes(b)) || BLOCK_WORD.some((b) => words.includes(b))) return { ok: false, why: "Please choose a different nickname." };
  return { ok: true, name };
}

async function req(path, opts = {}) {
  const ctl = new AbortController(), timer = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(`${CFG.url.replace(/\/$/, "")}/rest/v1/${path}`, {
      ...opts, signal: ctl.signal,
      // New "sb_publishable_" keys go in the apikey header only; legacy anon (JWT) keys also go in Authorization.
      headers: { apikey: CFG.anonKey, ...(CFG.anonKey.startsWith("sb_") ? {} : { Authorization: `Bearer ${CFG.anonKey}` }), "Content-Type": "application/json", ...(opts.headers || {}) },
    });
    if (!r.ok) throw new Error("http " + r.status);
    return r;
  } finally { clearTimeout(timer); }
}

function localRows() { try { return JSON.parse(localStorage.getItem(LOCAL_KEY) || "[]"); } catch (e) { return []; } }
const sortRows = (rows) => rows.slice().sort((a, b) => a.seconds - b.seconds || String(a.created_at).localeCompare(String(b.created_at)));

// Top rows: [{name, seconds, evidence, created_at}]
Board.top = async (n = CFG.show) => {
  if (!ONLINE) return sortRows(localRows()).slice(0, n);
  const r = await req(`${CFG.table}?select=name,seconds,evidence,created_at&order=seconds.asc,created_at.asc&limit=${n}`);
  return r.json();
};

// Submit a run; resolves { rank, row }
Board.submit = async ({ name, seconds, evidence }) => {
  const chk = checkName(name); if (!chk.ok) throw new Error(chk.why);
  seconds = Math.round(seconds);
  if (seconds < MIN_SECONDS || seconds > MAX_SECONDS) throw new Error("This run's time can't be recorded.");
  const row = { name: chk.name, seconds, evidence: Math.max(0, Math.min(8, evidence | 0)) };
  if (!ONLINE) {
    const rows = localRows(); const r2 = { ...row, created_at: new Date().toISOString() }; rows.push(r2);
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(rows.slice(-200))); } catch (e) {}
    return { rank: sortRows(rows).indexOf(r2) + 1, row: r2 };
  }
  const r = await req(CFG.table, { method: "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(row) });
  const saved = (await r.json())[0] || row;
  const c = await req(`${CFG.table}?select=id&seconds=lt.${seconds}&limit=1`, { headers: { Prefer: "count=exact" } });
  const total = Number((c.headers.get("content-range") || "*/0").split("/")[1]) || 0;
  return { rank: total + 1, row: saved };
};
