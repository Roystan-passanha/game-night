/* Chess. Play the bot at six levels, or someone in the room. The board is 3D (drag to turn it), with a flat 2D view as well. */
const GLYPH = { 1: "♟\uFE0E", 2: "♞\uFE0E", 3: "♝\uFE0E", 4: "♜\uFE0E", 5: "♛\uFE0E", 6: "♚\uFE0E" };     // FE0E = plain text, so phones don't swap in a coloured emoji
/* Flat-board pieces are drawn as shapes, not font characters: phones show the pawn character as a black emoji whatever colour you ask for. */
const SIDE = {
  1: [[.3, 0], [.3, .06], [.22, .1], [.24, .16], [.12, .22], [.1, .42], [.17, .46], [.1, .5]],
  4: [[.33, 0], [.33, .08], [.25, .12], [.22, .5], [.29, .54], [.29, .76], [.17, .76], [.17, .67], [.08, .67], [.08, .76]],
  3: [[.32, 0], [.32, .08], [.22, .12], [.12, .3], [.1, .55], [.18, .6], [.1, .66], [.17, .8], [.1, .94], [0, 1]],
  5: [[.35, 0], [.35, .08], [.25, .13], [.14, .35], [.12, .75], [.22, .8], [.14, .86], [.27, 1.1], [.13, .98], [0, 1.1]],
  6: [[.36, 0], [.36, .08], [.26, .13], [.15, .38], [.13, .82], [.24, .87], [.15, .93], [.24, 1.12], [0, 1.14]],
  2: [[.33, 0], [.33, .08], [.24, .12], [.21, .22]]
};
const HORSE = [[-.18, 0], [.22, 0], [.2, .25], [.1, .45], [.22, .62], [.3, .8], [.2, .95], [.05, 1], [0, 1.12], [-.08, .98], [-.2, .8], [-.38, .62], [-.42, .5], [-.3, .46], [-.15, .55], [-.2, .3]];
const pieceSvg = {};
function pieceArt(v) {
  if (pieceSvg[v]) return pieceSvg[v];
  const a = Math.abs(v), fill = v > 0 ? "#ffffff" : "#16161a", line = v > 0 ? "#16161a" : "#f0f0f4", side = SIDE[a];
  const pts = side.map(p => p[0] + "," + -p[1]).concat(side.slice().reverse().map(p => -p[0] + "," + -p[1])).join(" ");
  let extra = "";
  if (a === 1) extra = '<circle cx="0" cy="-.64" r=".17"/>';
  if (a === 3) extra = '<circle cx="0" cy="-1.05" r=".06"/>';
  if (a === 5) extra = '<circle cx="0" cy="-1.16" r=".07"/><circle cx="-.27" cy="-1.13" r=".06"/><circle cx=".27" cy="-1.13" r=".06"/>';
  if (a === 6) extra = '<rect x="-.04" y="-1.44" width=".08" height=".32"/><rect x="-.13" y="-1.36" width=".26" height=".08"/>';
  if (a === 2) extra = '<polygon points="' + HORSE.map(p => (p[0] * .95) + "," + -(p[1] * .95 + .2)).join(" ") + '"/>';
  return (pieceSvg[v] = '<svg viewBox="-.55 -1.5 1.1 1.56" class="pc2" aria-hidden="true"><g fill="' + fill + '" stroke="' + line + '" stroke-width=".05" stroke-linejoin="round"><polygon points="' + pts + '"/>' + extra + "</g></svg>");
}
const BOT = "Bot 🤖";
const BOT_TAUNT = { cap: ["😈", "🍿 Yum", "Thanks for that", "😇 Oops"], check: ["👀 Check", "🫣 Careful", "⏰ Tick tock"], win: ["🤖 Good game", "😎 Too easy"], lose: ["😭", "🫡 Well played", "ಠ_ಠ"] };
let sel = null, targets = [], opt = null, flat = false, want3d = true, worker = null, thinking = null, pendingPromo = null, lastFenShown = "";

let awayDismissed = null;
const colourOf = name => name === G.white ? 1 : name === G.black ? -1 : 0;
const myColour = () => colourOf(me);
const toMove = () => (viewFen().split(" ")[1] === "w" ? G.white : G.black);
function viewFen() { return opt && opt.base === G.fen ? opt.fen : G.fen; }     // shows your own move at once, before the host confirms it
function viewLast() { return opt && opt.base === G.fen ? opt.last : G.last; }

