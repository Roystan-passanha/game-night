/* Dumb Charades with rooms.
   The host phone owns the game state G and publishes a snapshot after every change.
   Other phones render that snapshot and send actions back to the host. */
const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const COLORS = ["#ffc93c", "#ff5d8f", "#2ed3b7", "#4d9dff", "#b388ff", "#ff9f43", "#7bed9f", "#ff6b6b"];
const TEAM_META = [{ name: "Team Red", cls: "red", color: "#ff6b6b" }, { name: "Team Blue", cls: "blue", color: "#4d9dff" }];
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const uid = () => Math.random().toString(36).slice(2, 10);
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const show = id => { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); };
const cleanName = n => String(n || "").trim().replace(/\s+/g, " ").slice(0, 16);
const cleanCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);

let me = store.get("gn_me", "");
let room = cleanCode(new URLSearchParams(location.search).get("room"));
let isHost = false, G = null, offset = 0;
let H = { acted: [], used: store.get("gn_used", []), seen: {} };   // host-only, never published
let showHere = false, animated = null, animating = null, lastWhole = -1, es = null;

const topicS = () => "gamenight-" + room + "-state";
const topicA = () => "gamenight-" + room + "-act";

/* ---------- home ---------- */
$("#meIn").value = me;
if (room) { $("#homeRoom").style.display = ""; $("#homeMain").style.display = "none"; $("#joinBtn").textContent = "Join room " + room; }
function readMe() {
  me = cleanName($("#meIn").value);
  if (!me) { $("#homeErr").textContent = "Type your name first."; return false; }
  store.set("gn_me", me); $("#homeErr").textContent = ""; return true;
}
function setUrl() { try { history.replaceState(null, "", location.pathname + "?room=" + room); } catch (e) {} }

