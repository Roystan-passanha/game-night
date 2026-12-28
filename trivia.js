/* Trivia. Pick a category, answer on your own phone. Play solo, everyone for themselves, or as two teams. */
const TTEAMS = [{ name: "Team Red", cls: "red", color: "#ff6b6b" }, { name: "Team Blue", cls: "blue", color: "#6bb8ff" }];
let myPick = null, myPickQ = 0;
const flagOf = code => String.fromCodePoint(...[...code].map(ch => 0x1F1E6 + ch.charCodeAt(0) - 65));
function flagQs() {
  return FLAGS.map(([name, code]) => ({ q: ["Which country's flag is this?", name].concat(shuffle(FLAGS.filter(f => f[1] !== code)).slice(0, 3).map(f => f[0])), c: "Flags", f: flagOf(code), k: "flag:" + code }));
}
function mathQs() {            // made fresh every game, so they never run out
  const out = [], seen = {};
  while (out.length < 40) {
    const op = pick(["+", "−", "×", "÷"]); let a, b, ans;
    if (op === "+") { a = 12 + Math.floor(Math.random() * 88); b = 12 + Math.floor(Math.random() * 88); ans = a + b; }
    else if (op === "−") { a = 30 + Math.floor(Math.random() * 70); b = 5 + Math.floor(Math.random() * 25); ans = a - b; }
    else if (op === "×") { a = 3 + Math.floor(Math.random() * 10); b = 3 + Math.floor(Math.random() * 10); ans = a * b; }
    else { b = 2 + Math.floor(Math.random() * 11); ans = 2 + Math.floor(Math.random() * 11); a = b * ans; }
    const text = "What is " + a + " " + op + " " + b + "?"; if (seen[text]) continue; seen[text] = 1;
    const wrong = []; while (wrong.length < 3) { const w = ans + pick([-10, -3, -2, -1, 1, 2, 3, 10]); if (w > 0 && w !== ans && !wrong.includes(w)) wrong.push(w); }
    out.push({ q: [text, String(ans)].concat(wrong.map(String)), c: "Quick maths", k: "m:" + text + Math.random() });
  }
  return out;
}
function recQs() {                               // built from the ranked lists: four names, pick the one with the biggest number
  const out = [];
  listKeys("all", true).forEach(k => { const it = listItems(k), L = LISTS[k]; for (let n = 0; n < 6; n++) { const four = shuffle(it).slice(0, 4).sort((a, b) => b.v - a.v); if (four.length < 4 || four[0].v === four[1].v) continue; out.push({ q: [L.top, four[0].n, four[1].n, four[2].n, four[3].n], c: "Records", k: "r:" + k + four.map(x => x.n).sort().join() }); } });
  return out;
}
function poolFor(cat) {
  let all = [];
  Object.keys(TRIVIA).forEach(k => { if (cat === "mixed" || cat === k) TRIVIA[k].q.forEach(q => all.push({ q, c: TRIVIA[k].label, k: q[0] })); });
  if (cat === "mixed" || cat === "flags") all = all.concat(flagQs());
  if (cat === "records") all = all.concat(recQs()); else if (cat === "mixed") all = all.concat(shuffle(recQs()).slice(0, 12));
  if (cat === "maths") all = all.concat(mathQs()); else if (cat === "mixed") all = all.concat(mathQs().slice(0, 12));
  return all;
}
const teamOf = p => G.teams.findIndex(t => t.members.includes(p));

