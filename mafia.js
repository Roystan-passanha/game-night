/* Mafia. The phones are the narrator: every living player taps at night so nobody can tell who is acting. */
const ROLE = {
  mafia: { e: "🔪", n: "Mafia", d: "Kill one player each night. Don't get voted out." },
  doctor: { e: "🩺", n: "Doctor", d: "Protect one player each night. You can protect yourself." },
  detective: { e: "🔎", n: "Detective", d: "Check one player each night to learn if they are Mafia." },
  villager: { e: "🧑‍🌾", n: "Villager", d: "Find the Mafia and vote them out. At night you still tap, to keep cover." }
};
let roleOpen = false, myTap = null, spoken = null, checks = [];
const alive = () => G.players.filter(p => !G.dead.includes(p));
const mafiaOf = () => G.players.filter(p => G.roles[p] === "mafia");
const tapKey = () => G.phase + G.day;
const iTapped = () => (G.acted || []).includes(me) || (myTap && myTap.key === tapKey());

function say(key, text) {
  if (!isHost || G.voice !== "on" || spoken === key) return; spoken = key;
  try { if (window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.rate = 0.95; speechSynthesis.speak(u); } } catch (e) {}
}
function winner() {
  const m = alive().filter(p => G.roles[p] === "mafia").length, v = alive().length - m;
  return m === 0 ? "village" : m >= v ? "mafia" : null;
}
function finish(w) {
  G.won = w; G.phase = "over";
  G.players.forEach(p => { if ((G.roles[p] === "mafia") === (w === "mafia")) G.scores[p]++; });
}
function startNight() { G.day++; G.acted = []; G.mpicks = {}; H.night = {}; G.phase = "night"; }
function resolveNight() {
  const liveNow = alive(), picks = mafiaOf().filter(p => liveNow.includes(p)).map(p => H.night[p]).filter(Boolean);
  const target = picks.length ? pick(picks) : null;
  const doc = G.players.find(p => G.roles[p] === "doctor" && liveNow.includes(p)), save = doc ? H.night[doc] : null;
  const killed = target && target !== save ? target : null;
  if (killed) G.dead.push(killed);
  G.last = { killed, saved: !!(target && target === save) };
  const w = winner(); if (w) return finish(w);
  G.acted = []; H.votes = {}; G.phase = "day"; G.paused = false; G.endAt = Date.now() + G.secs * 1000;
}
function tallyVote() {
  const counts = {}; Object.values(H.votes).forEach(t => counts[t] = (counts[t] || 0) + 1);
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = rows.length ? rows[0][1] : 0, tops = rows.filter(r => r[1] === top).map(r => r[0]);
  const out = tops.length === 1 && tops[0] !== "Skip" ? tops[0] : null;
  if (out) G.dead.push(out);
  G.verdict = { out, role: out ? G.roles[out] : null, rows };
  const w = winner(); if (w) return finish(w);
  G.phase = "verdict";
}

