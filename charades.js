const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const COLORS = ["#ffc93c", "#ff5d8f", "#2ed3b7", "#4d9dff", "#b388ff", "#ff9f43", "#7bed9f", "#ff6b6b"];
const TEAM_META = [{ name: "Team Red", cls: "red", color: "#ff6b6b" }, { name: "Team Blue", cls: "blue", color: "#4d9dff" }];

const S = {
  players: store.get("gn_players", []),
  mode: "small", cat: "bolly", secs: 60,
  teams: [], scores: {}, turn: 0, acted: [],
  used: store.get("gn_used", []),
  actor: null, movie: null, over: false
};

const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const show = id => { document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id)); window.scrollTo(0, 0); };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

/* ---------- setup ---------- */
function renderPlayers() {
  const box = $("#chips"); box.innerHTML = "";
  S.players.forEach((p, i) => {
    const c = el("span", "chip", p);
    const x = el("button", "", "×"); x.setAttribute("aria-label", "Remove " + p);
    x.onclick = () => { S.players.splice(i, 1); store.set("gn_players", S.players); renderPlayers(); };
    c.appendChild(x); box.appendChild(c);
  });
  const n = S.players.length;
  $("#countHint").textContent = n === 0 ? "Add everyone who is playing." :
    n + (n === 1 ? " player" : " players") + (n >= 6 ? ". Big group, two teams works best." : n >= 3 ? ". Small group mode fits." : ". Need at least 3.");
}
function addPlayer() {
  const inp = $("#nameIn"); const name = inp.value.trim().replace(/\s+/g, " ");
  if (!name) return;
  if (S.players.some(p => p.toLowerCase() === name.toLowerCase())) { $("#setupErr").textContent = name + " is already in."; return; }
  $("#setupErr").textContent = "";
  S.players.push(name); store.set("gn_players", S.players);
  inp.value = ""; inp.focus(); renderPlayers();
}
$("#addBtn").onclick = addPlayer;
$("#nameIn").addEventListener("keydown", e => { if (e.key === "Enter") addPlayer(); });

function optGroup(rowId, onPick) {
  const row = $(rowId);
  row.querySelectorAll(".opt").forEach(b => b.onclick = () => {
    row.querySelectorAll(".opt").forEach(o => o.classList.remove("on"));
    b.classList.add("on"); onPick(b.dataset.v);
  });
}
optGroup("#catRow", v => S.cat = v);
optGroup("#modeRow", v => S.mode = v);
optGroup("#timeRow", v => { S.secs = +v; $("#customSecs").value = ""; });
$("#customSecs").addEventListener("input", e => {
  const v = parseInt(e.target.value, 10);
  if (v >= 10 && v <= 600) { S.secs = v; $("#timeRow").querySelectorAll(".opt").forEach(o => o.classList.remove("on")); }
});

$("#startBtn").onclick = () => {
  const n = S.players.length, err = $("#setupErr");
  const custom = $("#customSecs").value;
  if (custom && !(parseInt(custom, 10) >= 10 && parseInt(custom, 10) <= 600)) { err.textContent = "Custom time must be between 10 and 600 seconds."; return; }
  if (S.mode === "small" && n < 3) { err.textContent = "Add at least 3 players."; return; }
  if (S.mode === "teams" && n < 4) { err.textContent = "Two teams needs at least 4 players."; return; }
  err.textContent = "";
  if (S.mode === "teams") { makeTeams(); show("s-teams"); } else { newGame(); }
};

/* ---------- teams ---------- */
function makeTeams() {
  const mixed = shuffle(S.players);
  S.teams = TEAM_META.map(m => ({ ...m, members: [], score: 0 }));
  mixed.forEach((p, i) => S.teams[i % 2].members.push(p));
  const box = $("#teamsBox"); box.innerHTML = "";
  S.teams.forEach(t => {
    const c = el("div", "card team " + t.cls); c.appendChild(el("h3", "", t.name));
    const ul = el("ul"); t.members.forEach(m => ul.appendChild(el("li", "", m))); c.appendChild(ul); box.appendChild(c);
  });
}
$("#reshuffle").onclick = makeTeams;
$("#teamsGo").onclick = newGame;

/* ---------- game ---------- */
function newGame() {
  S.over = false; S.turn = 0; S.scores = {};
  S.players.forEach(p => S.scores[p] = 0);
  S.teams.forEach(t => t.score = 0);
  S.acted = S.mode === "teams" ? [[], []] : [];
  nextSpin();
}
function pool() {
  if (S.mode === "teams") {
    const t = S.teams[S.turn % 2], done = S.acted[S.turn % 2];
    let left = t.members.filter(m => !done.includes(m));
    if (!left.length) { S.acted[S.turn % 2] = []; left = t.members.slice(); }
    return left;
  }
  let left = S.players.filter(p => !S.acted.includes(p));
  if (!left.length) { S.acted = []; left = S.players.slice(); }
  return left;
}
let wheelNames = [], rot = 0, spinning = false;
function nextSpin() {
  wheelNames = shuffle(pool());
  const tag = $("#turnTag");
  if (S.mode === "teams") {
    const t = S.teams[S.turn % 2];
    tag.textContent = t.name + "'s turn"; tag.style.background = t.color; tag.style.color = "#16163a"; tag.style.display = "";
    $("#topInfo").textContent = S.teams.map(x => x.name.replace("Team ", "") + " " + x.score).join("  ·  ");
  } else { tag.style.display = "none"; $("#topInfo").textContent = "Turn " + (S.turn + 1); }
  $("#spinTitle").textContent = wheelNames.length === 1 ? "Last one left this round" : "Who is acting?";
  $("#spinBtn").disabled = false;
  drawWheel(); show("s-spin");
}

