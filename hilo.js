/* Higher or Lower. Two names from one ranked list. Everyone taps the one with the bigger number. A point for each right answer. */
const HL_SECS = 12, HL_SHOW = 3800;
function hlNew() {
  const keys = listKeys(G.group, true); H.usedPairs = H.usedPairs || [];
  for (let t = 0; t < 60; t++) {
    const k = pick(keys), it = listItems(k), a = pick(it), b = pick(it), id = k + "|" + [a.n, b.n].sort().join("|");
    if (a.n === b.n || a.v === b.v || (H.usedPairs.includes(id) && t < 50)) continue;
    H.usedPairs.push(id); G.q = { list: k, a: a.n, b: b.n }; break;
  }
  G.qn = (G.qn || 0) + 1; H.ans = {}; G.answered = []; G.rev = null; G.paused = false; G.endAt = Date.now() + HL_SECS * 1000; G.phase = "q";
}
function hlReveal() {
  const it = listItems(G.q.list), va = it.find(x => x.n === G.q.a).v, vb = it.find(x => x.n === G.q.b).v, right = va > vb ? "a" : "b";
  G.players.forEach(p => { if (H.ans[p] === right) { G.scores[p]++; G.streak[p] = (G.streak[p] || 0) + 1; } else G.streak[p] = 0; });
  G.rev = { va, vb, right, picks: Object.assign({}, H.ans) }; G.phase = "rev"; G.nextAt = Date.now() + HL_SHOW;
}
let hlMine = null, hlFor = "";
Room.init({
  id: "hilo", title: "Higher or Lower 📈", sub: "Two names, one number. Tap whoever has more: goals, runs, titles, metres. A point for every right answer.",
  allowNoPhone: false, chat: true, react: true, settings: ["group", "rounds"],
  defaults: { group: "all", rounds: 10, qn: 0, q: null, answered: [], rev: null, streak: {}, endAt: 0, paused: false, remaining: 0, nextAt: 0 },
  canStart() { return null; },
  begin() { G.qn = 0; G.streak = {}; H.usedPairs = []; hlNew(); },
  timed() { return G.phase === "q"; },
  liveNote() { return "question " + G.qn + " of " + G.rounds; },
  apply(a, host) {
    switch (a.a) {
      case "pick": if (G.phase !== "q" || !G.players.includes(a.from) || H.ans[a.from] || (a.side !== "a" && a.side !== "b")) return false;
        H.ans[a.from] = a.side; G.answered = Object.keys(H.ans);
        if (G.players.filter(p => !(G.away || []).includes(p)).every(p => H.ans[p])) hlReveal(); break;
      case "reveal": if (host && G.phase === "q") hlReveal(); else return false; break;
      case "next": if (host && G.phase === "rev") { if (G.qn >= G.rounds) G.phase = "end"; else hlNew(); } else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase === "q") { const left = timeLeft(), t = $("#hlTime"); t.textContent = Math.max(0, Math.ceil(left)); t.classList.toggle("low", left <= 3); if (isHost && left <= 0) apply({ a: "reveal", from: me, id: uid() }); }
    else if (G.phase === "rev" && isHost && Date.now() > (G.nextAt || 0)) apply({ a: "next", from: me, id: uid() });
  },
  render() {
    const L = LISTS[G.q.list], rev = G.phase === "rev", key = room + "." + G.qn; if (hlFor !== key) { hlFor = key; hlMine = null; }
    const mine = rev ? G.rev.picks[me] : hlMine || (G.answered.includes(me) ? "?" : null);
    $("#hlCount").textContent = "Question " + G.qn + " of " + G.rounds + (G.streak[me] > 1 ? " · " + G.streak[me] + " in a row" : "");
    $("#hlAsk").textContent = L.ask || "Who has " + L.more + " " + L.unit + "?"; $("#hlTime").style.visibility = rev ? "hidden" : "visible";
    ["a", "b"].forEach(s => {
      const b = $("#hl" + s.toUpperCase()), v = rev ? G.rev["v" + s] : null;
      b.className = "hlcard" + (mine === s ? " on" : "") + (rev ? (G.rev.right === s ? " right" : " wrong") : ""); b.disabled = rev || !!mine;
      b.innerHTML = ""; b.appendChild(el("b", "", G.q[s])); b.appendChild(el("span", "", rev ? listNum(v) + " " + L.unit : mine === s ? "Your answer" : "Tap to choose"));
      if (rev) { const who = G.players.filter(p => G.rev.picks[p] === s); if (who.length) b.appendChild(el("small", "", who.join(", "))); }
    });
    const st = $("#hlStatus");
    st.textContent = rev ? (G.rev.picks[me] == null ? "Time ran out. No answer from you." : G.rev.picks[me] === G.rev.right ? "Right. +1" : "Wrong.") + (G.qn >= G.rounds ? " That was the last one." : " Next one coming up.")
      : mine ? "Locked in. Waiting for " + G.players.filter(p => !G.answered.includes(p) && p !== me).join(", ") + "." : "Tap the one you think is right. You can't change it.";
    if (!rev && mine && G.players.every(p => G.answered.includes(p) || p === me)) st.textContent = "Locked in.";
    const ch = $("#hlWho"); ch.innerHTML = ""; if (G.players.length > 1) G.players.forEach(p => { const ok = rev ? G.rev.picks[p] === G.rev.right : G.answered.includes(p); ch.appendChild(el("span", "chip " + (ok ? "done" : "todo"), (rev ? (ok ? "✓ " : "✗ ") : ok ? "✓ " : "… ") + p)); });
    if (rev && hlFor + "r" !== render.hl) { render.hl = hlFor + "r"; const ok = G.rev.picks[me] === G.rev.right; sfx(ok ? "good" : "bad"); if (!ok) buzz(80); }
    show("s-hilo");
  }
});
["a", "b"].forEach(s => { $("#hl" + s.toUpperCase()).onclick = () => { if (G.phase !== "q" || hlMine) return; hlMine = s; send({ a: "pick", side: s }); render(); }; });