$("#createBtn").onclick = () => {
  if (!readMe()) return;
  initAudio();
  room = Array.from({ length: 5 }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join("");
  G = { seq: 0, code: room, host: me, phase: "lobby", players: [me], scores: {}, cat: "bolly", mode: "small", secs: 60,
        teams: [], turn: 0, wheel: [], win: null, spinId: null, actor: null, movie: null, endAt: 0, paused: false, remaining: 0, res: null };
  G.scores[me] = 0;
  H.acted = []; becomeHost(); commit();
};
function becomeHost() {
  isHost = true; document.body.classList.add("host"); setUrl();
  es = Net.sub(topicA(), a => { if (!a || !a.id || H.seen[a.id]) return; H.seen[a.id] = 1; apply(a); });
  wake();
}
function join(code) {
  if (!readMe()) return;
  code = cleanCode(code);
  if (code.length < 5) { $("#homeErr").textContent = "Room codes have 5 characters."; return; }
  initAudio(); room = code; setUrl();
  $("#waitMsg").textContent = "Connecting to room " + room + "…"; $("#waitSub").textContent = ""; show("s-wait");
  let first = true;
  es = Net.sub(topicS(), s => {
    if (!s || s.code !== room) return;
    if (G && s.seq <= G.seq && s.host === G.host) return;
    G = s; offset = s.t - Date.now(); render();
  }, () => { Net.pub(topicA(), { a: first ? "join" : "hello", name: me, from: me, id: uid() }); first = false; });
  let tries = 0;
  const retry = setInterval(() => {
    if (G) return clearInterval(retry);
    if (++tries > 3) { clearInterval(retry); $("#waitMsg").textContent = "Can't find room " + room; $("#waitSub").textContent = "Check the code, and that the host's phone is awake with the game open."; return; }
    Net.pub(topicA(), { a: "join", name: me, from: me, id: uid() });
  }, 3000);
}
$("#joinBtn").onclick = () => join(room);
$("#joinCodeBtn").onclick = () => join($("#codeIn").value);

/* resume as host after a refresh */
(function () {
  const saved = store.get("gn_host", null);
  if (saved && saved.G && room && saved.G.code === room && me === saved.G.host) {
    G = saved.G; H.acted = saved.acted || [];
    if (G.phase === "act" && !G.paused) { G.paused = true; G.remaining = Math.max(0, (G.endAt - Date.now()) / 1000); }
    animated = G.spinId; becomeHost(); commit();
  }
})();

/* ---------- send / apply (host is the referee) ---------- */
function send(a) {
  a.from = me; a.id = uid();
  if (isHost) apply(a); else Net.pub(topicA(), a);
}
function commit() {
  G.seq++; G.t = Date.now();
  store.set("gn_host", { G, acted: H.acted });
  Net.pub(topicS(), G).then(ok => { $("#netHint").textContent = ok ? "" : "Offline or rate limited: other phones may not update."; });
  render();
}
function addPlayer(name) {
  name = cleanName(name);
  if (!name || G.players.some(p => p.toLowerCase() === name.toLowerCase())) return;
  G.players.push(name); G.scores[name] = 0;
  if (G.mode === "teams" && G.teams.length && G.phase !== "lobby") {
    const t = G.teams[0].members.length <= G.teams[1].members.length ? G.teams[0] : G.teams[1];
    t.members.push(name);
  }
}
function makeTeams() {
  const mixed = shuffle(G.players);
  G.teams = TEAM_META.map(m => ({ ...m, members: [], score: 0 }));
  mixed.forEach((p, i) => G.teams[i % 2].members.push(p));
}
function startGame() {
  G.turn = 0; G.players.forEach(p => G.scores[p] = 0); G.teams.forEach(t => t.score = 0);
  H.acted = G.mode === "teams" ? [[], []] : [];
  setupSpin();
}
function pool() {
  if (G.mode === "teams") {
    const i = G.turn % 2, t = G.teams[i];
    let left = t.members.filter(m => !H.acted[i].includes(m));
    if (!left.length) { H.acted[i] = []; left = t.members.slice(); }
    return left;
  }
  let left = G.players.filter(p => !H.acted.includes(p));
  if (!left.length) { H.acted = []; left = G.players.slice(); }
  return left;
}
function setupSpin() { G.wheel = shuffle(pool()); G.spinId = null; G.win = null; G.actor = null; G.movie = null; G.res = null; G.phase = "spin"; }
function pickMovie() {
  let list = [];
  if (G.cat !== "holly") list = list.concat(MOVIES.bolly.map(m => ({ m, tag: "Bollywood" })));
  if (G.cat !== "bolly") list = list.concat(MOVIES.holly.map(m => ({ m, tag: "Hollywood" })));
  let fresh = list.filter(x => !H.used.includes(x.m));
  if (!fresh.length) { H.used = H.used.filter(u => !list.some(x => x.m === u)); fresh = list; }
  G.movie = fresh[Math.floor(Math.random() * fresh.length)];
  H.used.push(G.movie.m); store.set("gn_used", H.used);
}
function endTurn(guessed) {
  if (G.mode === "teams") {
    const i = G.turn % 2, t = G.teams[i];
    if (guessed) t.score++;
    H.acted[i].push(G.actor);
    G.res = { title: guessed ? "Point for " + t.name + "! 🎉" : "Time's up ⏰", need: false };
  } else {
    H.acted.push(G.actor);
    G.res = { title: guessed ? "Guessed! 🎉" : "Nobody got it ⏰", need: guessed };
  }
  G.phase = "result";
}
function apply(a) {
  if (!G) return;
  const host = a.from === G.host, priv = host || a.from === G.actor;
  switch (a.a) {
    case "join": addPlayer(a.name); break;
    case "hello": break;
    case "add": if (host) addPlayer(a.name); break;
    case "remove": if (host && G.phase === "lobby" && a.name !== G.host) { G.players = G.players.filter(p => p !== a.name); delete G.scores[a.name]; } break;
    case "set": if (host && ["cat", "mode", "secs"].includes(a.k)) G[a.k] = a.v; break;
    case "begin":
      if (!host || G.phase !== "lobby") break;
      if (G.mode === "teams") { makeTeams(); G.phase = "teams"; } else startGame();
      break;
    case "reshuffle": if (host && G.phase === "teams") makeTeams(); break;
    case "go": if (host && G.phase === "teams") startGame(); break;
    case "spin":
      if (G.phase !== "spin") return;
      G.win = Math.floor(Math.random() * G.wheel.length); G.actor = G.wheel[G.win]; G.spinId = a.id;
      pickMovie(); G.phase = "reveal"; break;
    case "swap": if (priv && G.phase === "reveal") pickMovie(); break;
    case "start": if (priv && G.phase === "reveal") { G.phase = "act"; G.paused = false; G.endAt = Date.now() + G.secs * 1000; } break;
    case "pause":
      if (!host || G.phase !== "act") break;
      if (G.paused) { G.paused = false; G.endAt = Date.now() + G.remaining * 1000; }
      else { G.paused = true; G.remaining = Math.max(0, (G.endAt - Date.now()) / 1000); }
      break;
    case "got": if (priv && G.phase === "act") endTurn(true); break;
    case "giveup": if (priv && G.phase === "act") endTurn(false); break;
    case "timeout": if (host && G.phase === "act") endTurn(false); break;
    case "guesser":
      if (priv && G.phase === "result" && G.res && G.res.need && G.players.includes(a.name) && a.name !== G.actor) {
        G.scores[a.name]++; G.scores[G.actor]++; G.res.need = false; G.res.by = a.name;
      } break;
    case "next": if (G.phase === "result" && !(G.res && G.res.need)) { G.turn++; setupSpin(); } else return; break;
    case "finish": if (host && G.phase !== "lobby") G.phase = "end"; break;
    case "again": if (host) { G.phase = "lobby"; G.teams = []; } break;
    default: return;
  }
  commit();
}

/* ---------- render: every phone draws the same snapshot ---------- */
function standings() {
  const rows = G.mode === "teams" && G.teams.length ? G.teams.map(t => [t.name, t.score]) : G.players.map(p => [p, G.scores[p] || 0]);
  return rows.sort((a, b) => b[1] - a[1]);
}
function setOn(rowId, v) { $(rowId).querySelectorAll(".opt").forEach(o => o.classList.toggle("on", o.dataset.v === String(v))); }
function render() {
  if (!G) return;
  const isActor = me === G.actor, mine = isActor || (isHost && showHere);
  $("#topInfo").textContent = "Room " + G.code + (isHost ? " · host" : "");
  const inGame = ["spin", "reveal", "act", "result"].includes(G.phase);
  $("#liveCard").style.display = inGame ? "" : "none";
  if (inGame) {
    const box = $("#liveScores"); box.innerHTML = "";
    standings().forEach(([n, s]) => { const r = el("div", "score"); r.appendChild(el("span", "", n + (n === me ? " (you)" : ""))); r.appendChild(el("b", "", s)); box.appendChild(r); });
    $("#liveTurn").textContent = "· turn " + (G.turn + 1);
  }

  if (G.phase === "lobby") {
    $("#roomCode").textContent = G.code;
    const box = $("#chips"); box.innerHTML = "";
    G.players.forEach(p => {
      const c = el("span", "chip", p + (p === G.host ? " ★" : ""));
      if (isHost && p !== G.host) { const x = el("button", "", "×"); x.onclick = () => send({ a: "remove", name: p }); c.appendChild(x); }
      else c.style.paddingRight = "14px";
      box.appendChild(c);
    });
    $("#lobbyWait").textContent = "You're in. Waiting for " + G.host + " to start.";
    setOn("#catRow", G.cat); setOn("#modeRow", G.mode); setOn("#timeRow", G.secs);
    return show("s-lobby");
  }
  if (G.phase === "teams") {
    const box = $("#teamsBox"); box.innerHTML = "";
    G.teams.forEach(t => {
      const c = el("div", "card team " + t.cls); c.appendChild(el("h3", "", t.name));
      const ul = el("ul"); t.members.forEach(m => ul.appendChild(el("li", "", m + (m === me ? " (you)" : "")))); c.appendChild(ul); box.appendChild(c);
    });
    return show("s-teams");
  }
  if (G.phase === "spin" || (G.phase === "reveal" && animated !== G.spinId)) {
    const tag = $("#turnTag");
    if (G.mode === "teams") { const t = G.teams[G.turn % 2]; tag.textContent = t.name + "'s turn"; tag.style.background = t.color; tag.style.color = "#16163a"; tag.style.display = ""; }
    else tag.style.display = "none";
    $("#spinTitle").textContent = G.wheel.length === 1 ? "Last one left this round" : "Who is acting?";
    $("#spinBtn").disabled = G.phase !== "spin";
    show("s-spin");
    if (G.phase === "spin") { showHere = false; if (!animating) drawWheel(); return; }
    if (animating !== G.spinId) spinTo(G.win, G.spinId);
    return;
  }
  if (G.phase === "reveal") {
    $("#revealName").textContent = isActor ? "You!" : G.actor;
    $("#revealMine").style.display = mine ? "" : "none";
    $("#revealOthers").style.display = mine ? "none" : "";
    $("#revealFor").textContent = isActor ? "Your movie. Don't let anyone see." : "Only " + G.actor + " should see this";
    $("#movieName").textContent = mine ? G.movie.m : ""; $("#movieTag").textContent = G.movie.tag;
    $("#revealWait").textContent = G.actor + " is reading the movie. Get ready to guess.";
    return show("s-reveal");
  }
  if (G.phase === "act") {
    $("#actWho").textContent = (isActor ? "You are" : G.actor + " is") + " acting" + (G.mode === "teams" ? " for " + G.teams[G.turn % 2].name : "");
    $("#gotIt").style.display = $("#giveUp").style.display = $("#peek").style.display = mine ? "" : "none";
    $("#pauseBtn").textContent = G.paused ? "Resume" : "Pause";
    if (!mine) $("#peekTxt").textContent = G.paused ? "Paused" : "Shout your guesses!";
    else if ($("#peekTxt").textContent !== G.movie.m) $("#peekTxt").innerHTML = "&nbsp;";
    paintTimer(); return show("s-act");
  }
  if (G.phase === "result") {
    $("#resTitle").textContent = G.res.title; $("#resMovie").textContent = G.movie.m;
    const need = G.res.need, can = mine || isHost;
    $("#guesserCard").style.display = need && can ? "" : "none";
    $("#resWait").textContent = need && !can ? "Waiting for " + G.actor + " to pick who guessed it." : G.res.by ? G.res.by + " guessed it. Point each for " + G.res.by + " and " + G.actor + "." : "";
    $("#nextTurn").style.display = need ? "none" : "";
    if (need && can) {
      const row = $("#guesserRow"); row.innerHTML = "";
      G.players.filter(p => p !== G.actor).forEach(p => { const b = el("button", "opt", p); b.onclick = () => send({ a: "guesser", name: p }); row.appendChild(b); });
    }
    return show("s-result");
  }
  if (G.phase === "end") {
    const st = standings(), top = st[0][1], winners = st.filter(r => r[1] === top).map(r => r[0]);
    $("#endTitle").textContent = top === 0 ? "No points scored 😅" : winners.length > 1 ? "It's a tie! 🤝" : winners[0] + " wins! 🏆";
    $("#endSub").textContent = st.map(r => r[0] + " " + r[1]).join("  ·  ");
    return show("s-end");
  }
}

/* ---------- buttons ---------- */
function optGroup(rowId, k, num) { $(rowId).querySelectorAll(".opt").forEach(b => b.onclick = () => { if (k === "secs") $("#customSecs").value = ""; send({ a: "set", k, v: num ? +b.dataset.v : b.dataset.v }); }); }
optGroup("#catRow", "cat"); optGroup("#modeRow", "mode"); optGroup("#timeRow", "secs", true);
$("#customSecs").addEventListener("change", e => { const v = parseInt(e.target.value, 10); if (v >= 10 && v <= 600) send({ a: "set", k: "secs", v }); });
function addFromInput() { const i = $("#nameIn"); if (cleanName(i.value)) send({ a: "add", name: i.value }); i.value = ""; i.focus(); }
$("#addBtn").onclick = addFromInput;
$("#nameIn").addEventListener("keydown", e => { if (e.key === "Enter") addFromInput(); });
$("#startBtn").onclick = () => {
  const n = G.players.length, err = $("#setupErr");
  if (G.mode === "small" && n < 3) { err.textContent = "Need at least 3 players."; return; }
  if (G.mode === "teams" && n < 4) { err.textContent = "Two teams needs at least 4 players."; return; }
  err.textContent = ""; send({ a: "begin" });
};
$("#shareBtn").onclick = () => {
  const url = location.origin + location.pathname + "?room=" + G.code, hint = $("#shareHint");
  if (navigator.share) navigator.share({ title: "Dumb Charades", text: "Join my game, room " + G.code, url }).catch(() => {});
  else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { hint.textContent = "Link copied. Paste it in your group chat."; }, () => { hint.textContent = url; });
  else hint.textContent = url;
};
$("#reshuffle").onclick = () => send({ a: "reshuffle" });
$("#teamsGo").onclick = () => send({ a: "go" });
$("#spinBtn").onclick = () => { initAudio(); $("#spinBtn").disabled = true; send({ a: "spin" }); };
$("#showHere").onclick = () => { showHere = true; render(); };
$("#swapMovie").onclick = () => send({ a: "swap" });
$("#startTimer").onclick = () => { initAudio(); send({ a: "start" }); };
$("#pauseBtn").onclick = () => send({ a: "pause" });
$("#gotIt").onclick = () => { beep(880, 0.15); setTimeout(() => beep(1175, 0.25), 150); send({ a: "got" }); };
$("#giveUp").onclick = () => send({ a: "giveup" });
$("#nextTurn").onclick = () => send({ a: "next" });
$("#finish").onclick = () => send({ a: "finish" });
$("#again").onclick = () => send({ a: "again" });
const peek = $("#peek");
peek.addEventListener("pointerdown", e => { e.preventDefault(); if (G && G.movie) $("#peekTxt").textContent = G.movie.m; });
["pointerup", "pointerleave", "pointercancel"].forEach(ev => peek.addEventListener(ev, () => { $("#peekTxt").innerHTML = "&nbsp;"; }));
peek.addEventListener("contextmenu", e => e.preventDefault());

