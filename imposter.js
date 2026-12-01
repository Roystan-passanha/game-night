/* Imposter. Everyone gets the same secret word except the imposter, who only gets the category. */
let secretOpen = false, secretRound = 0;

function startRound() {
  H.usedW = H.usedW || [];
  const key = G.cat === "mixed" ? pick(Object.keys(WORDS)) : G.cat, set = WORDS[key];
  let fresh = set.list.filter(w => !H.usedW.includes(w)); if (!fresh.length) fresh = set.list;
  G.word = pick(fresh); H.usedW.push(G.word); G.wcat = set.label;
  const n = G.players.length, k = G.imps === 2 && n >= 6 ? 2 : 1;
  G.imposters = shuffle(G.players).slice(0, k);
  G.order = shuffle(G.players); G.voted = []; H.votes = {}; G.res = null;
  G.round++; G.paused = false; G.phase = "secret";
}
function tally() {
  const counts = {}; Object.values(H.votes).forEach(t => counts[t] = (counts[t] || 0) + 1);
  const rows = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = rows.length ? rows[0][1] : 0, out = rows.filter(r => r[1] === top).map(r => r[0]);
  const caught = out.length === 1 && G.imposters.includes(out[0]);
  if (caught) G.players.forEach(p => { if (!G.imposters.includes(p)) G.scores[p]++; });
  else G.imposters.forEach(p => G.scores[p] += 2);
  G.res = { rows, out: out.length === 1 ? out[0] : null, caught };
  G.phase = "result";
}
const mySecret = () => G.imposters.includes(me) ? "You are the IMPOSTER. Category: " + G.wcat : G.word;

Room.init({
  id: "imposter", title: "Imposter 🕵️", sub: "Everyone gets the same secret word, except one. Find who is bluffing.",
  allowNoPhone: false, settings: ["cat", "imps", "secs"],
  defaults: { cat: "mixed", imps: 1, secs: 180, round: 0, word: null, wcat: null, imposters: [], order: [], voted: [], endAt: 0, paused: false, remaining: 0, res: null },
  canStart() {
    if (G.players.length < 3) return "Need at least 3 players, each on their own phone.";
    if (G.imps === 2 && G.players.length < 6) return "Two imposters needs at least 6 players.";
    return null;
  },
  begin() { G.round = 0; startRound(); },
  timed() { return G.phase === "talk"; },
  liveNote() { return "round " + G.round; },
  apply(a, host) {
    switch (a.a) {
      case "talk": if (host && G.phase === "secret") { G.phase = "talk"; G.paused = false; G.endAt = Date.now() + G.secs * 1000; } break;
      case "pause":
        if (!host || G.phase !== "talk") break;
        if (G.paused) { G.paused = false; G.endAt = Date.now() + G.remaining * 1000; }
        else { G.paused = true; G.remaining = Math.max(0, (G.endAt - Date.now()) / 1000); }
        break;
      case "vote": if (host && G.phase === "talk") { G.phase = "vote"; G.voted = []; H.votes = {}; } break;
      case "cast":
        if (G.phase !== "vote" || !G.players.includes(a.from) || !G.players.includes(a.name) || a.name === a.from) return false;
        H.votes[a.from] = a.name; G.voted = Object.keys(H.votes);
        if (G.voted.length >= G.players.length) tally();
        break;
      case "tally": if (host && G.phase === "vote") tally(); break;
      case "next": if (G.phase === "result") startRound(); else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "talk") { lastWhole = -1; return; }
    paintTimer(G.secs);
    if (isHost && !G.paused && timeLeft() <= 0) apply({ a: "vote", from: me, id: uid() });
  },
  render() {
    const imp = G.imposters.includes(me);
    if (G.phase === "secret") {
      if (secretRound !== G.round) { secretRound = G.round; secretOpen = false; }
      $("#roundTag").textContent = "Round " + G.round;
      $("#secretHidden").style.display = secretOpen ? "none" : "";
      $("#secretShown").style.display = secretOpen ? "" : "none";
      $("#secretCard").classList.toggle("imp", secretOpen && imp);
      $("#secretCat").textContent = G.wcat;
      $("#secretWord").textContent = imp ? "You are the IMPOSTER 🕵️" : G.word;
      $("#secretNote").textContent = imp ? "You only know the category. Blend in and guess the word." : "Give clues that prove you know it, without giving it away.";
      $("#secretBtn").textContent = secretOpen ? "Hide it" : "Show my secret";
      return show("s-secret");
    }
    if (G.phase === "talk") {
      const box = $("#orderBox"); box.innerHTML = "";
      G.order.forEach((p, i) => box.appendChild(el("span", "chip", (i + 1) + ". " + p + (p === me ? " (you)" : ""))));
      $("#pauseBtn").textContent = G.paused ? "Resume" : "Pause";
      paintTimer(G.secs); return show("s-talk");
    }
    if (G.phase === "vote") {
      const voted = G.voted.includes(me), row = $("#voteRow");
      $("#voteSub").textContent = voted ? "Vote locked in." : "Tap the player you think is bluffing.";
      row.innerHTML = "";
      if (!voted) G.players.filter(p => p !== me).forEach(p => { const b = el("button", "opt", p); b.onclick = () => send({ a: "cast", name: p }); row.appendChild(b); });
      $("#voteWait").textContent = G.voted.length + " of " + G.players.length + " have voted";
      return show("s-vote");
    }
    if (G.phase === "result") {
      const who = G.imposters.join(" and "), r = G.res;
      $("#resEmoji").textContent = r.caught ? "🎉" : "😈";
      $("#resTitle").textContent = r.caught ? "Caught! It was " + who : who + " fooled everyone";
      $("#resSub").textContent = r.caught ? "A point for everyone else." : (r.out ? r.out + " was voted out, wrongly. " : "The vote was tied. ") + "Two points to " + who + ".";
      $("#resWord").textContent = G.word;
      const box = $("#resVotes"); box.innerHTML = "";
      if (!r.rows.length) box.appendChild(el("div", "score", "Nobody voted"));
      r.rows.forEach(([n, c]) => { const d = el("div", "score"); d.appendChild(el("span", "", n + (G.imposters.includes(n) ? " 🕵️" : ""))); d.appendChild(el("b", "", c)); box.appendChild(d); });
      party("imp" + G.round, r.caught !== imp);
      return show("s-result");
    }
  }
});

$("#secretBtn").onclick = () => { secretOpen = !secretOpen; render(); };
$("#toTalk").onclick = () => send({ a: "talk" });
$("#toVote").onclick = () => send({ a: "vote" });
$("#pauseBtn").onclick = () => send({ a: "pause" });
$("#closeVote").onclick = () => send({ a: "tally" });
$("#nextRound").onclick = () => send({ a: "next" });
const ps = $("#peekSecret");
ps.addEventListener("pointerdown", e => { e.preventDefault(); if (G) $("#peekTxt").textContent = mySecret(); });
["pointerup", "pointerleave", "pointercancel"].forEach(ev => ps.addEventListener(ev, () => { $("#peekTxt").innerHTML = "&nbsp;"; }));
ps.addEventListener("contextmenu", e => e.preventDefault());
