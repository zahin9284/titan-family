// Leaderboard screens: the title-screen overlay and the form on the completion card.
import { Board, checkName, fmtTime } from "./leaderboard.js";

const $ = (id) => document.getElementById(id);
const PREVIEW_NOTE = "PREVIEW MODE · SCORES ARE SAVED ON THIS DEVICE ONLY";

function rowEl(r, rank, me) {
  const li = document.createElement("li"); if (me) li.className = "me";
  [["rk", rank], ["nm", r.name], ["tm", fmtTime(r.seconds)], ["ev", `${r.evidence ?? "–"}/8`]].forEach(([c, v]) => {
    const s = document.createElement("span"); s.className = c; s.textContent = String(v); li.appendChild(s);
  });
  return li;
}
function fill(ol, rows, mine) {
  ol.textContent = "";
  let shown = false;
  rows.forEach((r, i) => {
    const me = !!mine && r.name === mine.row.name && r.seconds === mine.row.seconds && (!mine.row.created_at || r.created_at === mine.row.created_at);
    if (me) shown = true; ol.appendChild(rowEl(r, i + 1, me));
  });
  if (mine && !shown) {
    const gap = document.createElement("li"); gap.className = "gap"; gap.textContent = "···"; ol.appendChild(gap);
    ol.appendChild(rowEl(mine.row, mine.rank, true));
  }
}

// ---------- title screen ----------
export function initTitleBoard() {
  const open = async () => {
    $("board").hidden = false; $("board-close").focus();
    $("board-mode").hidden = Board.online; $("board-mode").textContent = PREVIEW_NOTE;
    const msg = $("board-msg"), ol = $("board-list"); ol.textContent = ""; msg.textContent = "LOADING…";
    try {
      const rows = await Board.top();
      fill(ol, rows, null);
      msg.textContent = rows.length ? "" : "No one has recovered File 001 yet. Be the first.";
    } catch (e) { msg.textContent = "The leaderboard can't be reached right now."; }
  };
  const close = () => { $("board").hidden = true; };
  $("btn-board").addEventListener("click", open);
  $("board-close").addEventListener("click", close);
  $("board").addEventListener("click", (e) => { if (e.target.id === "board") close(); });
  addEventListener("keydown", (e) => { if (e.code === "Escape" && !$("board").hidden) close(); });
}

// ---------- completion card ----------
// run: { seconds, evidence, submitted, onSubmitted(result) }
export function initCompleteBoard(run) {
  const form = $("c-form"), msg = $("c-msg"), ol = $("c-top"), input = $("c-name"), btn = $("c-submit");
  msg.className = "c-msg"; msg.textContent = Board.online ? "" : PREVIEW_NOTE;
  const showResult = async (res) => {
    form.hidden = true;
    msg.textContent = `YOU PLACED #${res.rank} · ${fmtTime(res.row.seconds)}`;
    try { const rows = await Board.top(10); fill(ol, rows, res); ol.hidden = false; } catch (e) { /* the rank line is enough */ }
  };
  if (run.submitted) { showResult(run.submitted); return; }
  form.hidden = false; ol.hidden = true;
  if (run.seconds < 90) { form.hidden = true; msg.textContent = "This run's time can't be recorded."; return; }
  input.addEventListener("keydown", (e) => e.stopPropagation()); // typing E or Tab here must not control the game
  form.onsubmit = async (e) => {
    e.preventDefault();
    const chk = checkName(input.value);
    if (!chk.ok) { msg.className = "c-msg err"; msg.textContent = chk.why; return; }
    btn.disabled = true; msg.className = "c-msg"; msg.textContent = "SENDING…";
    try {
      const res = await Board.submit({ name: chk.name, seconds: run.seconds, evidence: run.evidence });
      run.onSubmitted(res); showResult(res);
    } catch (err) {
      btn.disabled = false; msg.className = "c-msg err";
      msg.textContent = err && err.message && !/^http|abort|fetch/i.test(err.message) ? err.message : "Couldn't reach the leaderboard. Try again.";
    }
  };
}
