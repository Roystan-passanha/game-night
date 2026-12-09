/* Sketch & Guess. One player draws on their phone, everyone else types guesses. Strokes stream live. */
const INK = ["#111113", "#ff4d4d", "#2f7bff", "#22b866", "#ffc23d", "#ff8a3d", "#9b5cff", "#8b5a2b"], PAPER = "#f4f4f5";
const SID = uid();
let tool = { c: 0, w: 18, erase: false }, penDown = false, buf = [], drawCount = 0, shownTurn = 0;
const pad = $("#pad"), px = pad.getContext("2d");
const norm = s => String(s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
const iDraw = () => G && G.phase === "draw" && G.drawer === me;

function wipePad() { px.fillStyle = PAPER; px.fillRect(0, 0, 1000, 1000); }
function seg(m) {
  const p = m.p; if (!p || p.length < 2) return;
  px.strokeStyle = px.fillStyle = m.c === -1 ? PAPER : INK[m.c] || INK[0];
  px.lineWidth = m.w; px.lineCap = px.lineJoin = "round";
  if (p.length === 2) { px.beginPath(); px.arc(p[0], p[1], m.w / 2, 0, 6.283); px.fill(); return; }
  px.beginPath(); px.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) px.lineTo(p[i], p[i + 1]);
  px.stroke();
}
function flush(end) {
  if (buf.length >= 2) Net.pub(topicD(), { f: SID, c: tool.erase ? -1 : tool.c, w: tool.erase ? 46 : tool.w, p: buf });
  buf = end || buf.length < 2 ? [] : buf.slice(-2);     // keep the last point so the next piece joins up
}
function at(e) { const r = pad.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / r.width * 1000), Math.round((e.clientY - r.top) / r.height * 1000)]; }
pad.addEventListener("pointerdown", e => {
  if (!iDraw()) return; e.preventDefault();
  penDown = true; try { pad.setPointerCapture(e.pointerId); } catch (x) {}
  buf = at(e); seg({ c: tool.erase ? -1 : tool.c, w: tool.erase ? 46 : tool.w, p: buf });
});
pad.addEventListener("pointermove", e => {
  if (!penDown || !iDraw()) return; e.preventDefault();
  const p = at(e), n = buf.length;
  if (n >= 2 && Math.abs(p[0] - buf[n - 2]) + Math.abs(p[1] - buf[n - 1]) < 4) return;
  seg({ c: tool.erase ? -1 : tool.c, w: tool.erase ? 46 : tool.w, p: [buf[n - 2], buf[n - 1], p[0], p[1]] });
  buf.push(p[0], p[1]);
});
["pointerup", "pointercancel", "pointerleave"].forEach(ev => pad.addEventListener(ev, () => { if (penDown) { penDown = false; flush(true); } }));
setInterval(() => { if (penDown && buf.length > 2) flush(false); }, 200);

function nextTurn() {
  H.usedD = H.usedD || [];
  let fresh = DRAW_WORDS.filter(w => !H.usedD.includes(w)); if (fresh.length < 3) { H.usedD = []; fresh = DRAW_WORDS; }
  G.drawer = G.order[G.ti]; G.choices = shuffle(fresh).slice(0, 3); G.word = null; G.got = []; G.feed = []; G.gain = {};
  G.turnN++; G.paused = false; G.phase = "pick";
  Net.clear(topicD());
}
function endTurn() { G.phase = "reveal"; }
function mask(word, hint) {
  return word.split("").map((ch, i) => ch === " " ? "  " : (hint && i === 0) ? ch : "_").join(" ");
}

