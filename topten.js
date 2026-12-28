/* Name the Top 10. A ranked list with the names hidden and the numbers showing. Everyone types names against the clock.
   The first player to name an entry gets the point. */
const ttNorm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]/g, "");
function ttMatch(text) {
  const g = ttNorm(text); if (g.length < 2) return -1; const it = listItems(G.list);
  for (let i = 0; i < it.length; i++) {
    if (G.found[i]) continue; const words = it[i].n.split(/\s+/), opts = [it[i].n, words[words.length - 1], words.slice(-2).join(" ")].concat(it[i].alt).map(ttNorm);
    if (opts.some(o => o.length >= 2 && o === g)) return i;
  }
  return -1;
}
function ttNew() {
  H.usedLists = H.usedLists || []; let keys = listKeys(G.group, false).filter(k => !H.usedLists.includes(k)); if (!keys.length) { H.usedLists = []; keys = listKeys(G.group, false); }
  G.list = pick(keys); H.usedLists.push(G.list); G.found = {}; G.miss = []; G.ln = (G.ln || 0) + 1; G.paused = false; G.endAt = Date.now() + G.secs * 1000; G.phase = "play";
}
Room.init({
  id: "topten", title: "Name the Top 10 🔟", sub: "A ranked list with the names hidden. Type as many as you can before the clock runs out. First to name each one gets the point.",
  allowNoPhone: false, chat: false, react: true, settings: ["group", "count", "secs"],
  defaults: { group: "all", count: 3, secs: 90, list: null, found: {}, miss: [], ln: 0, endAt: 0, paused: false, remaining: 0 },
  canStart() { return null; },
  begin() { G.ln = 0; H.usedLists = []; ttNew(); },
  timed() { return G.phase === "play"; },
  liveNote() { return "list " + G.ln + " of " + G.count; },
  apply(a, host) {
    switch (a.a) {
      case "guess": {
        if (G.phase !== "play" || !G.players.includes(a.from)) return false; const text = String(a.text || "").trim().slice(0, 40); if (ttNorm(text).length < 2) return false;
        const i = ttMatch(text);
        if (i >= 0) { G.found[i] = a.from; G.scores[a.from]++; G.last = { by: a.from, i }; if (Object.keys(G.found).length >= listItems(G.list).length) G.phase = "rev"; }
        else { G.miss.push({ by: a.from, text }); G.miss = G.miss.slice(-5); }
        break;
      }
      case "stop": if (host && G.phase === "play") G.phase = "rev"; else return false; break;
      case "next": if (host && G.phase === "rev") { if (G.ln >= G.count) G.phase = "end"; else ttNew(); } else return false; break;
      default: return false;
    }
  },
  tick() { if (G.phase !== "play") return; const left = timeLeft(), t = $("#ttTime"); t.textContent = clockT(left); t.classList.toggle("low", left <= 10); if (isHost && left <= 0) apply({ a: "stop", from: me, id: uid() }); },
  render() {
    const L = LISTS[G.list], it = listItems(G.list), rev = G.phase === "rev", n = Object.keys(G.found).length;
    $("#ttCount").textContent = "List " + G.ln + " of " + G.count + " · " + n + " of " + it.length + " found"; $("#ttTitle").textContent = L.title; $("#ttTime").style.visibility = rev ? "hidden" : "visible";
    const box = $("#ttRows"); box.innerHTML = "";
    it.forEach((x, i) => {
      const by = G.found[i], row = el("div", "ttrow" + (by ? " got" : rev ? " missed" : "") + (G.last && G.last.i === i && !rev ? " new" : ""));
      row.appendChild(el("span", "ttn", String(i + 1))); row.appendChild(el("b", "", by || rev ? x.n : "· · · · ·")); row.appendChild(el("small", "", listNum(x.v) + (by ? " · " + (by === me ? "you" : by) : "")));
      box.appendChild(row);
    });
    $("#ttUnit").textContent = "The numbers are " + L.unit + ".";
    $("#ttAct").style.display = rev ? "none" : ""; const feed = $("#ttMiss"); feed.innerHTML = "";
    if (!rev) G.miss.slice().reverse().forEach(m => feed.appendChild(el("span", "chip todo", "✗ " + m.by + ": " + m.text)));
    $("#ttStatus").textContent = rev ? (n >= it.length ? "Every name found." : "Time. " + (it.length - n) + " left unnamed, shown in grey.") + (isHost ? "" : " Waiting for the host.") : "";
    const nx = $("#nextRound"); nx.style.display = rev && isHost ? "" : "none"; nx.textContent = G.ln >= G.count ? "See the final scores" : "Next list";
    $("#ttStop").style.display = !rev && isHost ? "" : "none";
    if (G.last && render.tt !== room + G.ln + "." + n) { render.tt = room + G.ln + "." + n; if (n) { sfx(G.last.by === me ? "good" : "move"); } }
    show("s-topten");
  }
});
const clockT = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
function ttSend() { const i = $("#ttIn"), t = i.value.trim(); if (ttNorm(t).length < 2) { $("#ttErr").textContent = "Type a name first."; return; } $("#ttErr").textContent = ""; send({ a: "guess", text: t }); i.value = ""; i.focus(); }
$("#ttBtn").onclick = ttSend;
$("#ttIn").addEventListener("keydown", e => { if (e.key === "Enter") ttSend(); });
$("#nextRound").onclick = () => send({ a: "next" });
twoTap($("#ttStop"), "Tap again to stop the clock and show the answers", () => send({ a: "stop" }));
