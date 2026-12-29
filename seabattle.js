/* Sea Battle. Two players, or one against the bot. Each hides five ships on a 10 by 10 grid, then they take turns firing.
   A hit earns another shot. Sink all five to win. Fleets stay on the host phone (H), so the other phone never receives yours. */
const SBOT = "Bot 🤖", SN = 10, SHIPS = [["Carrier", 5], ["Battleship", 4], ["Cruiser", 3], ["Submarine", 3], ["Destroyer", 2]];
function randomFleet() {                          // five ships, never overlapping or touching side to side
  for (;;) {
    const used = new Set(), fleet = []; let ok = true;
    for (const [name, len] of SHIPS) {
      let placed = false;
      for (let t = 0; t < 200 && !placed; t++) {
        const hz = Math.random() < 0.5, r = Math.floor(Math.random() * (hz ? SN : SN - len + 1)), c = Math.floor(Math.random() * (hz ? SN - len + 1 : SN)), cells = [];
        for (let k = 0; k < len; k++) cells.push((r + (hz ? 0 : k)) * SN + c + (hz ? k : 0));
        const near = i => [i, i - SN, i + SN, i % SN ? i - 1 : -1, i % SN < SN - 1 ? i + 1 : -1];
        if (cells.some(i => near(i).some(j => used.has(j)))) continue;
        cells.forEach(i => used.add(i)); fleet.push({ name, cells }); placed = true;
      }
      if (!placed) { ok = false; break; }
    }
    if (ok) return fleet;
  }
}
let myFleet = null, fleetFor = "", sbSel = -1, sbShip = -1, sbHz = true, sbFrom = -1;
const unplaced = () => myFleet.filter(s => !s.cells.length).length;
function sbPlaceAt(i) {                           // placing by hand: tap a ship to lift it, tap a square to put the chosen ship down from there
  const at = myFleet.findIndex(s => s.cells.includes(i));
  if (sbShip < 0) { if (at >= 0) { sbFrom = Math.min(...myFleet[at].cells); sbHz = myFleet[at].cells.length < 2 || myFleet[at].cells[1] - myFleet[at].cells[0] === 1; myFleet[at].cells = []; sbShip = at; } else toast("Pick a ship from the list first"); return render(); }
  const len = SHIPS[sbShip][1], r = Math.floor(i / SN), c = i % SN, cells = [];
  if (sbHz ? c + len > SN : r + len > SN) { toast("The " + SHIPS[sbShip][0] + " does not fit there. Try another square or turn it."); return; }
  for (let k = 0; k < len; k++) cells.push(sbHz ? i + k : i + k * SN);
  if (myFleet.some((s, n) => n !== sbShip && s.cells.some(x => cells.includes(x)))) { toast("Another ship is in the way."); return; }
  myFleet[sbShip].cells = cells; sbFrom = -1; sbShip = myFleet.findIndex(s => !s.cells.length); render();
}
const SINK_LINES = ["Blub blub. The {s} has left the chat.", "The {s} is a submarine now.", "The {s} went to check on the fish.", "Captain of the {s} would like a refund.", "The {s} has found a new home: the sea bed.", "The {s} is now a reef. The crabs say thanks.", "The {s} took an early bath.", "Somebody tell the {s} that boats are meant to float."];
function sbSunkPop(title, ship, mineLost) {       // a ship tips over and goes under, with bubbles
  let o = $("#sbPop"); if (!o) { o = el("div"); o.id = "sbPop"; document.body.appendChild(o); }
  o.innerHTML = ""; o.className = mineLost ? "lost" : "";
  const sky = el("div", "sbsky"); sky.appendChild(el("b", "", title)); sky.appendChild(el("span", "", pick(SINK_LINES).replace("{s}", ship))); o.appendChild(sky);
  const boat = el("div", "sbboat", "🚢"); o.appendChild(boat); o.appendChild(el("div", "sbsplash", "💦"));
  const sea = el("div", "sbsea"); for (let k = 0; k < 9; k++) { const b = el("i", "", k % 3 ? "🫧" : "🐟"); b.style.left = (8 + k * 10 + Math.random() * 6) + "%"; b.style.animationDelay = (0.5 + Math.random() * 1.1) + "s"; b.style.fontSize = (0.9 + Math.random() * 1.2) + "rem"; sea.appendChild(b); } o.appendChild(sea);
  void o.offsetWidth; o.classList.add("on"); clearTimeout(sbSunkPop.t); sbSunkPop.t = setTimeout(() => o.classList.remove("on"), 2900);
}
const sbOther = p => G.vs[0] === p ? G.vs[1] : G.vs[0];
function sbStart() {
  G.rnd = (G.rnd || 0) + 1; H.fleet = {}; G.ready = []; G.shots = {}; G.sunk = {}; G.vs.forEach(p => { G.shots[p] = {}; G.sunk[p] = []; }); G.res = null; G.last = null;
  if (G.vs.includes(SBOT)) { H.fleet[SBOT] = randomFleet(); G.ready = [SBOT]; }
  G.turn = G.vs[(G.rnd - 1) % 2]; G.phase = "place"; G.botAt = 0;
}
function sbFire(by, i) {
  const foe = sbOther(by), ship = H.fleet[foe].find(s => s.cells.includes(i)); let sunk = null;
  G.shots[by][i] = ship ? "h" : "m";
  if (ship && ship.cells.every(c => G.shots[by][c] === "h")) { sunk = ship.name; G.sunk[by].push({ name: ship.name, cells: ship.cells }); }
  G.last = { by, i, hit: !!ship, sunk };
  if (G.sunk[by].length >= SHIPS.length) { G.wins[by]++; if (G.scores[by] != null) G.scores[by]++; G.res = { winner: by, fleets: Object.assign({}, H.fleet) }; G.phase = G.wins[by] >= G.target ? "end" : "result"; return; }
  if (!ship) G.turn = foe;                       // a miss passes the turn, a hit fires again
  G.botAt = Date.now() + 1100;
}
function sbBot() {                                // finish off a ship it has hit, otherwise fire at a chequer pattern
  const sh = G.shots[SBOT], sunkCells = new Set([].concat(...G.sunk[SBOT].map(s => s.cells))), open = i => i >= 0 && i < SN * SN && sh[i] == null;
  const hits = Object.keys(sh).map(Number).filter(i => sh[i] === "h" && !sunkCells.has(i)); let opts = [];
  hits.forEach(i => { [[-SN, i >= SN], [SN, i < SN * (SN - 1)], [-1, i % SN > 0], [1, i % SN < SN - 1]].forEach(([d, ok]) => { if (!ok || !open(i + d)) return; const inLine = hits.includes(i - d) && Math.abs(d) === Math.abs(d); opts.push({ i: i + d, w: hits.includes(i - d) ? 3 : 1 }); }); });
  if (opts.some(o => o.w === 3)) opts = opts.filter(o => o.w === 3);
  if (!opts.length) { const all = [...Array(SN * SN).keys()].filter(open), par = all.filter(i => (Math.floor(i / SN) + i % SN) % 2 === 0); opts = (par.length ? par : all).map(i => ({ i })); }
  sbFire(SBOT, pick(opts).i);
}
function sbGrid(elm, cells, tap) {
  elm.innerHTML = "";
  for (let i = 0; i < SN * SN; i++) { const st = cells(i), b = el("button", "sbc " + st.c, st.t || ""); b.disabled = !tap || st.dead; if (tap && !st.dead) b.onclick = () => tap(i); b.setAttribute("aria-label", "ABCDEFGHIJ"[i % SN] + (Math.floor(i / SN) + 1)); elm.appendChild(b); }
}
const cellName = i => "ABCDEFGHIJ"[i % SN] + (Math.floor(i / SN) + 1);

