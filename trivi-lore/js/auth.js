// Discord sign-in through Supabase Auth (no SDK: plain REST, implicit OAuth flow).
// The session lives in this browser only; nothing but the Discord name and avatar is shown publicly.
import { LEADERBOARD as CFG } from "./config.js";

const KEY = "trivi.auth", PENDING = "trivi.pendingGlobal";
const base = () => CFG.url.replace(/\/$/, "");
const get = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

export const Auth = { online: !!(CFG.url && CFG.anonKey), error: null };

// Name and avatar exactly as the database derives them (see the setup SQL).
function profile(u) {
  const m = (u && u.user_metadata) || {};
  const name = String((m.custom_claims && m.custom_claims.global_name) || m.full_name || m.name || "Player").replace(/#0$/, "").slice(0, 32);
  const avatar = typeof m.avatar_url === "string" && m.avatar_url.startsWith("https://cdn.discordapp.com/") ? m.avatar_url : null;
  return { id: u.id, name, avatar };
}

async function call(path, opts = {}, token) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 10000);
  try {
    const r = await fetch(base() + "/auth/v1/" + path, { ...opts, signal: ctl.signal,
      headers: { apikey: CFG.anonKey, "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}), ...(opts.headers || {}) } });
    if (!r.ok) throw new Error("auth " + r.status);
    return r.status === 204 ? null : r.json();
  } finally { clearTimeout(t); }
}

// Run once on page load: pick up the tokens Supabase puts in the URL after Discord sign-in.
Auth.handleRedirect = async () => {
  const h = location.hash.replace(/^#/, "");
  if (!h || !/access_token=|error=/.test(h)) return false;
  const q = new URLSearchParams(h);
  history.replaceState(null, "", location.pathname + location.search); // keep tokens out of the address bar
  if (q.get("error")) { Auth.error = (q.get("error_description") || "Discord sign-in was cancelled.").replace(/\+/g, " "); return false; }
  const s = { access_token: q.get("access_token"), refresh_token: q.get("refresh_token"),
    expires_at: Number(q.get("expires_at")) || Math.floor(Date.now() / 1000) + Number(q.get("expires_in") || 3600) };
  try { s.user = profile(await call("user", {}, s.access_token)); put(KEY, s); return true; }
  catch (e) { Auth.error = "Couldn't finish Discord sign-in. Please try again."; return false; }
};

// A valid session or null (refreshes an expired access token).
Auth.session = async () => {
  if (!Auth.online) return null;
  let s = get(KEY); if (!s) return null;
  if (s.expires_at - 60 < Date.now() / 1000) {
    try {
      const r = await call("token?grant_type=refresh_token", { method: "POST", body: JSON.stringify({ refresh_token: s.refresh_token }) });
      s = { access_token: r.access_token, refresh_token: r.refresh_token, expires_at: r.expires_at || Math.floor(Date.now() / 1000) + (r.expires_in || 3600), user: r.user ? profile(r.user) : s.user };
      put(KEY, s);
    } catch (e) { put(KEY, null); return null; }
  }
  return s;
};
Auth.cachedUser = () => (Auth.online && get(KEY) ? get(KEY).user : null);

// Leaves the page for Discord; `pending` (a finished run) is submitted when the player comes back.
Auth.signIn = (pending) => {
  if (pending) put(PENDING, pending);
  const back = location.origin + location.pathname;
  location.href = `${base()}/auth/v1/authorize?provider=discord&redirect_to=${encodeURIComponent(back)}`;
};
Auth.takePending = () => { const p = get(PENDING); put(PENDING, null); return p; };
Auth.signOut = async () => {
  const s = get(KEY); put(KEY, null);
  if (s) { try { await call("logout", { method: "POST" }, s.access_token); } catch (e) {} }
};
