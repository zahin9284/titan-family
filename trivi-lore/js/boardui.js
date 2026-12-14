// Leaderboard screens: GLOBAL (Discord accounts) and MY RUNS (this device), plus the completion card.
import { Board, Runs, fmtTime } from "./leaderboard.js";
import { Auth } from "./auth.js";

const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = String(text); return e; };
const fmtDate = (iso) => { const d = new Date(iso); return isNaN(d) ? "—" : d.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" }); };

function avatar(url, name) {
  if (url && /^https:\/\/cdn\.discordapp\.com\//.test(url)) {
    const i = el("img", "av"); i.alt = ""; i.referrerPolicy = "no-referrer"; i.loading = "lazy"; i.src = url;
    i.onerror = () => i.replaceWith(avatar(null, name)); return i;
  }
  return el("span", "av", (String(name || "?").trim()[0] || "?").toUpperCase());
}
function globalRow(r, rank, me) {
  const li = el("li", me ? "me" : "");
  li.append(el("span", "rk", rank));
  const nm = el("span", "nm"); nm.append(avatar(r.avatar, r.name), el("b", "", r.name || "Player")); li.append(nm);
  li.append(el("span", "tm", fmtTime(r.seconds)), el("span", "ev", `${r.evidence ?? "–"}/8`));
  return li;
}
const msg = (id, text, kind) => { const m = $(id); m.textContent = text || ""; m.className = "board-msg" + (kind ? " " + kind : ""); };

// ---------- GLOBAL ----------
let session = null, myGlobal = null;
async function renderAccount() {
  const box = $("acct"); box.textContent = "";
  if (!Board.online) { box.append(el("span", "", "The global leaderboard isn't connected yet."), el("small", "", "Your runs are still saved under MY RUNS.")); return; }
  if (!session) {
    box.append(el("span", "", "Log in with Discord on the main screen to play and join the leaderboard."));
    return;
  }
  const who = el("span", "who"); who.append(avatar(session.user.avatar, session.user.name), el("span", "", "Signed in as " + session.user.name));
  box.append(who);
  const best = Runs.best();
  if (best && (!myGlobal || best.seconds < myGlobal.seconds)) {
    const s = el("button", "btn-small amber", "SUBMIT MY BEST " + fmtTime(best.seconds)); s.type = "button";
    s.onclick = async () => {
      s.disabled = true; msg("board-msg", "SENDING…");
      try { const res = await Board.submit(session, best); await loadGlobal(); msg("board-msg", `YOU'RE #${res.rank} WORLDWIDE`, "good"); }
      catch (e) { s.disabled = false; msg("board-msg", e.message && !/^http|abort|fetch/i.test(e.message) ? e.message : "Couldn't reach the leaderboard. Try again.", "err"); }
    };
    box.append(s);
  }
}
async function loadGlobal(highlight) {
  const ol = $("board-list"); ol.textContent = "";
  session = await Auth.session();
  if (!Board.online) { renderAccount(); msg("board-msg", ""); return; }
  msg("board-msg", "LOADING…");
  try {
    const [rows, mine] = await Promise.all([Board.top(), session ? Board.mine(session.user.id).catch(() => null) : null]);
    myGlobal = mine;
    let shown = false;
    rows.forEach((r, i) => { const me = !!session && r.user_id === session.user.id; if (me) shown = true; ol.append(globalRow(r, i + 1, me)); });
    if (mine && !shown) { ol.append(el("li", "gap", "···")); ol.append(globalRow(mine, highlight?.rank || await Board.rankOf(mine.seconds), true)); }
    msg("board-msg", highlight ? `YOU'RE #${highlight.rank} WORLDWIDE` : rows.length ? "" : "No one has recovered File 001 yet. Be the first.", highlight ? "good" : "");
  } catch (e) { msg("board-msg", "The global leaderboard can't be reached right now.", "err"); }
  renderAccount();
}

// ---------- MY RUNS ----------
function loadMine(highlightId) {
  const runs = Runs.all().slice().sort((a, b) => a.seconds - b.seconds), best = runs[0], pb = $("pb"), ol = $("mine-list");
  pb.textContent = ""; ol.textContent = "";
  if (!best) { pb.append(el("span", "lbl", "NO RUNS YET")); msg("mine-msg", "Finish Chapter 1 to record your first run. Runs are saved on this device only."); return; }
  pb.append(el("span", "lbl", "PERSONAL BEST"), el("span", "big", fmtTime(best.seconds)), el("span", "lbl", `${best.evidence}/8 EVIDENCE · ${fmtDate(best.date)}`));
  runs.slice(0, 20).forEach((r, i) => {
    const li = el("li", r.id === highlightId ? "me" : "");
    li.append(el("span", "rk", i === 0 ? "★" : i + 1), el("span", "nm", fmtDate(r.date)), el("span", "tm", fmtTime(r.seconds)), el("span", "ev", `${r.evidence}/8`));
    ol.append(li);
  });
  msg("mine-msg", `${runs.length} RUN${runs.length === 1 ? "" : "S"} ON THIS DEVICE · TRY TO BEAT YOUR BEST`);
}

// ---------- overlay ----------
function setTab(tab) {
  const g = tab === "global";
  $("tab-global").setAttribute("aria-selected", String(g)); $("tab-mine").setAttribute("aria-selected", String(!g));
  $("panel-global").hidden = !g; $("panel-mine").hidden = g;
}
export function openBoards(tab = "global", opts = {}) {
  $("board").hidden = false; setTab(tab);
  loadGlobal(opts.highlight); loadMine(opts.runId);
  if (opts.error) msg("board-msg", opts.error, "err");
  $("board-close").focus();
}
export function initBoards() {
  const close = () => { $("board").hidden = true; };
  $("btn-board").addEventListener("click", () => openBoards("global"));
  $("board-close").addEventListener("click", close);
  $("board").addEventListener("click", (e) => { if (e.target.id === "board") close(); });
  $("tab-global").addEventListener("click", () => setTab("global"));
  $("tab-mine").addEventListener("click", () => setTab("mine"));
  addEventListener("keydown", (e) => { if (e.code === "Escape" && !$("board").hidden) { e.stopPropagation(); close(); } }, true);
}

// ---------- title screen: Discord login is required to play ----------
// Without a leaderboard configured (local preview), play stays open.
export async function refreshTitle() {
  const play = $("t-play"), login = $("t-login"), acct = $("t-acct");
  if (!Auth.online) { play.hidden = false; login.hidden = true; acct.hidden = true; return; }
  const s = await Auth.session();
  play.hidden = !s; login.hidden = !!s; acct.hidden = !s; acct.textContent = "";
  if (!s) return;
  const who = el("span", "who"); who.append(avatar(s.user.avatar, s.user.name), el("span", "", "Signed in as " + s.user.name));
  const out = el("button", "btn-small", "SIGN OUT"); out.type = "button";
  out.onclick = async () => { out.disabled = true; await Auth.signOut(); session = null; myGlobal = null; refreshTitle(); };
  acct.append(who, out);
}
export function initTitle() {
  $("btn-login").addEventListener("click", () => { $("btn-login").disabled = true; $("btn-login").textContent = "OPENING DISCORD…"; Auth.signIn(null); });
  // a quick first guess from the stored session, so the screen doesn't flicker
  const u = Auth.online ? Auth.cachedUser() : true;
  $("t-play").hidden = !u; $("t-login").hidden = !!u;
  refreshTitle();
}
export const canPlay = () => !Auth.online || !!Auth.cachedUser();

// Back from Discord: submit the run that was waiting (if any), then show where it landed.
export async function afterSignIn(signedIn) {
  const pending = Auth.takePending();
  if (Auth.error) { $("t-login-msg").textContent = Auth.error; refreshTitle(); return; }
  if (!signedIn) return;
  await refreshTitle();
  const s = await Auth.session(); if (!s) return;
  if (!pending) return;
  try { const res = await Board.submit(s, pending); openBoards("global", { highlight: res }); }
  catch (e) { openBoards("global", { error: "Signed in, but the run couldn't be sent. Use SUBMIT MY BEST." }); }
}

// ---------- completion card ----------
// run: { id, seconds, evidence, date }; store: { get sent(), set sent(v) } remembers the global result for this run
export async function initCompleteBoards(run, store) {
  const pbEl = $("c-pb"), g = $("c-global");
  $("c-boards").onclick = () => openBoards("mine", { runId: run.id });
  const res = Runs.add(run);
  if (res.isBest) { pbEl.className = "c-pb"; pbEl.textContent = res.prevBest ? `NEW PERSONAL BEST · ${fmtTime(res.prevBest.seconds - run.seconds)} FASTER` : "FIRST RUN RECORDED"; }
  else { pbEl.className = "c-pb plain"; pbEl.textContent = `YOUR BEST: ${fmtTime(res.prevBest.seconds)} · THIS RUN +${fmtTime(run.seconds - res.prevBest.seconds)}`; }
  g.textContent = "";
  if (!Board.online) return;
  if (run.seconds < 90) { g.append(el("small", "", "This run's time can't go on the global leaderboard.")); return; }
  if (store.sent) { g.append(el("span", "", `GLOBAL RANK #${store.sent.rank}`)); return; }
  const s = await Auth.session();
  if (!s) {
    const b = el("button", "btn-discord", "CONNECT DISCORD TO JOIN THE GLOBAL LEADERBOARD"); b.type = "button";
    b.onclick = () => Auth.signIn({ seconds: run.seconds, evidence: run.evidence });
    g.append(b, el("small", "", "Only your Discord name and avatar are shown. You'll come back here afterwards."));
    return;
  }
  g.append(el("span", "", "SENDING TO THE GLOBAL LEADERBOARD…"));
  try {
    const r = await Board.submit(s, run);
    store.sent = { rank: r.rank };
    g.textContent = "";
    g.append(el("span", "", `GLOBAL RANK #${r.rank}`), el("small", "", r.improved ? `Signed in as ${s.user.name}.` : `Your global best stays at ${fmtTime(r.row.seconds)}.`));
  } catch (e) { g.textContent = ""; g.append(el("span", "err", "Couldn't reach the global leaderboard."), el("small", "", "Your run is saved under MY RUNS; submit it later from the leaderboard.")); }
}