function nextQ() {
  if (G.qn >= G.count || !H.deck.length) { G.phase = "end"; return; }
  const item = H.deck.shift(), opts = shuffle(item.q.slice(1));
  H.key = opts.indexOf(item.q[1]); H.ans = {}; H.first = null;
  G.q = { t: item.q[0], o: opts, c: item.c, f: item.f || "" }; G.qn++; G.answered = []; G.locked = []; G.ans = null; G.picks = null; G.gain = null;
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
  defaults: { cat: "mixed", mode: "solo", count: 8, secs: 15, teams: [], qn: 0, q: null, answered: [], locked: [], ans: null, picks: null, gain: null, endAt: 0, paused: false, remaining: 0 },
  canStart() { return G.mode === "teams" ? need(2, "or switch to Solo") : null; },
  begin() {
    const all = poolFor(G.cat);
    let used = store.get("gn_tq", []), fresh = all.filter(x => !used.includes(x.k));        // questions this phone has already hosted
    if (fresh.length < G.count) { used = used.filter(k => !all.some(x => x.k === k)); fresh = all; }
    H.deck = shuffle(fresh).slice(0, G.count);
    store.set("gn_tq", used.concat(H.deck.map(x => x.k).filter(k => k.indexOf("m:") !== 0)).slice(-600));
    G.qn = 0; G.teams = [];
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
        if (G.phase !== "q" || !G.players.includes(a.from) || G.locked.includes(a.from) || !(a.i >= 0 && a.i < 4)) return false;
        H.ans[a.from] = a.i; G.answered = Object.keys(H.ans);        // can be changed until it is locked or time runs out
        break;
      case "lock":
        if (G.phase !== "q" || H.ans[a.from] == null || G.locked.includes(a.from)) return false;
        G.locked.push(a.from);
        if (H.ans[a.from] === H.key && !H.first) H.first = a.from;       // fastest is the first right answer to be locked
        if (G.players.every(p => G.locked.includes(p))) reveal();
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
    const rev = G.phase === "reveal", mine = rev ? (G.picks[me] != null ? G.picks[me] : null) : myPick, locked = rev || (G.locked || []).includes(me);
    const tm = G.mode === "teams" ? G.teams[teamOf(me)] : null, tag = $("#qTag");
    tag.textContent = "Question " + G.qn + " of " + G.count + " · " + G.q.c + (tm ? " · " + tm.name : "");
    tag.style.background = tm ? tm.color : "#f4f4f5";
    $("#qText").textContent = G.q.t; $("#qFlag").textContent = G.q.f || ""; $("#qFlag").style.display = G.q.f ? "" : "none";
    const box = $("#qOpts"); box.innerHTML = "";
    G.q.o.forEach((o, i) => {
      const b = el("button", "opt ansbtn" + (mine === i ? " on" : "") + (rev && i === G.ans ? " right" : "") + (rev && mine === i && i !== G.ans ? " wrong" : ""));
      b.appendChild(el("b", "", "ABCD"[i])); b.appendChild(el("span", "", o));
      b.disabled = locked; b.onclick = () => { myPick = i; send({ a: "pick", i }); render(); };
      box.appendChild(b);
    });
    const who = $("#ansWho"); who.innerHTML = "";
    G.players.forEach(p => {
      const done = (G.locked || []).includes(p), ok = rev && G.picks[p] === G.ans;
      who.appendChild(el("span", "chip " + (rev ? (ok ? "done" : "todo") : done ? "done" : "todo"), (rev ? (ok ? "✓ " : "✗ ") : done ? "✓ " : "… ") + p + (rev && G.gain[p] ? " +" + G.gain[p] : "")));
    });
    $("#qNote").textContent = rev ? (mine == null ? "You didn't answer." : mine === G.ans ? (G.gain[me] === 2 ? "Correct, and fastest! +2" : "Correct!") : "Wrong. It was " + G.q.o[G.ans] + ".")
      + (G.mode === "teams" ? " " + (Object.keys(G.gain).length ? Object.keys(G.gain).join(" and ") + " scored." : "No team scored.") : "")
      : locked ? "Locked in. Waiting for the others." : mine != null ? "You can still change your answer. Lock it in, or it counts when time runs out." : G.mode === "teams" ? "A team scores when at least half of it is right." : "Tap an answer. You can change it until you lock it in.";
    $("#lockBtn").style.display = !rev && !locked ? "" : "none"; $("#lockBtn").disabled = mine == null;
    $("#lockWhy").style.display = !rev && !locked && mine == null ? "" : "none";
    $("#nextQ").style.display = rev ? "" : "none";
    $("#nextQ").textContent = G.qn >= G.count ? "See final scores" : "Next question";
    if (rev) { $("#tbar").style.width = "0%"; $("#timer").textContent = "–"; party("tv" + G.qn, mine === G.ans); } else paintTimer(G.secs);
    return show("s-q");
  }
});
$("#nextQ").onclick = () => send({ a: "next" });
$("#lockBtn").onclick = () => { if (myPick != null) send({ a: "lock" }); };