function startGame(swap) {
  const hostSide = G.side === "random" ? pick(["white", "black"]) : G.side;
  let w, b;
  if (swap && G.white && G.black) { w = G.black; b = G.white; }
  else {
    const other = G.mode === "bot" ? BOT : (G.players.includes(G.opp) && G.opp !== G.host ? G.opp : G.players.find(p => p !== G.host));
    w = hostSide === "white" ? G.host : other; b = hostSide === "white" ? other : G.host;
  }
  G.white = w; G.black = b; G.fen = Chess.START; G.last = null; G.log = []; G.over = null; G.turnN = (G.turnN || 0) + 1;
  H.reps = {}; G.phase = "play";
}
function finish(result, why) {
  G.over = { result, why };
  const winner = result === "white" ? G.white : result === "black" ? G.black : null;
  if (winner && G.scores[winner] != null) G.scores[winner]++;
}
function botSay(list) {
  if (Math.random() > 0.45) return;
  const m = { id: uid(), from: BOT, rx: pick(list), ch: "all", ts: Date.now() }; chatIn(m); Net.pub(topicC(), m);
}
function doMove(a) {
  const S = Chess.load(G.fen), mover = S.t > 0 ? G.white : G.black;
  if (G.over || a.from !== mover) return false;
  const m = Chess.legal(S).find(x => x.f === a.f && x.t === a.t && (x.pr || 0) === (x.pr ? (a.pr || 5) : 0));
  if (!m) return false;
  const text = Chess.note(S, m);
  Chess.make(S, m);
  G.fen = Chess.fen(S); G.last = { f: m.f, t: m.t }; G.log.push(text); if (G.log.length > 400) G.log.shift();
  const k = Chess.key(S); H.reps = H.reps || {}; H.reps[k] = (H.reps[k] || 0) + 1;
  const st = Chess.status(S, H.reps[k]);
  if (st.over) finish(st.result, st.why);
  if (mover === BOT) { if (st.over) botSay(st.result === "draw" ? BOT_TAUNT.lose : BOT_TAUNT.win); else if (st.check) botSay(BOT_TAUNT.check); else if (Math.abs(m.x) >= 3) botSay(BOT_TAUNT.cap); }
  else if (G.mode === "bot" && st.over && st.result !== "draw") botSay(BOT_TAUNT.lose);
}
function botTurn() {                // host only: ask the worker for a move when it is the bot's go
  if (!isHost || G.phase !== "play" || G.over || G.mode !== "bot") return;
  const S = Chess.load(G.fen); if ((S.t > 0 ? G.white : G.black) !== BOT) return;
  if (thinking === G.fen) return; thinking = G.fen;
  const fenNow = G.fen, t0 = Date.now();
  const play = mv => {
    if (!mv || !G || G.fen !== fenNow || G.over) return;
    setTimeout(() => { if (G && G.fen === fenNow && isHost) apply({ a: "move", from: BOT, f: mv.f, t: mv.t, pr: mv.pr, id: uid() }); }, Math.max(0, 650 - (Date.now() - t0)));
  };
  try {
    if (!worker) { worker = new Worker("chess-engine.js?v=31"); worker.onerror = () => { worker = null; thinking = null; }; }
    worker.onmessage = e => { if (e.data.id === fenNow) play(e.data.move); };
    worker.postMessage({ id: fenNow, fen: fenNow, level: G.level });
  } catch (e) { setTimeout(() => play(Chess.best(fenNow, G.level)), 50); }      // no worker support: think on the page
}

/* ---------- taps on the board (shared by the 3D and 2D views) ---------- */
function tapSquare(sq) {
  if (!G || G.phase !== "play" || G.over || pendingPromo) return;
  const S = Chess.load(viewFen()), mine = myColour();
  if (!mine || S.t !== mine) return;
  const hit = targets.find(m => m.t === sq);
  if (sel != null && hit) {
    if (hit.pr) { pendingPromo = { f: sel, t: sq }; $("#promo").classList.add("on"); return; }
    return sendMove(sel, sq, 0);
  }
  const v = S.b[sq];
  if (v && (v > 0) === (mine > 0) && sq !== sel) { sel = sq; targets = Chess.legal(S).filter(m => m.f === sq); }
  else { sel = null; targets = []; }
  paint();
}
function sendMove(f, t, pr) {
  const S = Chess.load(G.fen), m = Chess.legal(S).find(x => x.f === f && x.t === t && (x.pr || 0) === (x.pr ? (pr || 5) : 0));
  sel = null; targets = []; pendingPromo = null; $("#promo").classList.remove("on");
  if (!m) return paint();
  Chess.make(S, m); opt = { base: G.fen, fen: Chess.fen(S), last: { f, t } };
  beep(520, 0.05, 0.15);
  send({ a: "move", f, t, pr: pr || 0 });
  paint();
}