/* ---------- wheel ---------- */
const cv = $("#wheel"), ctx = cv.getContext("2d");
let rot = 0;
function drawWheel() {
  const names = G.wheel, n = names.length || 1, R = cv.width / 2, arc = 2 * Math.PI / n;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.save(); ctx.translate(R, R);
  for (let i = 0; i < n; i++) {
    const a0 = rot + i * arc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R - 8, a0, a0 + arc); ctx.closePath();
    ctx.fillStyle = (n > 1 && i === n - 1 && i % COLORS.length === 0) ? COLORS[3] : COLORS[i % COLORS.length];
    ctx.fill(); ctx.strokeStyle = "#12122b"; ctx.lineWidth = 5; ctx.stroke();
    ctx.save(); ctx.rotate(a0 + arc / 2);
    ctx.fillStyle = "#16163a"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    ctx.font = "800 " + (n > 12 ? 26 : n > 8 ? 32 : 40) + "px system-ui, sans-serif";
    let name = names[i] || ""; if (name.length > 13) name = name.slice(0, 12) + "…";
    ctx.fillText(name, R - 34, 0); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 2 * Math.PI); ctx.fillStyle = "#12122b"; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.restore();
}
function spinTo(w, id) {
  animating = id;
  const n = G.wheel.length, arc = 2 * Math.PI / n, TWO = 2 * Math.PI;
  let target = -Math.PI / 2 - (w + 0.5) * arc;
  while (target < rot + 5 * TWO) target += TWO;
  const from = rot, dur = 4200, t0 = performance.now();
  let lastTick = 0;
  const done = () => { rot = target % TWO; setTimeout(() => { animated = id; animating = null; render(); }, 700); };
  (function frame(now) {
    if (!G || G.spinId !== id) { animating = null; return; }
    const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
    rot = from + (target - from) * e; drawWheel();
    const tick = Math.floor(rot / arc); if (tick !== lastTick) { lastTick = tick; beep(900, 0.02, 0.04); }
    if (t < 1) requestAnimationFrame(frame); else done();
  })(t0);
}

