/* Forehead. Hold the phone on your forehead; the group gives clues. Tilt down for correct, up to pass. */
let li = 0, liTurn = 0, tiltReady = true, flashT = null;
const nowH = () => Date.now() + offset;
const iHold = () => G && G.phase === "play" && G.holder === me;

function setupTurn() {
  H.usedH = H.usedH || [];
  const keys = G.cat === "mixed" ? Object.keys(WORDS) : [G.cat];
  let pool = []; keys.forEach(k => WORDS[k].list.forEach(w => pool.push({ w, c: WORDS[k].label })));
  let fresh = pool.filter(x => !H.usedH.includes(x.w)); if (fresh.length < 30) { H.usedH = []; fresh = pool; }
  G.deck = shuffle(fresh).slice(0, 30); G.deck.forEach(x => H.usedH.push(x.w));
  G.holder = G.order[G.ti]; G.idx = 0; G.res = []; G.turnN++; G.phase = "ready";
}
function card(ok) {
  if (!iHold() || nowH() < G.startAt || nowH() >= G.endAt || li >= G.deck.length) return;
  const i = li; li++; send({ a: "card", i, ok: ok ? 1 : 0 });
  const hu = $("#hu"); hu.classList.remove("ok", "pass"); void hu.offsetWidth; hu.classList.add(ok ? "ok" : "pass");
  clearTimeout(flashT); flashT = setTimeout(() => hu.classList.remove("ok", "pass"), 450);
  beep(ok ? 880 : 300, 0.15, 0.25); try { if (navigator.vibrate) navigator.vibrate(ok ? 80 : [40, 40, 40]); } catch (x) {}
  paintHold();
}
function paintHold() {
  const hu = $("#hu"), on = iHold(); hu.classList.toggle("on", on); if (!on) return;
  const n = nowH();
  if (n < G.startAt) { $("#huWord").textContent = Math.ceil((G.startAt - n) / 1000); $("#huTime").textContent = "Phone on your forehead"; $("#huScore").textContent = ""; return; }
  const left = Math.max(0, Math.ceil((G.endAt - n) / 1000));
  $("#huTime").textContent = left + "s";
  $("#huWord").textContent = left <= 0 ? "Time!" : li < G.deck.length ? G.deck[li].w : "Out of cards";
  $("#huScore").textContent = G.res.filter(x => x === 1).length + " correct";
}
addEventListener("deviceorientation", e => {
  if (!iHold() || e.beta == null || e.gamma == null) return;
  const u = Math.cos(e.beta * Math.PI / 180) * Math.cos(e.gamma * Math.PI / 180);   // 1 = screen up to the ceiling, -1 = down to the floor
  if (Math.abs(u) < 0.3) tiltReady = true;
  else if (tiltReady && Math.abs(u) > 0.62) { tiltReady = false; card(u < 0); }
});

