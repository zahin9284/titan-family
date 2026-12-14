// Leaderboards: GLOBAL (Supabase, one best time per Discord account) and MY RUNS (this device only).
// Everything read from the database is untrusted text.
import { LEADERBOARD as CFG } from "./config.js";

const RUNS_KEY = "trivi.ch1.runs";
export const MIN_SECONDS = 90, MAX_SECONDS = 86400;
export const Board = { online: !!(CFG.url && CFG.anonKey) };

export function fmtTime(s) {
  s = Math.max(0, Math.round(s)); const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(x).padStart(2, "0")}` : `${m}:${String(x).padStart(2, "0")}`;
}

// ---------- global ----------
async function rest(path, opts = {}, token) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
  try {
    const legacy = !CFG.anonKey.startsWith("sb_");
    const auth = token ? { Authorization: "Bearer " + token } : legacy ? { Authorization: "Bearer " + CFG.anonKey } : {};
    const r = await fetch(`${CFG.url.replace(/\/$/, "")}/rest/v1/${path}`, { ...opts, signal: ctl.signal,
      headers: { apikey: CFG.anonKey, "Content-Type": "application/json", ...auth, ...(opts.headers || {}) } });
    if (!r.ok) throw new Error("http " + r.status);
    return r;
  } finally { clearTimeout(t); }
}

// [{user_id, name, avatar, seconds, evidence, runs, best_at}]
Board.top = async (n = CFG.show) => {
  const r = await rest(`${CFG.table}?select=user_id,name,avatar,seconds,evidence,runs,best_at&order=seconds.asc,best_at.asc&limit=${n}`);
  return r.json();
};
Board.mine = async (userId) => {
  const r = await rest(`${CFG.table}?select=user_id,name,avatar,seconds,evidence,runs,best_at&user_id=eq.${encodeURIComponent(userId)}`);
  return (await r.json())[0] || null;
};
async function rankOf(seconds) {
  const r = await rest(`${CFG.table}?select=user_id&seconds=lt.${seconds}&limit=1`, { headers: { Prefer: "count=exact" } });
  return (Number((r.headers.get("content-range") || "*/0").split("/")[1]) || 0) + 1;
}
// Sends a run for the signed-in player. The database keeps only their best time
// and fills in name + avatar from Discord. Resolves { row, rank, improved }.
Board.submit = async (session, { seconds, evidence }) => {
  seconds = Math.round(seconds);
  if (seconds < MIN_SECONDS || seconds > MAX_SECONDS) throw new Error("This run's time can't be recorded.");
  const before = await Board.mine(session.user.id).catch(() => null);
  const body = { user_id: session.user.id, seconds, evidence: Math.max(0, Math.min(8, evidence | 0)) };
  const r = await rest(`${CFG.table}?on_conflict=user_id`, { method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=representation" }, body: JSON.stringify(body) }, session.access_token);
  const row = (await r.json())[0];
  return { row, rank: await rankOf(row.seconds), improved: !before || row.seconds < before.seconds };
};
Board.rankOf = rankOf;

// ---------- my runs (this device) ----------
export const Runs = {
  all() { try { return JSON.parse(localStorage.getItem(RUNS_KEY) || "[]"); } catch (e) { return []; } },
  best() { const a = Runs.all(); return a.length ? a.reduce((b, r) => (r.seconds < b.seconds ? r : b)) : null; },
  // Records a finished run once (by its id). Returns { run, prevBest, isBest }.
  add(run) {
    const all = Runs.all(), prevBest = Runs.best();
    if (!all.some((r) => r.id === run.id)) {
      all.push(run);
      try { localStorage.setItem(RUNS_KEY, JSON.stringify(all.slice(-100))); } catch (e) {}
    }
    const prev = prevBest && prevBest.id !== run.id ? prevBest : null;
    return { run, prevBest: prev, isBest: !prev || run.seconds < prev.seconds };
  },
};