/* ---------- drawing ---------- */
function lost(S) {                  // pieces each side has lost, for the bars above and below the board
  const start = { 1: 8, 2: 2, 3: 2, 4: 2, 5: 1 }, have = { 1: {}, "-1": {} };
  for (let i = 0; i < 64; i++) { const v = S.b[i]; if (v) { const c = v > 0 ? 1 : -1; have[c][Math.abs(v)] = (have[c][Math.abs(v)] || 0) + 1; } }
  const out = { 1: "", "-1": "" };
  [1, -1].forEach(c => [5, 4, 3, 2, 1].forEach(p => { const n = Math.max(0, start[p] - (have[c][p] || 0)); out[c] += GLYPH[p].repeat(n); }));
  return out;
}
function paint() {
  if (!G || (G.phase !== "play")) return;
  const fenNow = viewFen(), S = Chess.load(fenNow), last = viewLast(), st = Chess.status(S), mine = myColour();
  const flip = mine === -1, check = st.check ? Chess.kingSq(S, S.t) : -1;
  const tg = targets.map(m => ({ t: m.t, cap: !!(m.x) }));
  // 2D board
  const g = $("#board2d"); g.innerHTML = "";
  for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
    const r = flip ? row : 7 - row, f = flip ? 7 - col : col, sq = r * 8 + f, v = S.b[sq];
    const d = el("button", "sq " + ((r + f) % 2 ? "lt" : "dk") + (sq === sel ? " sel" : "") + (last && (sq === last.f || sq === last.t) ? " last" : "") + (sq === check ? " chk" : ""));
    if (v) { const p = el("span", v > 0 ? "wp" : "bp"); p.innerHTML = pieceArt(v); d.appendChild(p); }
    const t = tg.find(x => x.t === sq); if (t) d.appendChild(el("i", t.cap ? "ring" : "dot"));
    d.setAttribute("aria-label", Chess.sqName(sq)); d.onclick = () => tapSquare(sq);
    g.appendChild(d);
  }
  const use3d = want3d && !flat && typeof Board3D !== "undefined" && Board3D.ready();
  $("#board3d").style.display = use3d ? "" : "none"; g.style.display = use3d ? "none" : "";
  if (use3d) Board3D.set(S.b, { flip, sel, targets: tg, last, check, animate: fenNow !== lastFenShown });
  lastFenShown = fenNow;
  $("#viewBtn").textContent = use3d ? "Switch to flat board" : "Switch to 3D board";
  $("#viewBtn").style.display = typeof Board3D !== "undefined" && Board3D.ready() ? "" : "none";
  $("#resetView").style.display = use3d ? "" : "none";
  // bars
  const gone = lost(S), topC = flip ? 1 : -1, botC = -topC, nameOf = c => (c > 0 ? G.white : G.black), turn = S.t;
  [["#barTop", topC], ["#barBot", botC]].forEach(([id, c]) => {
    const bar = $(id); bar.innerHTML = ""; bar.classList.toggle("on", turn === c && !G.over);
    bar.appendChild(el("span", "pc " + (c > 0 ? "w" : "b")));
    bar.appendChild(el("b", "", nameOf(c) + (nameOf(c) === me ? " (you)" : "")));
    bar.appendChild(el("span", "took", gone[-c]));       // what this side has captured
  });
  const mover = nameOf(turn);
  $("#chessStatus").textContent = G.over ? (G.over.result === "draw" ? "Draw: " + G.over.why + "." : (G.over.result === "white" ? G.white : G.black) + " wins by " + G.over.why + ".")
    : (st.check ? "Check! " : "") + (mover === me ? "Your move. Tap a piece, then where it goes." : mover === BOT ? "The bot is thinking…" : mover + " to move.");
  const lg = $("#moveLog"); lg.innerHTML = "";
  if (!G.log.length) lg.appendChild(el("span", "hint", "No moves yet. White goes first."));
  for (let i = Math.max(0, (G.log.length - 12) & ~1); i < G.log.length; i += 2) lg.appendChild(el("span", "chip", (i / 2 + 1) + ". " + G.log[i] + (G.log[i + 1] ? "  " + G.log[i + 1] : "")));
  // the other player dropped out: offer to carry on against the bot
  const opp = mine > 0 ? G.black : mine < 0 ? G.white : null, oppGone = G.mode === "friend" && !G.over && opp && (G.away || []).includes(opp);
  if (!oppGone) awayDismissed = null;
  $("#awayCard").style.display = oppGone && awayDismissed !== opp ? "" : "none";
  if (oppGone) $("#awayText").textContent = opp + " has left or lost their connection. Carry on against the bot from this position, or wait for them.";
  $("#resign").style.display = !G.over && mine ? "" : "none";
  $("#rematch").style.display = G.over ? "" : "none";
  $("#overNote").textContent = G.over && !isHost ? "The host can start a rematch." : "";
  if (G.over) party("ch" + G.turnN, G.over.result !== "draw" && (G.over.result === "white" ? G.white : G.black) === me);
}