Room.init({
  id: "heads", title: "Forehead 🤳", sub: "Hold the phone on your forehead. The group gives clues, you guess as many as you can.",
  allowNoPhone: false, settings: ["cat", "secs", "rounds"],
  defaults: { cat: "mixed", secs: 60, rounds: 1, order: [], ti: 0, round: 1, holder: null, deck: [], idx: 0, res: [], startAt: 0, endAt: 0, turnN: 0 },
  canStart() { return need(2); },
  begin() { G.order = shuffle(G.players); G.ti = 0; G.round = 1; G.turnN = 0; setupTurn(); },
  onJoin(name) { if (G.phase !== "lobby" && !G.order.includes(name)) G.order.push(name); },
  liveNote() { return "round " + G.round + " of " + G.rounds; },
  apply(a, host) {
    const priv = host || a.from === G.holder;
    switch (a.a) {
      case "go": if (!priv || G.phase !== "ready") return false; G.phase = "play"; G.startAt = Date.now() + 3500; G.endAt = G.startAt + G.secs * 1000; break;
      case "card":
        if (!priv || G.phase !== "play" || a.i !== G.idx || Date.now() > G.endAt + 1500) return false;
        G.res[a.i] = a.ok ? 1 : 0; if (a.ok) G.scores[G.holder]++;
        G.idx++; if (G.idx >= G.deck.length) G.phase = "tally"; break;
      case "timeout": case "stop": if (host && G.phase === "play") G.phase = "tally"; else return false; break;
      case "next":
        if (G.phase !== "tally") return false;
        G.ti++;
        if (G.ti >= G.order.length) { G.ti = 0; G.round++; if (G.round > G.rounds) { G.phase = "end"; break; } }
        setupTurn(); break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "play") { $("#hu").classList.remove("on"); return; }
    const n = nowH(), t = $("#timer"), left = Math.max(0, Math.ceil((G.endAt - n) / 1000));
    t.textContent = n < G.startAt ? Math.ceil((G.startAt - n) / 1000) : left; t.classList.toggle("low", n >= G.startAt && left <= 10);
    if (n >= G.startAt && left <= 5 && left > 0 && left !== lastWhole) { lastWhole = left; beep(660, 0.12); }
    paintHold();
    if (isHost && Date.now() >= G.endAt + 800) apply({ a: "timeout", from: me, id: uid() });
  },
  turn() { return G.phase === "ready" || G.phase === "play" ? G.holder : null; }, turnKey() { return G.turnN; }, turnHint() { return "Phone on your forehead"; },
  render() {
    const mine = me === G.holder, tag = "Round " + G.round + " of " + G.rounds;
    if (liTurn !== G.turnN) { liTurn = G.turnN; li = 0; }
    li = Math.max(li, G.idx || 0);
    $("#hu").classList.toggle("on", iHold());
    if (G.phase === "ready") {
      $("#readyTag").textContent = tag;
      $("#readyMine").style.display = mine ? "" : "none"; $("#readyOthers").style.display = mine ? "none" : "";
      $("#readyName").textContent = G.holder;
      return show("s-ready");
    }
    const good = G.res.filter(x => x === 1).length;
    if (G.phase === "play") {
      const c = G.deck[Math.min(G.idx, G.deck.length - 1)];
      $("#playWho").textContent = G.holder + " is guessing. Give clues, don't say the word.";
      $("#playCat").textContent = c.c; $("#playWord").textContent = nowH() < G.startAt ? "Get ready…" : c.w;
      $("#playCount").textContent = good + " correct so far";
      paintHold(); return show("s-play");
    }
    if (G.phase === "tally") {
      $("#tallyTitle").textContent = (mine ? "You" : G.holder) + " got " + good;
      $("#tallySub").textContent = G.res.length - good + " passed";
      const box = $("#tallyList"); box.innerHTML = "";
      if (!G.res.length) box.appendChild(el("div", "score", "No cards played. Tilt the phone down, or tap Correct, to score."));
      G.res.forEach((r, i) => { const d = el("div", "score"); d.appendChild(el("span", r ? "tally-ok" : "tally-no", G.deck[i].w)); d.appendChild(el("b", "", r ? "✓" : "✗")); box.appendChild(d); });
      const last = G.ti + 1 >= G.order.length && G.round >= G.rounds;
      $("#nextUp").textContent = last ? "See final scores" : "Next player";
      party("hu" + G.turnN, mine && good > 0);
      return show("s-tally");
    }
  }
});

function askMotion() {       // iPhones only give tilt data after a tap and a yes
  try { if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === "function") return DeviceOrientationEvent.requestPermission().catch(() => {}); } catch (x) {}
  return Promise.resolve();
}
$("#goBtn").onclick = () => { initAudio(); askMotion().then(() => send({ a: "go" })); };
$("#goFor").onclick = () => send({ a: "go" });
$("#huHit").onclick = () => card(true);
$("#huPass").onclick = () => card(false);
$("#stopTurn").onclick = () => send({ a: "stop" });
$("#nextUp").onclick = () => send({ a: "next" });
