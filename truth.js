/* Truth or Dare wheel. */
function todSpinSetup() {
  H.acted = H.acted || [];
  let left = G.players.filter(p => !H.acted.includes(p));
  if (!left.length) { H.acted = []; left = G.players.slice(); }
  G.wheel = shuffle(left); G.spinId = null; G.win = null; G.picked = null; G.kind = null; G.prompt = null; G.phase = "spin";
}
function todPrompt() {
  H.usedP = H.usedP || [];
  const list = PROMPTS[G.kind]; let fresh = list.filter(p => !H.usedP.includes(p)); if (!fresh.length) fresh = list;
  G.prompt = pick(fresh.filter(p => p !== G.prompt).length ? fresh.filter(p => p !== G.prompt) : fresh); H.usedP.push(G.prompt);
}
Room.init({
  id: "truth", title: "Truth or Dare 🎯", sub: "Spin the wheel. Whoever it lands on picks truth or dare.",
  allowNoPhone: true, settings: [],
  defaults: { turn: 0, wheel: [], win: null, spinId: null, picked: null, kind: null, prompt: null },
  canStart() { return need(2); },
  begin() { G.turn = 0; H.acted = []; todSpinSetup(); },
  liveNote() { return "turn " + (G.turn + 1); },
  apply(a, host) {
    const priv = host || a.from === G.picked;
    switch (a.a) {
      case "spin":
        if (G.phase !== "spin") return false;
        G.win = Math.floor(Math.random() * G.wheel.length); G.picked = G.wheel[G.win]; G.spinId = a.id; G.phase = "choose"; break;
      case "kind": if (priv && G.phase === "choose" && PROMPTS[a.kind]) { G.kind = a.kind; todPrompt(); G.phase = "doing"; } else return false; break;
      case "swap": if (priv && G.phase === "doing") todPrompt(); else return false; break;
      case "done": case "skip":
        if (!priv || G.phase !== "doing") return false;
        if (a.a === "done") G.scores[G.picked]++;
        H.acted.push(G.picked); G.turn++; todSpinSetup(); break;
      default: return false;
    }
  },
  turn() { return G.picked && (G.phase === "choose" || G.phase === "doing") ? G.picked : null; }, turnKey() { return G.spinId; }, turnHint() { return "Truth or dare?"; },
  render() {
    const mine = me === G.picked || isHost;
    if (G.phase === "spin" || G.phase === "choose") {
      const waiting = G.phase === "spin";
      $("#spinBtn").disabled = !waiting; $("#spinBtn").textContent = waiting ? "Spin the wheel" : "Spinning…";
      if (waiting || animated !== G.spinId) show("s-spin");
      if (wheelView(waiting)) return;
      $("#pickedName").textContent = me === G.picked ? "You!" : G.picked;
      $("#chooseMine").style.display = mine ? "" : "none";
      $("#chooseWait").textContent = me === G.picked ? "" : isHost ? "Tap for " + G.picked + " if they have no phone." : G.picked + " is choosing…";
      return show("s-choose");
    }
    if (G.phase === "doing") {
      const tag = $("#kindTag");
      tag.textContent = G.kind === "truth" ? "TRUTH" : "DARE"; tag.style.background = G.kind === "truth" ? "var(--teal)" : "var(--pink)"; tag.style.color = "#0a0d1f";
      $("#doingName").textContent = me === G.picked ? "You" : G.picked;
      $("#promptTxt").textContent = G.prompt;
      $("#doingMine").style.display = mine ? "" : "none";
      $("#doingWait").textContent = mine ? "" : "Watch closely. No mercy.";
      return show("s-doing");
    }
  }
});
Wheel.mount();
$("#spinBtn").onclick = () => { initAudio(); $("#spinBtn").disabled = true; send({ a: "spin" }); };
$("#pickTruth").onclick = () => send({ a: "kind", kind: "truth" });
$("#pickDare").onclick = () => send({ a: "kind", kind: "dare" });
$("#swapPrompt").onclick = () => send({ a: "swap" });
$("#didIt").onclick = () => { party("tod" + G.turn, true); send({ a: "done" }); };
$("#skipIt").onclick = () => send({ a: "skip" });