Room.init({
  id: "chess", title: "Chess ♟️", sub: "Play the bot at six levels, or someone in your room. Drag the 3D board to turn it.",
  allowNoPhone: false, chat: true, react: true, settings: ["mode", "level", "side", "opp"],
  defaults: { mode: "bot", level: "amateur", side: "white", opp: null, fen: Chess.START, white: null, black: null, last: null, log: [], over: null, turnN: 0 },
  canStart() { return G.mode === "friend" ? need(2, "or switch to playing the bot") : null; },
  begin() { startGame(false); },
  hideLive() { return G.mode === "bot"; },
  liveNote() { return "wins"; },
  lobby() {
    $("#levelCard").style.display = G.mode === "bot" ? "" : "none";
    const oc = $("#oppCard"), others = G.players.filter(p => p !== G.host);
    oc.style.display = G.mode === "friend" ? "" : "none";
    const row = $("#oppRow"); row.innerHTML = "";
    const cur = others.includes(G.opp) ? G.opp : others[0];
    if (!others.length) row.appendChild(el("p", "hint", "Nobody else is here yet. Share the invite link, and they will show up here."));
    others.forEach(p => { const b = el("button", "opt" + (p === cur ? " on" : ""), p); b.onclick = () => send({ a: "set", k: "opp", v: p }); row.appendChild(b); });
  },
  apply(a, host) {
    switch (a.a) {
      case "move": if (G.phase !== "play" || doMove(a) === false) return false; break;
      case "resign": {
        const c = colourOf(a.from); if (G.phase !== "play" || G.over || !c) return false;
        finish(c > 0 ? "black" : "white", a.from + " resigning"); break;
      }
      case "tobot": {               // the remaining player swaps the missing opponent for the bot
        const c = colourOf(a.from), opp = c > 0 ? G.black : G.white;
        if (G.phase !== "play" || G.over || G.mode !== "friend" || !c || !(G.away || []).includes(opp) || !Chess.LEVELS[a.level]) return false;
        if (c > 0) G.black = BOT; else G.white = BOT;
        G.mode = "bot"; G.level = a.level; G.left = opp; break;
      }
      case "rematch": if (host && G.phase === "play" && G.over) startGame(true); else return false; break;
      default: return false;
    }
  },
  tick() { botTurn(); },
  turn() { return G.phase === "play" && !G.over ? toMove() : null; }, turnKey() { return G.fen; }, turnHint() { return "Your move"; },
  render() {
    if (opt && opt.base !== G.fen) opt = null;
    if (sel != null && Chess.load(G.fen).t !== myColour()) { sel = null; targets = []; }
    show("s-chess"); paint();
  }
});

if (typeof Board3D !== "undefined") Board3D.mount($("#board3d"), tapSquare, () => { if (G && G.phase === "play") paint(); });
$("#viewBtn").onclick = () => { flat = !flat; paint(); };
$("#resetView").onclick = () => { if (typeof Board3D !== "undefined") Board3D.resetView(); };
twoTap($("#resign"), "Tap again to resign this game", () => send({ a: "resign" }));
$("#rematch").onclick = () => send({ a: "rematch" });
document.querySelectorAll("#promo button").forEach(b => b.onclick = () => { if (pendingPromo) sendMove(pendingPromo.f, pendingPromo.t, +b.dataset.p); });
document.querySelectorAll("#awayLevels button").forEach(b => b.onclick = () => send({ a: "tobot", level: b.dataset.v }));
$("#awayWait").onclick = () => { awayDismissed = myColour() > 0 ? G.black : G.white; paint(); };