/* ---------- wheel ---------- */
const cv = $("#wheel"), ctx = cv.getContext("2d");
function drawWheel() {
  const n = wheelNames.length, R = cv.width / 2, arc = 2 * Math.PI / n;
  ctx.clearRect(0, 0, cv.width, cv.height);
  ctx.save(); ctx.translate(R, R);
  for (let i = 0; i < n; i++) {
    const a0 = rot + i * arc;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, R - 8, a0, a0 + arc); ctx.closePath();
    ctx.fillStyle = COLORS[i % COLORS.length];
    if (n > 1 && i === n - 1 && i % COLORS.length === 0) ctx.fillStyle = COLORS[3];
    ctx.fill(); ctx.strokeStyle = "#12122b"; ctx.lineWidth = 5; ctx.stroke();
    ctx.save(); ctx.rotate(a0 + arc / 2);
    ctx.fillStyle = "#16163a"; ctx.textAlign = "right"; ctx.textBaseline = "middle";
    const size = n > 12 ? 26 : n > 8 ? 32 : 40;
    ctx.font = "800 " + size + "px system-ui, sans-serif";
    let name = wheelNames[i]; if (name.length > 13) name = name.slice(0, 12) + "…";
    ctx.fillText(name, R - 34, 0); ctx.restore();
  }
  ctx.beginPath(); ctx.arc(0, 0, 44, 0, 2 * Math.PI); ctx.fillStyle = "#12122b"; ctx.fill();
  ctx.lineWidth = 6; ctx.strokeStyle = "#fff"; ctx.stroke();
  ctx.restore();
}
$("#spinBtn").onclick = () => {
  if (spinning) return;
  spinning = true; $("#spinBtn").disabled = true; initAudio();
  const n = wheelNames.length, arc = 2 * Math.PI / n, w = Math.floor(Math.random() * n);
  const jitter = (Math.random() - 0.5) * arc * 0.7;
  let target = -Math.PI / 2 - (w + 0.5) * arc + jitter;
  const TWO = 2 * Math.PI;
  while (target < rot + 5 * TWO) target += TWO;
  const from = rot, dur = 4200, t0 = performance.now();
  let lastTick = 0;
  (function frame(now) {
    const t = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - t, 4);
    rot = from + (target - from) * e; drawWheel();
    const tick = Math.floor(rot / arc); if (tick !== lastTick) { lastTick = tick; beep(900, 0.02, 0.04); }
    if (t < 1) return requestAnimationFrame(frame);
    rot = target % TWO; spinning = false; S.actor = wheelNames[w];
    setTimeout(() => { $("#passName").textContent = S.actor; show("s-pass"); }, 700);
  })(t0);
};

/* ---------- movie ---------- */
function pickMovie() {
  let list = [];
  if (S.cat !== "holly") list = list.concat(MOVIES.bolly.map(m => ({ m, tag: "Bollywood" })));
  if (S.cat !== "bolly") list = list.concat(MOVIES.holly.map(m => ({ m, tag: "Hollywood" })));
  let fresh = list.filter(x => !S.used.includes(x.m));
  if (!fresh.length) { S.used = S.used.filter(u => !list.some(x => x.m === u)); fresh = list; }
  S.movie = fresh[Math.floor(Math.random() * fresh.length)];
  S.used.push(S.movie.m); store.set("gn_used", S.used);
  $("#movieName").textContent = S.movie.m; $("#movieTag").textContent = S.movie.tag;
}
$("#showMovie").onclick = () => { $("#revealFor").textContent = "Only " + S.actor + " should see this"; pickMovie(); show("s-reveal"); };
$("#swapMovie").onclick = pickMovie;

