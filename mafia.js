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
let sceneKey = null, sceneT = [];
function scene(key, frames) {          // full-screen cutscene, played once per key
  if (sceneKey === key) return; sceneKey = key;
  sceneT.forEach(clearTimeout); sceneT = [];
  const sc = $("#scene"); sc.classList.add("on");
  frames.forEach((f, i) => sceneT.push(setTimeout(() => {
    const e = $("#sceneEmoji"); e.className = ""; void e.offsetWidth; e.textContent = f.e; e.className = f.a || "";
    $("#sceneText").textContent = f.t || ""; $("#sceneSub").textContent = f.s || "";
    sc.classList.remove("red");
    if (f.red) { void sc.offsetWidth; sc.classList.add("red"); beep(140, 0.35, 0.3); try { if (navigator.vibrate) navigator.vibrate(250); } catch (x) {} }
  }, i * 1200)));
  sceneT.push(setTimeout(() => sc.classList.remove("on"), frames.length * 1200 + 1400));
}
/* ---------- bot players: scripted, run on the host phone, for trial games ---------- */
const BOT_LINES = ["I think it's {x}.", "{x} has been very quiet…", "Not me, I swear.", "Why is {x} smiling?", "I trust {x}. For now.", "{x} voted weird last time.", "Can we vote already?", "I'm just a villager, relax."];
const BOT_RX = ["🤔", "👀", "😇", "🙄", "🕵️ Sus…", "🙋 Not me!", "🍿 Here for the drama"];
function botSay(b, m) { m.id = uid(); m.from = b; m.ch = "all"; m.ts = Date.now(); chatIn(m); Net.pub(topicC(), m); }
function botAct(b, live) {
  const role = G.roles[b], others = live.filter(p => p !== b), known = ((H.botSeen || {})[b] || []).filter(p => live.includes(p));
  if (G.phase === "night") {
    if (H.night[b]) return;
    const mate = Object.entries(G.mpicks).find(([p]) => p !== b);
    const t = role === "mafia" ? (mate ? mate[1] : pick(live.filter(p => G.roles[p] !== "mafia"))) : role === "doctor" ? (Math.random() < 0.3 ? b : pick(live)) : pick(others);
    if (role === "detective" && G.roles[t] === "mafia") { H.botSeen = H.botSeen || {}; (H.botSeen[b] = H.botSeen[b] || []).push(t); }
    return apply({ a: "tap", name: t, from: b, id: uid() });
  }
  if (G.phase === "vote") {
    if (H.votes[b]) return;
    const t = role === "mafia" ? pick(live.filter(p => G.roles[p] !== "mafia")) : known.length ? known[0] : Math.random() < 0.15 ? "Skip" : pick(others);
    return apply({ a: "cast", name: t, from: b, id: uid() });
  }
  if (G.phase === "day" && Math.random() < 0.7) {
    if (role === "detective" && known.length && Math.random() < 0.6) return botSay(b, { text: known[0] + " is Mafia. I checked." });
    if (Math.random() < 0.4) return botSay(b, { rx: pick(BOT_RX) });
    botSay(b, { text: pick(BOT_LINES).replace("{x}", pick(others)) });
  }
}
function botsRun() {
  if (!isHost || !(G.bots || []).length || !["night", "day", "vote"].includes(G.phase)) return;
  const key = G.phase + G.day, now = Date.now();
  if (H.botKey !== key) { H.botKey = key; H.botDue = {}; G.bots.forEach(b => { H.botDue[b] = now + 1500 + Math.random() * (G.phase === "day" ? 12000 : 5000); }); }
  const live = alive();
  for (const b of G.bots) {
    if (!H.botDue[b] || now < H.botDue[b]) continue;
    delete H.botDue[b];
    if (live.includes(b)) return botAct(b, live);     // one bot move per tick
  }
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
  allowNoPhone: false, settings: ["mafiaN", "secs", "voice"], chat: true, react: true, bots: true, lateJoin: "wait",
  chatChannel() {
    if (!G.roles[me] || G.phase === "lobby" || G.phase === "over" || G.phase === "role") return { ch: "all", note: "" };
    if (G.dead.includes(me)) return { ch: "ghost", note: "Ghost chat. The living can't see this." };
    if (G.phase === "night") return G.roles[me] === "mafia" && mafiaOf().length > 1 ? { ch: "mafia", note: "Mafia only. Nobody else can see this." } : { ch: null, note: "Chat is closed at night." };
    return { ch: "all", note: "" };
  },
  chatSees(ch) { return ch === "all" || G.phase === "over" || (ch === "ghost" && G.dead.includes(me)) || (ch === "mafia" && G.roles[me] === "mafia"); },
  defaults: { mafiaN: "auto", secs: 180, voice: "on", day: 0, roles: {}, dead: [], acted: [], mpicks: {}, last: null, verdict: null, won: null, endAt: 0, paused: false, remaining: 0 },
  hideLive() { return true; },
  timed() { return G.phase === "day"; },
  mafiaCount() { const n = G.players.length; return G.mafiaN === "auto" ? (n <= 6 ? 1 : n <= 10 ? 2 : 3) : +G.mafiaN; },
  canStart() {
    const n = G.players.length, m = this.mafiaCount();
    if (n < 4) return need(4, "each on their own phone, or add bot players");
    if (m * 2 >= n - 1) return "Too many Mafia for " + n + " players. Pick fewer Mafia above, or add more players.";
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
        break;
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
        break;
      case "tally": if (host && G.phase === "vote") tallyVote(); else return false; break;
      default: return false;
    }
  },
  tick() {
    botsRun();
    if (G.phase !== "day") { lastWhole = -1; return; }
    paintTimer(G.secs);
    if (isHost && !G.paused && timeLeft() <= 0) apply({ a: "vote", from: me, id: uid() });
  },
  render() {
    const role = G.roles[me], R = ROLE[role] || ROLE.villager, dead = G.dead.includes(me), live = alive();
    document.body.classList.toggle("night", G.phase === "night");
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
      scene("n" + G.day, [{ e: "🌆", t: "Night " + G.day, s: "The city goes to sleep…" }, { e: "😴", t: "Eyes on your own phone", s: "Everyone makes a choice." }]);
      $("#nightTitle").textContent = "Night " + G.day;
      const sl = $("#sleepers"); sl.innerHTML = "";
      G.players.forEach(p => {
        const gone = G.dead.includes(p), done = G.acted.includes(p) || (p === me && iTapped());
        const d = el("div", "sleeper " + (gone ? "gone" : done ? "asleep" : "awake")); d.appendChild(el("i", "", gone ? "💀" : done ? "😴" : "👀")); d.appendChild(el("span", "", p)); sl.appendChild(d);
      });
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
      scene("d" + G.day, G.last.killed ? [{ e: "🌙", t: "In the dead of night…" }, { e: "🔪", a: "stab", red: true, t: "The Mafia struck" }, { e: "💀", a: "shake", t: G.last.killed === me ? "You were killed" : G.last.killed + " was killed", s: "Rest in peace." }]
        : G.last.saved ? [{ e: "🔪", a: "stab", t: "The Mafia struck…" }, { e: "🩺", t: "…but the Doctor got there first", s: "Nobody died tonight." }]
        : [{ e: "🌅", t: "A quiet night", s: "Nobody died." }]);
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
      voteChips(live, p => G.acted.includes(p) || (p === me && iTapped()));
      return show("s-vote");
    }
    if (G.phase === "verdict") {
      const v = G.verdict;
      say("r" + G.day, v.out ? v.out + " was voted out. They were " + ROLE[v.role].n + "." : "Nobody was voted out.");
      scene("r" + G.day, v.out ? [{ e: "⚖️", t: "The village has decided" }, { e: v.role === "mafia" ? "🎉" : "😬", a: "shake", t: (v.out === me ? "You are" : v.out + " is") + " out", s: "They were " + ROLE[v.role].e + " " + ROLE[v.role].n + "." }] : [{ e: "🤷", t: "Nobody is out", s: "The vote was tied or skipped." }]);
      $("#verEmoji").textContent = v.out ? (v.role === "mafia" ? "🎉" : "😬") : "🤷";
      $("#verTitle").textContent = v.out ? v.out + " is out" : "Nobody is out";
      $("#verSub").textContent = v.out ? "They were " + ROLE[v.role].e + " " + ROLE[v.role].n + "." : "The vote was tied or skipped.";
      const box = $("#verVotes"); box.innerHTML = "";
      if (!v.rows.length) box.appendChild(el("div", "score", "Nobody voted, so nobody is out."));
      v.rows.forEach(([n, c]) => { const d = el("div", "score"); d.appendChild(el("span", "", n === "Skip" ? "Skipped" : n)); d.appendChild(el("b", "", c)); box.appendChild(d); });
      return show("s-verdict");
    }
    if (G.phase === "over") {
      const m = G.won === "mafia";
      say("o" + G.seq, m ? "The Mafia win." : "The village wins.");
      const byVote = G.verdict && G.verdict.out && G.dead[G.dead.length - 1] === G.verdict.out;
      scene("o" + G.day + G.won, [byVote ? { e: "⚖️", t: G.verdict.out + " was voted out" } : { e: "🔪", a: "stab", red: true, t: (G.last && G.last.killed ? G.last.killed + " was killed" : "The Mafia struck") }, { e: m ? "😈" : "🎉", a: "shake", t: m ? "The Mafia win" : "The village wins" }]);
      const waitingN = (G.waiting || []).length;
      $("#overEmoji").textContent = m ? "😈" : "🎉";
      $("#overTitle").textContent = m ? "The Mafia win" : "The village wins";
      const lastLine = G.phase === "over" && G.verdict && G.verdict.out && G.dead[G.dead.length - 1] === G.verdict.out ? G.verdict.out + " was voted out. " : G.last && G.last.killed && G.dead[G.dead.length - 1] === G.last.killed ? G.last.killed + " was killed in the night. " : "";
      $("#overSub").textContent = lastLine + (m ? "The Mafia now outnumber the village." : "Every Mafia member is out.") + (waitingN ? " " + G.waiting.join(", ") + (waitingN > 1 ? " are" : " is") + " waiting to join the next game." : "");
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
$("#scene").onclick = () => { sceneT.forEach(clearTimeout); $("#scene").classList.remove("on"); };