Room.init({
  id: "mafia", title: "Mafia 🔪", sub: "The phones are the narrator. Mafia kill at night, the village votes by day.",
  allowNoPhone: false, settings: ["mafiaN", "secs", "voice"],
  defaults: { mafiaN: "auto", secs: 180, voice: "on", day: 0, roles: {}, dead: [], acted: [], mpicks: {}, last: null, verdict: null, won: null, endAt: 0, paused: false, remaining: 0 },
  hideLive() { return true; },
  timed() { return G.phase === "day"; },
  mafiaCount() { const n = G.players.length; return G.mafiaN === "auto" ? (n <= 6 ? 1 : n <= 10 ? 2 : 3) : +G.mafiaN; },
  canStart() {
    const n = G.players.length, m = this.mafiaCount();
    if (n < 4) return "Need at least 4 players, each on their own phone. It plays best with 6 or more.";
    if (m * 2 >= n - 1) return "Too many Mafia for " + n + " players.";
    return null;
  },
  begin() {
    const order = shuffle(G.players), m = this.mafiaCount(); G.roles = {};
    order.forEach((p, i) => { G.roles[p] = i < m ? "mafia" : i === m ? "doctor" : (i === m + 1 && order.length >= 5) ? "detective" : "villager"; });
    G.dead = []; G.day = 0; G.last = null; G.verdict = null; G.won = null; G.acted = []; G.mpicks = {}; G.phase = "role";
  },
  apply(a, host) {
    const live = alive();
    switch (a.a) {
      case "night": if (host && (G.phase === "role" || G.phase === "verdict")) startNight(); else return false; break;
      case "tap":
        if (G.phase !== "night" || !live.includes(a.from) || !live.includes(a.name) || H.night[a.from]) return false;
        H.night[a.from] = a.name; G.acted = Object.keys(H.night);
        if (G.roles[a.from] === "mafia") G.mpicks[a.from] = a.name;
        if (G.acted.length >= live.length) { resolveNight(); break; }
        return "slow";
      case "morning": if (host && G.phase === "night") resolveNight(); else return false; break;
      case "pause":
        if (!host || G.phase !== "day") return false;
        if (G.paused) { G.paused = false; G.endAt = Date.now() + G.remaining * 1000; }
        else { G.paused = true; G.remaining = Math.max(0, (G.endAt - Date.now()) / 1000); }
        break;
      case "vote": if (host && G.phase === "day") { G.phase = "vote"; G.acted = []; H.votes = {}; } else return false; break;
      case "cast":
        if (G.phase !== "vote" || !live.includes(a.from) || H.votes[a.from] || !(a.name === "Skip" || (live.includes(a.name) && a.name !== a.from))) return false;
        H.votes[a.from] = a.name; G.acted = Object.keys(H.votes);
        if (G.acted.length >= live.length) { tallyVote(); break; }
        return "slow";
      case "tally": if (host && G.phase === "vote") tallyVote(); else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "day") { lastWhole = -1; return; }
    paintTimer(G.secs);
    if (isHost && !G.paused && timeLeft() <= 0) apply({ a: "vote", from: me, id: uid() });
  },
  render() {
    const role = G.roles[me], R = ROLE[role] || ROLE.villager, dead = G.dead.includes(me), live = alive();
    const ghost = $("#ghostBox");
    ghost.style.display = dead && ["night", "day", "vote", "verdict"].includes(G.phase) ? "" : "none";
    if (dead) { const b = $("#ghostRoles"); b.innerHTML = ""; G.players.forEach(p => { const d = el("div", "score"); d.appendChild(el("span", "", p + (G.dead.includes(p) ? " 💀" : ""))); d.appendChild(el("b", "", ROLE[G.roles[p]].e + " " + ROLE[G.roles[p]].n)); b.appendChild(d); }); }

    if (G.phase === "role") {
      if (G.day === 0 && checks.length) checks = [];
      const mates = mafiaOf().filter(p => p !== me);
      $("#roleHidden").style.display = roleOpen ? "none" : ""; $("#roleShown").style.display = roleOpen ? "" : "none";
      $("#roleCard").classList.toggle("imp", roleOpen && role === "mafia");
      $("#roleEmoji").textContent = R.e; $("#roleName").textContent = R.n;
      $("#roleNote").textContent = R.d + (role === "mafia" && mates.length ? " Your partner: " + mates.join(", ") + "." : "");
      $("#roleBtn").textContent = roleOpen ? "Hide it" : "Show my role";
      return show("s-role");
    }
    if (G.phase === "night") {
      roleOpen = false;
      say("n" + G.day, "Night " + G.day + ". Everyone look at your own phone and make your choice.");
      $("#nightTitle").textContent = "Night " + G.day;
      const row = $("#nightRow"); row.innerHTML = ""; let info = "";
      if (dead) { $("#nightSub").textContent = "You are dead. Stay quiet and watch."; }
      else if (iTapped()) {
        const mine = myTap && myTap.key === tapKey() ? myTap.name : null;
        $("#nightSub").textContent = "Locked in" + (mine ? ": " + mine : "") + ". Keep a straight face.";
        if (role === "detective" && mine) info = mine + (G.roles[mine] === "mafia" ? " IS Mafia." : " is not Mafia.");
      } else {
        $("#nightSub").textContent = role === "mafia" ? "Choose who to kill." : role === "doctor" ? "Choose who to protect." : role === "detective" ? "Choose who to investigate." : "Who do you suspect? Tap anyone, it keeps your role hidden.";
        const opts = role === "mafia" ? live.filter(p => G.roles[p] !== "mafia") : role === "doctor" ? live : live.filter(p => p !== me);
        opts.forEach(p => { const b = el("button", "opt", p + (p === me ? " (you)" : "")); b.onclick = () => { myTap = { key: tapKey(), name: p }; if (role === "detective") checks.push(p + (G.roles[p] === "mafia" ? ": Mafia" : ": not Mafia")); send({ a: "tap", name: p }); render(); }; row.appendChild(b); });
      }
      if (role === "mafia" && !dead) { const mp = Object.entries(G.mpicks).filter(([p]) => p !== me).map(([p, t]) => p + " picked " + t); if (mp.length) info = mp.join(". ") + ". If you disagree, one pick is chosen at random."; }
      $("#nightInfo").textContent = info;
      $("#nightProg").textContent = G.acted.length + " of " + live.length + " ready";
      return show("s-night");
    }
    if (G.phase === "day") {
      const news = G.last.killed ? G.last.killed + " was killed in the night." : G.last.saved ? "Nobody died. The Doctor saved someone." : "Nobody died tonight.";
      say("d" + G.day, "Morning. " + news + " Discuss.");
      $("#dayTitle").textContent = "Day " + G.day; $("#dayNews").textContent = news;
      const box = $("#aliveBox"); box.innerHTML = "";
      G.players.forEach(p => { const c = el("span", "chip", (G.dead.includes(p) ? "💀 " : "") + p + (p === me ? " (you)" : "")); if (G.dead.includes(p)) c.style.opacity = ".45"; box.appendChild(c); });
      $("#peekRole").style.display = dead ? "none" : "";
      $("#pauseBtn").textContent = G.paused ? "Resume" : "Pause";
      paintTimer(G.secs); return show("s-day");
    }
    if (G.phase === "vote") {
      say("v" + G.day, "Time to vote.");
      const row = $("#voteRow"); row.innerHTML = "";
      if (dead) $("#voteSub").textContent = "Ghosts don't vote.";
      else if (iTapped()) $("#voteSub").textContent = "Vote locked in.";
      else {
        $("#voteSub").textContent = "Tap the player you want out.";
        live.filter(p => p !== me).concat("Skip").forEach(p => { const b = el("button", "opt", p === "Skip" ? "Skip vote" : p); b.onclick = () => { myTap = { key: tapKey(), name: p }; send({ a: "cast", name: p }); render(); }; row.appendChild(b); });
      }
      $("#voteWait").textContent = G.acted.length + " of " + live.length + " have voted";
      return show("s-vote");
    }
    if (G.phase === "verdict") {
      const v = G.verdict;
      say("r" + G.day, v.out ? v.out + " was voted out. They were " + ROLE[v.role].n + "." : "Nobody was voted out.");
      $("#verEmoji").textContent = v.out ? (v.role === "mafia" ? "🎉" : "😬") : "🤷";
      $("#verTitle").textContent = v.out ? v.out + " is out" : "Nobody is out";
      $("#verSub").textContent = v.out ? "They were " + ROLE[v.role].e + " " + ROLE[v.role].n + "." : "The vote was tied or skipped.";
      const box = $("#verVotes"); box.innerHTML = "";
      if (!v.rows.length) box.appendChild(el("div", "score", "Nobody voted"));
      v.rows.forEach(([n, c]) => { const d = el("div", "score"); d.appendChild(el("span", "", n === "Skip" ? "Skipped" : n)); d.appendChild(el("b", "", c)); box.appendChild(d); });
      return show("s-verdict");
    }
    if (G.phase === "over") {
      const m = G.won === "mafia";
      say("o" + G.seq, m ? "The Mafia win." : "The village wins.");
      $("#overEmoji").textContent = m ? "😈" : "🎉";
      $("#overTitle").textContent = m ? "The Mafia win" : "The village wins";
      const lastLine = G.phase === "over" && G.verdict && G.verdict.out && G.dead[G.dead.length - 1] === G.verdict.out ? G.verdict.out + " was voted out. " : G.last && G.last.killed && G.dead[G.dead.length - 1] === G.last.killed ? G.last.killed + " was killed in the night. " : "";
      $("#overSub").textContent = lastLine + (m ? "The Mafia now outnumber the village." : "Every Mafia member is out.");
      const box = $("#overRoles"); box.innerHTML = "";
      G.players.forEach(p => { const d = el("div", "score"); d.appendChild(el("span", "", (G.dead.includes(p) ? "💀 " : "") + p + (p === me ? " (you)" : ""))); d.appendChild(el("b", "", ROLE[G.roles[p]].e + " " + ROLE[G.roles[p]].n)); box.appendChild(d); });
      party("maf" + G.seq, (role === "mafia") === m);
      return show("s-over");
    }
  }
});

$("#roleBtn").onclick = () => { roleOpen = !roleOpen; render(); };
$("#toNight").onclick = () => send({ a: "night" });
$("#nextNight").onclick = () => send({ a: "night" });
$("#forceMorning").onclick = () => send({ a: "morning" });
$("#toVote").onclick = () => send({ a: "vote" });
$("#pauseBtn").onclick = () => send({ a: "pause" });
$("#closeVote").onclick = () => send({ a: "tally" });
$("#playAgain").onclick = () => send({ a: "again" });
$("#finalScores").onclick = () => send({ a: "finish" });
const pr = $("#peekRole");
pr.addEventListener("pointerdown", e => { e.preventDefault(); if (G) $("#peekTxt").textContent = ROLE[G.roles[me]].n + (checks.length ? " · " + checks.join(", ") : ""); });
["pointerup", "pointerleave", "pointercancel"].forEach(ev => pr.addEventListener(ev, () => { $("#peekTxt").innerHTML = "&nbsp;"; }));
pr.addEventListener("contextmenu", e => e.preventDefault());
