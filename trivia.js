/* Trivia. Pick a category, answer on your own phone. Play solo, everyone for themselves, or as two teams. */
const TTEAMS = [{ name: "Team Red", cls: "red", color: "#ff6b6b" }, { name: "Team Blue", cls: "blue", color: "#6bb8ff" }];
let myPick = null, myPickQ = 0;
const teamOf = p => G.teams.findIndex(t => t.members.includes(p));

function nextQ() {
  if (G.qn >= G.count || !H.deck.length) { G.phase = "end"; return; }
  const item = H.deck.shift(), opts = shuffle(item.q.slice(1));
  H.key = opts.indexOf(item.q[1]); H.ans = {}; H.first = null;
  G.q = { t: item.q[0], o: opts, c: item.c }; G.qn++; G.answered = []; G.ans = null; G.picks = null; G.gain = null;
  G.paused = false; G.endAt = Date.now() + G.secs * 1000; G.phase = "q";
}
function reveal() {
  G.ans = H.key; G.picks = H.ans; G.gain = {};
  const right = G.players.filter(p => H.ans[p] === H.key);
  if (G.mode === "teams") {
    G.teams.forEach(t => { const n = t.members.filter(m => right.includes(m)).length; if (t.members.length && n * 2 >= t.members.length) { t.score++; G.gain[t.name] = 1; } });
  } else {
    right.forEach(p => { const pts = p === H.first && G.players.length > 1 ? 2 : 1; G.scores[p] += pts; G.gain[p] = pts; });
  }
  G.phase = "reveal";
}

Room.init({
  id: "trivia", title: "Trivia 🧠", sub: "Pick a category and answer on your own phone. Play alone, against friends, or as two teams.",
  allowNoPhone: false, settings: ["cat", "mode", "count", "secs"],
  defaults: { cat: "mixed", mode: "solo", count: 8, secs: 15, teams: [], qn: 0, q: null, answered: [], ans: null, picks: null, gain: null, endAt: 0, paused: false, remaining: 0 },
  canStart() { return G.mode === "teams" && G.players.length < 2 ? "Teams needs at least 2 players." : null; },
  begin() {
    const keys = G.cat === "mixed" ? Object.keys(TRIVIA) : [G.cat];
    let all = []; keys.forEach(k => TRIVIA[k].q.forEach(q => all.push({ q, c: TRIVIA[k].label })));
    H.deck = shuffle(all); G.qn = 0; G.teams = [];
    if (G.mode === "teams") { G.teams = TTEAMS.map(t => ({ ...t, members: [], score: 0 })); shuffle(G.players).forEach((p, i) => G.teams[i % 2].members.push(p)); }
    nextQ();
  },
  onJoin(name) { if (G.mode === "teams" && G.teams.length && G.phase !== "lobby") (G.teams[0].members.length <= G.teams[1].members.length ? G.teams[0] : G.teams[1]).members.push(name); },
  timed() { return G.phase === "q"; },
  standings() { return G.mode === "teams" && G.teams.length ? G.teams.map(t => [t.name, t.score]).sort((a, b) => b[1] - a[1]) : playerStandings(); },
  liveNote() { return "question " + G.qn + " of " + G.count; },
  apply(a, host) {
    switch (a.a) {
      case "pick":
        if (G.phase !== "q" || !G.players.includes(a.from) || H.ans[a.from] != null || !(a.i >= 0 && a.i < 4)) return false;
        H.ans[a.from] = a.i; G.answered = Object.keys(H.ans);
        if (a.i === H.key && !H.first) H.first = a.from;
        if (G.answered.length >= G.players.length) reveal();
        break;
      case "timeout": if (host && G.phase === "q") reveal(); else return false; break;
      case "next": if (G.phase === "reveal") nextQ(); else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "q") { lastWhole = -1; return; }
    paintTimer(G.secs);
    const left = timeLeft();
    $("#tbar").style.width = Math.max(0, Math.min(100, left / G.secs * 100)) + "%";
    $("#timer").classList.toggle("low", left <= 5);
    if (isHost && left <= 0) apply({ a: "timeout", from: me, id: uid() });
  },
  render() {
    if (myPickQ !== G.qn) { myPickQ = G.qn; myPick = null; }
    const rev = G.phase === "reveal", mine = rev ? (G.picks[me] != null ? G.picks[me] : null) : myPick, locked = rev || mine != null || G.answered.includes(me);
    const tm = G.mode === "teams" ? G.teams[teamOf(me)] : null, tag = $("#qTag");
    tag.textContent = "Question " + G.qn + " of " + G.count + " · " + G.q.c + (tm ? " · " + tm.name : "");
    tag.style.background = tm ? tm.color : "#f4f4f5";
    $("#qText").textContent = G.q.t;
    const box = $("#qOpts"); box.innerHTML = "";
    G.q.o.forEach((o, i) => {
      const b = el("button", "opt ansbtn" + (mine === i ? " on" : "") + (rev && i === G.ans ? " right" : "") + (rev && mine === i && i !== G.ans ? " wrong" : ""));
      b.appendChild(el("b", "", "ABCD"[i])); b.appendChild(el("span", "", o));
      b.disabled = locked; b.onclick = () => { myPick = i; send({ a: "pick", i }); render(); };
      box.appendChild(b);
    });
    const who = $("#ansWho"); who.innerHTML = "";
    G.players.forEach(p => {
      const done = G.answered.includes(p) || (p === me && mine != null), ok = rev && G.picks[p] === G.ans;
      who.appendChild(el("span", "chip " + (rev ? (ok ? "done" : "todo") : done ? "done" : "todo"), (rev ? (ok ? "✓ " : "✗ ") : done ? "✓ " : "… ") + p + (rev && G.gain[p] ? " +" + G.gain[p] : "")));
    });
    $("#qNote").textContent = rev ? (mine == null ? "You didn't answer." : mine === G.ans ? (G.gain[me] === 2 ? "Correct, and fastest! +2" : "Correct!") : "Wrong. It was " + G.q.o[G.ans] + ".")
      + (G.mode === "teams" ? " " + (Object.keys(G.gain).length ? Object.keys(G.gain).join(" and ") + " scored." : "No team scored.") : "")
      : locked ? "Locked in. Waiting for the others." : G.mode === "teams" ? "A team scores when at least half of it is right." : "";
    $("#nextQ").style.display = rev ? "" : "none";
    $("#nextQ").textContent = G.qn >= G.count ? "See final scores" : "Next question";
    if (rev) { $("#tbar").style.width = "0%"; $("#timer").textContent = "–"; party("tv" + G.qn, mine === G.ans); } else paintTimer(G.secs);
    return show("s-q");
  }
});
$("#nextQ").onclick = () => send({ a: "next" });