/* ---------- timer ---------- */
let audio = null, tickId = null, endAt = 0, remaining = 0, paused = false, lastWhole = -1;
function initAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {} }
function beep(freq, dur, vol) {
  if (!audio) return;
  try {
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq; g.gain.value = vol || 0.2; o.connect(g); g.connect(audio.destination);
    o.start(); o.stop(audio.currentTime + dur);
  } catch (e) {}
}
function paintTimer() {
  const s = Math.max(0, Math.ceil(remaining));
  const t = $("#timer");
  t.textContent = s >= 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : s;
  t.classList.toggle("low", s <= 10 && s > 0);
  $("#barFill").style.width = Math.max(0, remaining / S.secs * 100) + "%";
  $("#barFill").style.background = s <= 10 ? "var(--red)" : "var(--teal)";
  if (s !== lastWhole) { if (s <= 5 && s > 0) beep(660, 0.12); lastWhole = s; }
}
function runTimer() {
  endAt = Date.now() + remaining * 1000;
  clearInterval(tickId);
  tickId = setInterval(() => {
    remaining = (endAt - Date.now()) / 1000; paintTimer();
    if (remaining <= 0) { clearInterval(tickId); beep(220, 0.9, 0.3); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); endTurn(false); }
  }, 200);
}
$("#startTimer").onclick = () => {
  initAudio(); remaining = S.secs; paused = false; lastWhole = -1;
  $("#pauseBtn").textContent = "Pause"; $("#peekTxt").innerHTML = "&nbsp;";
  $("#actWho").textContent = S.actor + " is acting" + (S.mode === "teams" ? " for " + S.teams[S.turn % 2].name : "");
  paintTimer(); show("s-act"); runTimer();
};
$("#pauseBtn").onclick = () => {
  paused = !paused; $("#pauseBtn").textContent = paused ? "Resume" : "Pause";
  if (paused) clearInterval(tickId); else runTimer();
};
const peek = $("#peek");
const peekOn = e => { e.preventDefault(); $("#peekTxt").textContent = S.movie.m; };
const peekOff = () => { $("#peekTxt").innerHTML = "&nbsp;"; };
peek.addEventListener("pointerdown", peekOn);
["pointerup", "pointerleave", "pointercancel"].forEach(ev => peek.addEventListener(ev, peekOff));
peek.addEventListener("contextmenu", e => e.preventDefault());
$("#gotIt").onclick = () => { clearInterval(tickId); beep(880, 0.15); setTimeout(() => beep(1175, 0.25), 150); endTurn(true); };
$("#giveUp").onclick = () => { clearInterval(tickId); endTurn(false); };

/* ---------- result ---------- */
function endTurn(guessed) {
  $("#resMovie").textContent = S.movie.m;
  const gc = $("#guesserCard"), next = $("#nextTurn");
  gc.style.display = "none"; next.disabled = false;
  if (S.mode === "teams") {
    const t = S.teams[S.turn % 2];
    if (guessed) t.score++;
    $("#resTitle").textContent = guessed ? "Point for " + t.name + "! 🎉" : "Time's up ⏰";
    S.acted[S.turn % 2].push(S.actor);
  } else {
    S.acted.push(S.actor);
    if (guessed) {
      $("#resTitle").textContent = "Guessed! 🎉";
      gc.style.display = ""; next.disabled = true;
      const row = $("#guesserRow"); row.innerHTML = "";
      S.players.filter(p => p !== S.actor).forEach(p => {
        const b = el("button", "opt", p);
        b.onclick = () => {
          if (next.disabled === false) return;
          S.scores[p]++; S.scores[S.actor]++;
          row.querySelectorAll(".opt").forEach(o => o.disabled = true); b.classList.add("on");
          next.disabled = false; renderScores($("#resScores"));
        };
        row.appendChild(b);
      });
    } else { $("#resTitle").textContent = "Nobody got it ⏰"; }
  }
  renderScores($("#resScores")); show("s-result");
}
function standings() {
  const rows = S.mode === "teams" ? S.teams.map(t => [t.name, t.score]) : S.players.map(p => [p, S.scores[p] || 0]);
  return rows.sort((a, b) => b[1] - a[1]);
}
function renderScores(box) {
  box.innerHTML = "";
  standings().forEach(([n, s]) => { const r = el("div", "score"); r.appendChild(el("span", "", n)); r.appendChild(el("b", "", s)); box.appendChild(r); });
}
$("#nextTurn").onclick = () => { S.turn++; nextSpin(); };

/* ---------- scores / end ---------- */
function showEnd(final) {
  S.over = final;
  renderScores($("#endScores"));
  const st = standings();
  if (final) {
    const top = st[0][1], winners = st.filter(r => r[1] === top).map(r => r[0]);
    $("#endTitle").textContent = top === 0 ? "No points scored 😅" : winners.length > 1 ? "It's a tie! 🤝" : winners[0] + " wins! 🏆";
    $("#endSub").textContent = top === 0 ? "" : winners.length > 1 ? winners.join(" and ") + " share it." : "Small group scoring: the actor and the guesser each get a point.";
    if (S.mode === "teams" && winners.length === 1) $("#endSub").textContent = "After " + S.turn + " turns.";
  } else { $("#endTitle").textContent = "Scores"; $("#endSub").textContent = "After " + S.turn + (S.turn === 1 ? " turn" : " turns"); }
  $("#backToGame").style.display = final ? "none" : "";
  $("#finish").style.display = final ? "none" : "";
  $("#again").style.display = final ? "" : "none";
  $("#newSetup").style.display = final ? "" : "none";
  show("s-end");
}
$("#scoresBtn").onclick = () => showEnd(false);
$("#backToGame").onclick = () => show("s-spin");
$("#finish").onclick = () => showEnd(true);
$("#again").onclick = () => { if (S.mode === "teams") { makeTeams(); show("s-teams"); } else newGame(); };
$("#newSetup").onclick = () => { $("#topInfo").textContent = ""; show("s-setup"); };

renderPlayers();