/* ---------- timer + sound ---------- */
let audio = null;
function initAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {} }
function beep(freq, dur, vol) {
  if (!audio) return;
  try { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = freq; g.gain.value = vol || 0.2; o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + dur); } catch (e) {}
}
function timeLeft() { return G.paused ? G.remaining : (G.endAt - (Date.now() + offset)) / 1000; }
function paintTimer() {
  const left = timeLeft(), s = Math.max(0, Math.ceil(left)), t = $("#timer");
  t.textContent = s >= 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : s;
  t.classList.toggle("low", s <= 10 && s > 0 && !G.paused);
  $("#barFill").style.width = Math.max(0, Math.min(100, left / G.secs * 100)) + "%";
  $("#barFill").style.background = s <= 10 ? "var(--red)" : "var(--teal)";
  if (s !== lastWhole) { if (s <= 5 && s > 0 && !G.paused) beep(660, 0.12); if (s === 0) { beep(220, 0.9, 0.3); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); } lastWhole = s; }
}
setInterval(() => {
  if (!G || G.phase !== "act") { lastWhole = -1; return; }
  paintTimer();
  if (isHost && !G.paused && timeLeft() <= 0) apply({ a: "timeout", from: me, id: uid() });
}, 250);

/* ---------- keep phones in step ---------- */
let lock = null;
function wake() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").then(l => { lock = l; }).catch(() => {}); } catch (e) {} }
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !G) return;
  if (isHost) { wake(); commit(); } else Net.pub(topicA(), { a: "hello", from: me, id: uid() });
});