Room.init({
  id: "sketch", title: "Sketch & Guess ✏️", sub: "One player draws on their phone. Everyone else types guesses as the picture appears.",
  allowNoPhone: false, draw: true, settings: ["secs", "rounds"],
  defaults: { secs: 80, rounds: 2, order: [], ti: 0, round: 1, drawer: null, choices: [], word: null, got: [], feed: [], gain: {}, turnN: 0, endAt: 0, paused: false, remaining: 0 },
  canStart() { return need(2, "each on their own phone"); },
  begin() { G.order = shuffle(G.players); G.ti = 0; G.round = 1; G.turnN = 0; nextTurn(); },
  onJoin(name) { if (G.phase !== "lobby" && !G.order.includes(name)) G.order.push(name); },
  timed() { return G.phase === "draw"; },
  liveNote() { return "round " + G.round + " of " + G.rounds; },
  onDraw(m) {
    if (!m) return;
    if (m.k === "reset" || m.k === "c") return wipePad();
    if (m.f === SID) return;
    drawCount++; seg(m);
  },
  apply(a, host) {
    const priv = host || a.from === G.drawer;
    switch (a.a) {
      case "choose":
        if (!priv || G.phase !== "pick" || !G.choices[a.i]) return false;
        G.word = G.choices[a.i]; H.usedD.push(G.word); G.phase = "draw"; G.paused = false; G.endAt = Date.now() + G.secs * 1000; break;
      case "guess": {
        if (G.phase !== "draw" || !G.players.includes(a.from) || a.from === G.drawer || G.got.includes(a.from)) return false;
        const text = String(a.text || "").trim().slice(0, 40); if (!text) return false;
        if (norm(text) === norm(G.word)) {
          const pts = (G.endAt - Date.now()) / 1000 > G.secs / 2 ? 3 : 2;
          G.got.push(a.from); G.scores[a.from] += pts; G.scores[G.drawer] += 1;
          G.gain[a.from] = pts; G.gain[G.drawer] = (G.gain[G.drawer] || 0) + 1;
          G.feed.push({ n: a.from, ok: 1 });
          if (G.got.length >= G.players.length - 1) endTurn();
        } else G.feed.push({ n: a.from, t: text });
        G.feed = G.feed.slice(-6); break;
      }
      case "timeout": case "skipturn": if (host && (G.phase === "draw" || G.phase === "pick")) endTurn(); else return false; break;
      case "next":
        if (G.phase !== "reveal") return false;
        G.ti++;
        if (G.ti >= G.order.length) { G.ti = 0; G.round++; if (G.round > G.rounds) { G.phase = "end"; break; } }
        nextTurn(); break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "draw") { lastWhole = -1; return; }
    paintTimer(G.secs);
    const left = timeLeft();
    $("#tbar").style.width = Math.max(0, Math.min(100, left / G.secs * 100)) + "%";
    $("#timer").classList.toggle("low", left <= 10);
    if (me !== G.drawer && !$("#drawWord").dataset.full) $("#drawWord").textContent = mask(G.word, left < G.secs / 2);
    if (isHost && !G.paused && left <= 0) apply({ a: "timeout", from: me, id: uid() });
  },
  turn() { return G.phase === "pick" || G.phase === "draw" ? G.drawer : null; }, turnKey() { return G.round + "." + G.ti; }, turnHint() { return "You are drawing"; },
  render() {
    if (shownTurn !== G.turnN) { shownTurn = G.turnN; wipePad(); $("#guessIn").value = ""; }
    const mine = me === G.drawer, tag = "Round " + G.round + " of " + G.rounds;
    if (G.phase === "pick") {
      $("#pickTag").textContent = tag;
      $("#pickMine").style.display = mine ? "" : "none"; $("#pickOthers").style.display = mine ? "none" : "";
      $("#pickName").textContent = G.drawer;
      if (mine) { const row = $("#pickRow"); row.innerHTML = ""; G.choices.forEach((w, i) => { const b = el("button", "btn-big btn-ghost", w); b.onclick = () => send({ a: "choose", i }); row.appendChild(b); }); }
      return show("s-pick");
    }
    const reveal = G.phase === "reveal", gotIt = G.got.includes(me), word = $("#drawWord");
    const full = mine || reveal || gotIt;
    $("#drawLabel").textContent = reveal ? "The word was" : mine ? "You are drawing" : G.drawer + " is drawing";
    word.dataset.full = full ? "1" : ""; word.classList.toggle("plain", full);
    word.textContent = !G.word ? "Nobody picked a word" : full ? G.word : mask(G.word, timeLeft() < G.secs / 2);
    $("#tools").style.display = mine && !reveal ? "" : "none";
    $("#guessBox").style.display = !mine && !reveal && !gotIt ? "" : "none";
    $("#drawNote").textContent = reveal ? (G.got.length ? G.got.join(", ") + " got it." : "Nobody got it.")
      : mine ? G.got.length + " of " + (G.players.length - 1) + " have guessed it" : gotIt ? "You got it! 🎉 Keep quiet while the others guess." : "";
    const feed = $("#feed"); feed.innerHTML = "";
    if (!G.feed.length && !reveal) feed.appendChild(el("p", "hint center", mine ? "Guesses will show up here as people type them." : "No guesses yet. Type what you think it is in the box above."));
    G.feed.slice().reverse().forEach(f => { const d = el("div", f.ok ? "ok" : ""); d.appendChild(el("b", "", f.n)); d.appendChild(el("span", "", f.ok ? "guessed the word!" : f.t)); feed.appendChild(d); });
    $("#revealBox").style.display = reveal ? "" : "none";
    $("#skipTurn").style.display = reveal ? "none" : "";
    if (reveal) {
      const g = $("#gains"); g.innerHTML = "";
      Object.entries(G.gain).sort((a, b) => b[1] - a[1]).forEach(([n, p]) => g.appendChild(el("span", "chip done", n + " +" + p)));
      $("#timer").textContent = "–"; $("#tbar").style.width = "0%";
      const last = G.ti + 1 >= G.order.length && G.round >= G.rounds;
      $("#nextTurn").textContent = last ? "See final scores" : "Next drawer";
      party("sk" + G.turnN, gotIt || (mine && G.got.length > 0));
    } else paintTimer(G.secs);
    return show("s-draw");
  }
});

/* toolbar */
INK.forEach((c, i) => { const b = el("button", "ink" + (i === 0 ? " on" : "")); b.style.background = c; b.setAttribute("aria-label", "Colour " + (i + 1)); b.onclick = () => { tool.c = i; tool.erase = false; paintTools(); }; $("#inks").appendChild(b); });
document.querySelectorAll(".sz").forEach(b => b.onclick = () => { tool.w = +b.dataset.w; tool.erase = false; paintTools(); });
$("#eraser").onclick = () => { tool.erase = !tool.erase; paintTools(); };
twoTap($("#wipe"), "Tap again to erase everything", () => { if (!iDraw()) return; wipePad(); Net.pub(topicD(), { k: "c", f: SID }); });
function paintTools() {
  document.querySelectorAll(".ink").forEach((b, i) => b.classList.toggle("on", !tool.erase && i === tool.c));
  document.querySelectorAll(".sz").forEach(b => b.classList.toggle("on", !tool.erase && +b.dataset.w === tool.w));
  $("#eraser").classList.toggle("on", tool.erase);
}
paintTools(); wipePad();
function guess() { const i = $("#guessIn"), t = i.value.trim(); if (!t) return; send({ a: "guess", text: t }); i.value = ""; i.focus(); }
$("#guessBtn").onclick = guess;
$("#guessIn").addEventListener("keydown", e => { if (e.key === "Enter") guess(); });
$("#nextTurn").onclick = () => send({ a: "next" });
$("#skipTurn").onclick = () => send({ a: "skipturn" });
