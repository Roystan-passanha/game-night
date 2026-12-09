/* Dumb Charades. Plugs into room.js. */
const TEAM_META = [{ name: "Team Red", cls: "red", color: "#ff6b6b" }, { name: "Team Blue", cls: "blue", color: "#6bb8ff" }];
let showHere = false;

function makeTeams() {
  const mixed = shuffle(G.players);
  G.teams = TEAM_META.map(m => ({ ...m, members: [], score: 0 }));
  mixed.forEach((p, i) => G.teams[i % 2].members.push(p));
}
function startGame() {
  G.turn = 0; G.teams.forEach(t => t.score = 0);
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
  H.used = H.used || [];
  let list = [];
  if (G.cat !== "holly") list = list.concat(MOVIES.bolly.map(m => ({ m, tag: "Bollywood" })));
  if (G.cat !== "bolly") list = list.concat(MOVIES.holly.map(m => ({ m, tag: "Hollywood" })));
  let fresh = list.filter(x => !H.used.includes(x.m));
  if (!fresh.length) { H.used = H.used.filter(u => !list.some(x => x.m === u)); fresh = list; }
  G.movie = pick(fresh); H.used.push(G.movie.m);
}
function endTurn(guessed) {
  if (G.mode === "teams") {
    const i = G.turn % 2, t = G.teams[i];
    if (guessed) t.score++;
    H.acted[i].push(G.actor);
    G.res = { ok: guessed, title: guessed ? "Point for " + t.name + "! 🎉" : "Time's up ⏰", need: false };
  } else {
    H.acted.push(G.actor);
    G.res = { ok: guessed, title: guessed ? "Guessed! 🎉" : "Nobody got it ⏰", need: guessed };
  }
  G.phase = "result";
}

Room.init({
  id: "charades", title: "Dumb Charades 🎬", sub: "Act the movie. No talking, no lip sync, no pointing at things.",
  allowNoPhone: true, settings: ["cat", "mode", "secs"],
  defaults: { cat: "bolly", mode: "small", secs: 60, teams: [], turn: 0, wheel: [], win: null, spinId: null, actor: null, movie: null, endAt: 0, paused: false, remaining: 0, res: null },
  canStart() {
    const n = G.players.length;
    return G.mode === "teams" ? need(4, "two per team") : need(3);
  },
  begin() { G.teams = []; if (G.mode === "teams") { makeTeams(); G.phase = "teams"; } else startGame(); },
  onJoin(name) {
    if (G.mode === "teams" && G.teams.length && G.phase !== "lobby") (G.teams[0].members.length <= G.teams[1].members.length ? G.teams[0] : G.teams[1]).members.push(name);
  },
  timed() { return G.phase === "act"; },
  standings() { return G.mode === "teams" && G.teams.length ? G.teams.map(t => [t.name, t.score]).sort((a, b) => b[1] - a[1]) : playerStandings(); },
  hideLive() { return G.phase === "teams"; },
  turn() { return G.actor && (G.phase === "reveal" || G.phase === "act") ? G.actor : null; }, turnKey() { return G.turn; }, turnHint() { return "You are acting"; },
  liveNote() { return "turn " + (G.turn + 1); },
  apply(a, host) {
    const priv = host || a.from === G.actor;
    switch (a.a) {
      case "reshuffle": if (host && G.phase === "teams") makeTeams(); break;
      case "go": if (host && G.phase === "teams") startGame(); break;
      case "spin":
        if (G.phase !== "spin") return false;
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
      case "next": if (G.phase === "result" && !(G.res && G.res.need)) { G.turn++; setupSpin(); } else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "act") { lastWhole = -1; return; }
    paintTimer(G.secs);
    if (isHost && !G.paused && timeLeft() <= 0) apply({ a: "timeout", from: me, id: uid() });
  },
  render() {
    const isActor = me === G.actor, mine = isActor || (isHost && showHere);
    if (G.phase === "teams") {
      const box = $("#teamsBox"); box.innerHTML = "";
      G.teams.forEach(t => {
        const c = el("div", "card team pop " + t.cls); c.appendChild(el("h3", "", t.name));
        const ul = el("ul"); t.members.forEach(m => ul.appendChild(el("li", "", m + (m === me ? " (you)" : "")))); c.appendChild(ul); box.appendChild(c);
      });
      return show("s-teams");
    }
    if (G.phase === "spin" || G.phase === "reveal") {
      const waiting = G.phase === "spin";
      if (waiting) showHere = false;
      const tag = $("#turnTag");
      if (G.mode === "teams") { const t = G.teams[G.turn % 2]; tag.textContent = t.name + "'s turn"; tag.style.background = t.color; tag.style.display = ""; }
      else tag.style.display = "none";
      $("#spinTitle").textContent = G.wheel.length === 1 ? "Last one left this round" : "Who is acting?";
      $("#spinBtn").disabled = !waiting; $("#spinBtn").textContent = waiting ? "Spin the wheel" : "Spinning…";
      if (waiting || animated !== G.spinId) show("s-spin");
      if (wheelView(waiting)) return;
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
      paintTimer(G.secs); return show("s-act");
    }
    if (G.phase === "result") {
      $("#resTitle").textContent = G.res.title; $("#resMovie").textContent = G.movie.m;
      const need = G.res.need, can = mine || isHost;
      $("#guesserCard").style.display = need && can ? "" : "none";
      $("#resWait").textContent = need && !can ? "Waiting for " + G.actor + " to pick who guessed it." : G.res.by ? G.res.by + " guessed it. A point each for " + G.res.by + " and " + G.actor + "." : "";
      $("#nextTurn").style.display = need ? "none" : "";
      if (need && can) {
        const row = $("#guesserRow"); row.innerHTML = "";
        G.players.filter(p => p !== G.actor).forEach(p => { const b = el("button", "opt", p); b.onclick = () => send({ a: "guesser", name: p }); row.appendChild(b); });
      }
      party("res" + G.turn, G.res.ok);
      return show("s-result");
    }
  }
});

Wheel.mount();
$("#reshuffle").onclick = () => send({ a: "reshuffle" });
$("#teamsGo").onclick = () => send({ a: "go" });
$("#spinBtn").onclick = () => { initAudio(); $("#spinBtn").disabled = true; send({ a: "spin" }); };
$("#showHere").onclick = () => { showHere = true; render(); };
$("#swapMovie").onclick = () => send({ a: "swap" });
$("#startTimer").onclick = () => { initAudio(); send({ a: "start" }); };
$("#pauseBtn").onclick = () => send({ a: "pause" });
$("#gotIt").onclick = () => send({ a: "got" });
$("#giveUp").onclick = () => send({ a: "giveup" });
$("#nextTurn").onclick = () => send({ a: "next" });
const peek = $("#peek");
peek.addEventListener("pointerdown", e => { e.preventDefault(); if (G && G.movie) $("#peekTxt").textContent = G.movie.m; });
["pointerup", "pointerleave", "pointercancel"].forEach(ev => peek.addEventListener(ev, () => { $("#peekTxt").innerHTML = "&nbsp;"; }));
peek.addEventListener("contextmenu", e => e.preventDefault());