Room.init({
  id: "seabattle", title: "Sea Battle 🚢", sub: "Hide five ships, then take turns firing. A hit earns another shot. Sink the whole fleet to win.",
  allowNoPhone: false, chat: true, react: true, settings: ["mode", "target", "opp"],
  defaults: { mode: new URLSearchParams(location.search).get("solo") ? "bot" : "friend", target: 1, opp: null, vs: [], wins: {}, rnd: 0, ready: [], shots: {}, sunk: {}, turn: null, res: null, last: null, botAt: 0 },
  canStart() { return G.mode === "bot" ? null : need(2); },
  begin() {
    const o = G.mode === "bot" ? SBOT : (G.players.includes(G.opp) && G.opp !== G.host ? G.opp : G.players.find(p => p !== G.host));
    G.vs = [G.host, o]; G.wins = {}; G.vs.forEach(p => G.wins[p] = 0); G.rnd = 0; sbStart();
  },
  lobby() {
    const oc = $("#oppCard"), others = G.players.filter(p => p !== G.host); oc.style.display = G.mode === "friend" && others.length > 1 ? "" : "none";
    const row = $("#oppRow"); row.innerHTML = ""; const cur = others.includes(G.opp) ? G.opp : others[0];
    others.forEach(p => { const b = el("button", "opt" + (p === cur ? " on" : ""), p); b.disabled = !isHost; b.onclick = () => send({ a: "set", k: "opp", v: p }); row.appendChild(b); });
  },
  standings() { return G.vs.length ? G.vs.map(p => [p, G.wins[p] || 0]).sort((a, b) => b[1] - a[1]) : playerStandings(); },
  liveNote() { return "battle " + G.rnd + (G.target > 1 ? " · first to " + G.target : ""); },
  turn() { return G.phase === "play" ? G.turn : null; },
  turnKey() { return G.rnd + "." + Object.keys(G.shots[G.vs[0]] || {}).length + "." + Object.keys(G.shots[G.vs[1]] || {}).length; },
  turnHint() { return "Pick a square and fire"; },
  apply(a, host) {
    switch (a.a) {
      case "fleet": {
        if (G.phase !== "place" || !G.vs.includes(a.from) || G.ready.includes(a.from) || !Array.isArray(a.ships) || a.ships.length !== SHIPS.length) return false;
        const seen = new Set(); for (let k = 0; k < SHIPS.length; k++) { const s = a.ships[k]; if (!s || !Array.isArray(s.cells) || s.cells.length !== SHIPS[k][1] || s.cells.some(c => !(c >= 0 && c < SN * SN) || seen.has(c))) return false; s.cells.forEach(c => seen.add(c)); }
        H.fleet[a.from] = a.ships.map((s, k) => ({ name: SHIPS[k][0], cells: s.cells })); G.ready.push(a.from);
        if (G.ready.length >= 2) { G.phase = "play"; G.botAt = Date.now() + 1200; } break;
      }
      case "fire": if (G.phase !== "play" || a.from !== G.turn || !(a.i >= 0 && a.i < SN * SN) || G.shots[a.from][a.i] != null) return false; sbFire(a.from, a.i); break;
      case "botgo": if (!host || G.phase !== "play" || G.turn !== SBOT) return false; sbBot(); break;
      case "newround": if ((host || G.vs.includes(a.from)) && G.phase === "result") sbStart(); else return false; break;
      default: return false;
    }
  },
  tick() { if (isHost && G.phase === "play" && G.turn === SBOT && Date.now() > (G.botAt || 0)) apply({ a: "botgo", from: me, id: uid() }); },
  render() {
    const key = room + "." + G.rnd; if (fleetFor !== key) { fleetFor = key; const sv = store.get("gn_sb", null); myFleet = sv && sv.k === key ? sv.f : randomFleet(); sbSel = -1; sbShip = -1; }
    const P = G.vs.includes(me), ph = G.phase, foe = P ? sbOther(me) : G.vs[1], view = P ? me : G.vs[0], st = $("#sbStatus"), go = $("#sbGo");
    $("#sbScore").textContent = G.vs.map(p => p + " " + (G.wins[p] || 0)).join("  ·  ") + (G.target > 1 ? "  ·  first to " + G.target : "");
    const placing = ph === "place" && P && !G.ready.includes(me), myTurn = ph === "play" && G.turn === me, over = ph === "result";
    $("#sbFoeWrap").style.display = ph === "place" ? "none" : ""; $("#sbPlace").style.display = placing ? "" : "none"; go.style.display = placing || myTurn ? "" : "none"; $("#nextRound").style.display = over && (P || isHost) ? "" : "none";
    // their waters: where I have fired
    if (ph !== "place") {
      const sh = G.shots[view] || {}, sunk = new Set([].concat(...(G.sunk[view] || []).map(s => s.cells))), shown = over && G.res.fleets[sbOther(view)] ? new Set([].concat(...G.res.fleets[sbOther(view)].map(s => s.cells))) : new Set();
      $("#sbFoeLabel").textContent = (P ? foe : sbOther(view)) + "'s waters · " + (G.sunk[view] || []).length + " of 5 sunk";
      sbGrid($("#sbFoe"), i => ({ c: (sunk.has(i) ? "sunk" : sh[i] === "h" ? "hit" : sh[i] === "m" ? "miss" : shown.has(i) ? "ship" : "") + (i === sbSel ? " sel" : "") + (G.last && G.last.by === view && G.last.i === i ? " last" : ""), t: sh[i] === "h" ? "✕" : sh[i] === "m" ? "•" : "", dead: sh[i] != null }), myTurn ? i => { sbSel = i; render(); } : null);
      const left = SHIPS.filter(s => !(G.sunk[view] || []).some(x => x.name === s[0])).map(s => s[0] + " (" + s[1] + ")");
      $("#sbLeft").textContent = left.length ? "Still afloat: " + left.join(", ") + "." : "";
    }
    // my fleet: where they have fired
    if (P) {
      const mine = new Set([].concat(...myFleet.map(s => s.cells))), inc = G.shots[foe] || {}, lost = new Set([].concat(...(G.sunk[foe] || []).map(s => s.cells)));
      $("#sbMineLabel").textContent = "Your fleet" + (ph === "place" ? "" : " · " + (G.sunk[foe] || []).length + " of 5 lost");
      sbGrid($("#sbMine"), i => ({ c: (lost.has(i) ? "sunk" : inc[i] === "h" ? "hit" : inc[i] === "m" ? "miss" : mine.has(i) ? "ship" : "") + (G.last && G.last.by === foe && G.last.i === i ? " last" : ""), t: inc[i] === "h" ? "✕" : inc[i] === "m" ? "•" : "" }), placing ? sbPlaceAt : null);
      if (placing) {
        const row = $("#sbShips"); row.innerHTML = "";
        SHIPS.forEach((sh, n) => { const b = el("button", "opt" + (n === sbShip ? " on" : "") + (myFleet[n].cells.length ? " placed" : ""), sh[0] + " · " + sh[1]); b.onclick = () => { myFleet[n].cells = []; sbShip = n; render(); }; row.appendChild(b); });
        $("#sbTurn").textContent = sbHz ? "Direction: across →   Tap to change" : "Direction: down ↓   Tap to change";
      }
      $("#sbMine").classList.toggle("small", ph !== "place");
    }
    $("#sbMineWrap").style.display = P ? "" : "none";
    const L = G.last, lt = L ? (L.by === me ? "You" : L.by) + " fired at " + cellName(L.i) + ": " + (L.sunk ? "sank the " + L.sunk + "!" : L.hit ? "hit!" : "miss.") + " " : "";
    if (ph === "place") { st.textContent = !P ? "The players are placing their ships." : placing ? (sbShip >= 0 ? "Tap a square on your grid to put the " + SHIPS[sbShip][0] + " (" + SHIPS[sbShip][1] + " squares) there." : unplaced() ? "Pick a ship from the list, then tap a square." : "This is your fleet. Tap a ship to move it, or lock it in.") : "Fleet locked. Waiting for " + foe + "."; if (placing) { go.disabled = unplaced() > 0; go.textContent = unplaced() ? "Place all 5 ships first (" + unplaced() + " left)" : "Lock in my fleet"; } }
    else if (ph === "play") { st.textContent = lt + (myTurn ? (L && L.by === me && L.hit ? "Fire again." : "Your shot.") : P ? "Waiting for " + G.turn + "." : G.turn + " is aiming."); if (myTurn) { go.disabled = sbSel < 0; go.textContent = sbSel < 0 ? "Tap a square to aim" : "Fire at " + cellName(sbSel); } }
    else if (over) { st.textContent = (G.res.winner === me ? "You sank the whole fleet. You win the battle." : G.res.winner + " sank the whole fleet."); party("sb" + G.rnd, G.res.winner === me); }
    if (L && sbGrid.seen !== G.rnd + "." + L.by + L.i) { sbGrid.seen = G.rnd + "." + L.by + L.i; sfx(L.sunk ? "good" : L.hit ? "turn" : "move"); if (L.hit && L.by !== me && P) buzz([60, 40, 60]);
      if (L.sunk) sbSunkPop(L.by === me ? "You sank " + sbOther(L.by) + "'s " + L.sunk + "!" : P && sbOther(L.by) === me ? L.by + " sank your " + L.sunk + "!" : L.by + " sank the " + L.sunk + "!", L.sunk, P && sbOther(L.by) === me); }
    show("s-sea");
  }
});
$("#sbShuffle").onclick = () => { myFleet = randomFleet(); sbShip = -1; render(); };
$("#sbClear").onclick = () => { myFleet.forEach(s => { s.cells = []; }); sbShip = 0; render(); };
$("#sbTurn").onclick = () => { sbHz = !sbHz; if (sbShip >= 0 && sbFrom >= 0) sbPlaceAt(sbFrom); else render(); };       // a ship lifted off the grid turns where it was
$("#sbGo").onclick = () => {
  if (G.phase === "place") { if (unplaced()) return; store.set("gn_sb", { k: room + "." + G.rnd, f: myFleet }); send({ a: "fleet", ships: myFleet }); }
  else if (sbSel >= 0) { send({ a: "fire", i: sbSel }); sbSel = -1; }
};
$("#nextRound").onclick = () => send({ a: "newround" });
