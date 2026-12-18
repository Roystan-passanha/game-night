/* Draft. Everyone builds a team from one shared pool, by taking turns (snake order) or by bidding coins.
   The judge is built in: every pick has a hidden rating, and a team loses points for each role it leaves empty. */
const BUDGET = 100, FIRST_SECS = 12, BID_SECS = 8;
let ITEMS = [], itemsKey = "", dSel = -1, dRole = "ALL", dLot = "";
const pool = () => DRAFT_POOLS[G.pool];
function items() { if (itemsKey !== G.pool) { ITEMS = draftItems(G.pool); itemsKey = G.pool; } return ITEMS; }
const teamOfP = p => G.squads[p] || [];
const slotsLeft = p => G.size - teamOfP(p).length;
const maxBid = p => slotsLeft(p) > 0 ? (G.coins[p] || 0) - (slotsLeft(p) - 1) : 0;   // keep 1 coin for every other empty slot
const allFull = () => G.players.every(p => slotsLeft(p) <= 0);
function snakeTurn() {                       // 1 2 3 3 2 1 1 2 3 ..., skipping anyone already full
  const n = G.order.length; if (allFull()) return null;
  for (let k = G.pickN; k < G.pickN + 2 * n; k++) { const round = Math.floor(k / n), i = k % n, p = G.order[round % 2 ? n - 1 - i : i]; if (slotsLeft(p) > 0) { G.pickN = k; return p; } }
  return null;
}
function nextNominator() {
  const n = G.order.length; for (let k = 1; k <= n; k++) { const p = G.order[(G.nomI + k) % n]; if (slotsLeft(p) > 0) { G.nomI = (G.nomI + k) % n; return p; } }
  return null;
}
function give(p, i, cost) { (G.squads[p] = G.squads[p] || []).push(i); G.taken[i] = p; if (G.style === "bid") { G.coins[p] -= cost; G.paid[i] = cost; } G.lastPick = { p, i, cost: cost || 0 }; }
function advance() {
  G.lot = null; G.paused = false;
  if (allFull()) return finish();
  if (G.style === "bid") { G.up = nextNominator(); G.phase = "nominate"; } else { G.pickN++; G.up = snakeTurn(); G.phase = "draft"; }
}
const votable = () => pool().kind === "build" && G.players.length >= 3;
function finish() { G.lot = null; G.up = null; if (votable()) { H.votes = {}; G.voted = []; G.phase = "vote"; } else judge(); }
function judge() {
  const it = items(), kind = pool().kind, roles = Object.keys(pool().roles), ideal = Math.min(G.size, roles.length), votes = {};
  if (kind === "build" && H.votes) Object.keys(H.votes).forEach(p => { votes[H.votes[p]] = (votes[H.votes[p]] || 0) + 1; });
  const rows = G.players.map(p => {
    const sq = teamOfP(p), quality = sq.reduce((s, i) => s + it[i].v, 0), bon = sq.map(i => draftBonus(kind, it[i])), career = bon.reduce((s, x) => s + x.b, 0), goals = bon.reduce((s, x) => s + (x.goals || 0), 0), tro = bon.reduce((s, x) => s + x.tro, 0), have = roles.filter(r => sq.some(i => it[i].r === r)), missing = roles.filter(r => !have.includes(r)).slice(0, Math.max(0, ideal - have.length));
    const pen = 6 * Math.max(0, ideal - have.length), sorted = sq.slice().sort((a, b) => it[b].v - it[a].v);
    let steal = null; if (G.style === "bid") sq.forEach(i => { const s = it[i].v - 70 - G.paid[i]; if (!steal || s > steal.s) steal = { i, s }; });
    return { p, quality, career, goals, tro, votes: votes[p] || 0, pen, missing, total: quality + career - pen, best: sorted[0], worst: sorted[sorted.length - 1], steal: steal ? steal.i : null };
  }).sort((a, b) => b.total - a.total || b.quality - a.quality);
  const top = rows[0].total, winners = rows.filter(r => r.total === top).map(r => r.p);
  rows.forEach((r, k) => { r.rank = rows.findIndex(x => x.total === r.total) + 1; });
  winners.forEach(p => G.scores[p]++);
  const topV = Math.max(0, ...rows.map(r => r.votes)), fav = topV ? rows.filter(r => r.votes === topV).map(r => r.p) : [];
  fav.forEach(p => G.scores[p]++);
  let why = "";
  if (rows.length > 1 && winners.length === 1) {
    const a = rows[0], b = rows[1], gap = a.total - b.total;
    const dq = a.quality - b.quality, dc = a.career - b.career, dp = b.pen - a.pen, big = Math.max(dq, dc, dp), sport = kind === "football" || kind === "cricket";
    why = big === dp && dp > 0 ? "It came down to balance. " + b.p + " lost " + b.pen + " points with no " + b.missing.map(r => pool().roles[r][0].toLowerCase()).join(", no ") + "."
      : big === dc && sport ? "The careers settled it. " + a.p + "'s team has " + (kind === "football" ? "about " + a.goals + " goals from its attackers and " + a.tro + " major trophies, against " + b.goals + " and " + b.tro + " for " + b.p : a.tro + " ICC titles and the bigger run and wicket totals") + "."
      : gap <= 5 ? "Only " + gap + " points in it. " + it[a.best].n + " made the difference." : a.p + " had the stronger " + pool().unit + "s from top to bottom.";
  } else if (winners.length > 1) why = "Dead level on points. The judge can't split them.";
  G.verdict = { rows, winners, why, fav, voted: !!topV }; G.phase = "verdict"; G.up = null;
}
function startDraft() {
  G.squads = {}; G.taken = {}; G.paid = {}; G.coins = {}; G.players.forEach(p => { G.squads[p] = []; G.coins[p] = BUDGET; });
  G.order = shuffle(G.players); G.pickN = 0; G.nomI = -1; G.lot = null; G.voted = []; G.verdict = null; G.lastPick = null; G.round = (G.round || 0) + 1;
  if (G.style === "bid") { G.up = nextNominator(); G.phase = "nominate"; } else { G.up = snakeTurn(); G.phase = "draft"; }
}

Room.init({
  id: "draft", title: "Draft 🏆", sub: "Build the best team from one shared pool. Take turns picking, or bid for each one. A built-in judge names the winner.",
  allowNoPhone: false, chat: true, react: true, settings: ["pool", "style", "size"],
  defaults: { pool: "football", voted: [], style: "turns", size: 5, squads: {}, taken: {}, paid: {}, coins: {}, order: [], pickN: 0, nomI: -1, up: null, lot: null, verdict: null, lastPick: null, round: 0, endAt: 0, paused: false, remaining: 0 },
  canStart() { const most = Math.floor(draftItems(G.pool).length / G.size); return need(2) || (G.players.length > most ? "This pool only has enough for " + most + " players at " + G.size + " picks each. Pick a smaller team." : null); },
  begin() { G.round = 0; startDraft(); },
  onJoin(name) { if (G.phase !== "lobby" && G.phase !== "end" && !G.squads[name]) { G.squads[name] = []; G.coins[name] = BUDGET; if (!G.order.includes(name)) G.order.push(name); } },
  timed() { return G.phase === "bid"; },
  liveNote() { return "draft " + G.round; },
  hideLive() { return G.phase === "vote"; },
  turn() { return G.phase === "draft" || G.phase === "nominate" ? G.up : null; },
  turnKey() { return G.round + "." + Object.keys(G.taken).length + G.phase; },
  turnHint() { return G.phase === "draft" ? "Pick one for your team" : "Choose who goes up for bidding"; },
  apply(a, host) {
    const it = items();
    switch (a.a) {
      case "pick": {
        if (G.phase !== "draft" || a.from !== G.up || !it[a.i] || G.taken[a.i] != null) return false;
        give(a.from, a.i, 0); advance(); break;
      }
      case "nominate": {
        if (G.phase !== "nominate" || a.from !== G.up || !it[a.i] || G.taken[a.i] != null) return false;
        const rivals = G.players.filter(p => p !== a.from && maxBid(p) >= 2);
        if (!rivals.length) { give(a.from, a.i, 1); advance(); break; }       // nobody else can bid, so it goes for 1
        G.lot = { i: a.i, bid: 1, by: a.from, n: 1 }; G.paused = false; G.endAt = Date.now() + FIRST_SECS * 1000; G.phase = "bid"; break;
      }
      case "bid": {
        if (G.phase !== "bid" || !G.lot || a.from === G.lot.by || !(a.amt > G.lot.bid) || a.amt > maxBid(a.from) || a.amt !== Math.floor(a.amt)) return false;
        G.lot.bid = a.amt; G.lot.by = a.from; G.lot.n++; G.endAt = Math.max(G.endAt, Date.now() + BID_SECS * 1000); break;
      }
      case "sold": if (host && G.phase === "bid" && G.lot) { give(G.lot.by, G.lot.i, G.lot.bid); advance(); } else return false; break;
      case "auto": {                           // host moves things on when someone has gone quiet
        if (!host || (G.phase !== "draft" && G.phase !== "nominate")) return false;
        const free = it.map((x, i) => i).filter(i => G.taken[i] == null), mineR = teamOfP(G.up).map(i => it[i].r), want = free.filter(i => !mineR.includes(it[i].r));
        give(G.up, pick(want.length ? want : free), G.style === "bid" ? 1 : 0); advance(); break;
      }
      case "vote": {
        if (G.phase !== "vote" || !G.players.includes(a.from) || a.from === a.name || !G.players.includes(a.name) || H.votes[a.from]) return false;
        H.votes[a.from] = a.name; G.voted = Object.keys(H.votes);
        if (G.players.filter(p => !(G.away || []).includes(p)).every(p => H.votes[p])) judge();
        break;
      }
      case "closevote": if (host && G.phase === "vote") judge(); else return false; break;
      case "newround": if (host && G.phase === "verdict") startDraft(); else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "bid") return;
    const left = timeLeft(), t = $("#lotTime"); t.textContent = Math.max(0, Math.ceil(left)); t.classList.toggle("low", left <= 3);
    if (isHost && left <= 0) apply({ a: "sold", from: me, id: uid() });
  },
  render() {
    const it = items(), P = pool(), roles = Object.keys(P.roles), ver = G.phase === "verdict", bid = G.style === "bid", voting = G.phase === "vote";
    $("#dPlay").style.display = ver || voting ? "none" : ""; $("#dVerdict").style.display = ver ? "" : "none"; $("#dVote").style.display = voting ? "" : "none";
    if (voting) {
      const done = G.voted.includes(me), box = $("#voteRows"); box.innerHTML = "";
      $("#voteNote").textContent = done ? "Vote sent. Waiting for the others." : "Vote for the best " + P.label.toLowerCase() + ". You can't pick your own. The room's favourite gets a bonus point.";
      G.order.forEach(p => {
        const c = el("div", "card vrow"), head = el("div", "vhead"); head.appendChild(el("b", "", p + (p === me ? " (you)" : ""))); c.appendChild(head);
        const list = el("div", "vpicks"); teamOfP(p).forEach(i => { const row = el("div", "vpick"); row.appendChild(el("span", "", it[i].n)); row.appendChild(el("small", "", P.roles[it[i].r][0])); row.appendChild(el("b", "", "")); list.appendChild(row); }); c.appendChild(list);
        if (p !== me && !done) { const b = el("button", "opt", "Vote for " + p); b.style.width = "100%"; b.style.marginTop = "10px"; b.onclick = () => send({ a: "vote", name: p }); c.appendChild(b); }
        box.appendChild(c);
      });
      const who = $("#voteWho"); who.innerHTML = ""; G.players.forEach(p => who.appendChild(el("span", "chip " + (G.voted.includes(p) ? "done" : "todo"), (G.voted.includes(p) ? "✓ " : "… ") + p)));
      $("#closeVote").style.display = isHost ? "" : "none"; return show("s-draft");
    }
    if (ver) {
      const v = G.verdict, iWon = v.winners.includes(me);
      $("#vTitle").textContent = v.winners.length > 1 ? "It's a tie: " + v.winners.join(" and ") : (iWon ? "You win the draft" : v.winners[0] + " wins the draft");
      $("#vWhy").textContent = v.why + (v.voted ? " Room's favourite: " + v.fav.join(" and ") + " (+1)." : "");
      const K = P.kind, sport = K === "football" || K === "cricket";
      const box = $("#vRows"); box.innerHTML = "";
      v.rows.forEach(r => {
        const c = el("div", "card vrow" + (v.winners.includes(r.p) ? " win" : "")), head = el("div", "vhead");
        head.appendChild(el("b", "", "#" + r.rank + " " + r.p + (r.p === me ? " (you)" : ""))); head.appendChild(el("span", "vtotal", String(r.total))); c.appendChild(head);
        c.appendChild(el("p", "sub", (K === "build" ? "Luxury " : "Quality ") + r.quality + (sport ? " · careers +" + r.career + (K === "football" ? " (about " + r.goals + " goals from attackers, " + r.tro + " trophies)" : " (" + r.tro + " ICC titles)") : "") + (v.voted ? " · " + r.votes + (r.votes === 1 ? " vote" : " votes") : "") + (r.pen ? " · no " + r.missing.map(x => P.roles[x][0].toLowerCase()).join(", no ") + " −" + r.pen : " · every role covered") + (bid ? " · " + G.coins[r.p] + " coins unspent" : "")));
        const list = el("div", "vpicks");
        teamOfP(r.p).slice().sort((a, b) => it[b].v - it[a].v).forEach(i => { const row = el("div", "vpick"); row.appendChild(el("span", "", it[i].n)); const bo = draftBonus(K, it[i]); row.appendChild(el("small", "", P.roles[it[i].r][0] + (bo.t ? " · " + bo.t : "") + (bid ? " · paid " + G.paid[i] : ""))); row.appendChild(el("b", "", it[i].v + (bo.b ? "+" + bo.b : ""))); list.appendChild(row); });
        c.appendChild(list);
        if (bid && r.steal != null) c.appendChild(el("p", "sub", "Best buy: " + it[r.steal].n + " for " + G.paid[r.steal] + "."));
        box.appendChild(c);
      });
      $("#nextRound").style.display = isHost ? "" : "none"; $("#vWait").textContent = isHost ? "" : "The host can start another draft.";
      party("dr" + G.round, iWon); return show("s-draft");
    }
    const myGo = G.up === me && (G.phase === "draft" || G.phase === "nominate"), lot = G.lot;
    $("#dTag").textContent = P.label + " · " + (bid ? "auction" : "taking turns") + " · " + G.size + " each";
    // the lot being sold
    $("#lotCard").style.display = G.phase === "bid" ? "" : "none";
    if (G.phase === "bid") {
      const x = it[lot.i], lead = lot.by === me, cap = maxBid(me), full = slotsLeft(me) <= 0;
      $("#lotName").textContent = x.n; $("#lotRole").textContent = P.roles[x.r][0];
      $("#lotBid").textContent = lot.bid; $("#lotBy").textContent = lead ? "You are winning" : lot.by + " is winning";
      $("#lotCard").classList.toggle("lead", lead);
      const row = $("#bidRow"); row.innerHTML = "";
      [1, 5, 10].forEach(inc => { const amt = lot.bid + inc, b = el("button", "opt", "Bid " + amt); b.disabled = lead || full || amt > cap; b.onclick = () => send({ a: "bid", amt }); row.appendChild(b); });
      $("#bidWhy").textContent = full ? "Your team is full." : lead ? "You hold the top bid. Wait for someone to beat it." : cap <= lot.bid ? "You can't beat this. You have " + G.coins[me] + " coins and must keep 1 for each other empty slot." : "You can bid up to " + cap + ".";
      const key = lot.i + "." + lot.n; if (dLot !== key) { if (dLot.split(".")[0] === String(lot.i) && !lead) { sfx("move"); buzz(20); } dLot = key; }
    }
    // status
    const lp = G.lastPick, st = $("#dStatus");
    st.textContent = G.phase === "bid" ? "" : (lp ? lp.p + " got " + it[lp.i].n + (bid ? " for " + lp.cost : "") + ". " : "") + (myGo ? (G.phase === "draft" ? "Your pick." : "Choose who goes up for bidding. You open at 1 coin.") : "Waiting for " + G.up + (G.phase === "draft" ? " to pick." : " to put someone up."));
    // my team
    const mine = $("#dMine"); mine.innerHTML = "";
    teamOfP(me).forEach(i => mine.appendChild(el("span", "chip done", it[i].n + " · " + P.roles[it[i].r][0])));
    for (let k = 0; k < slotsLeft(me); k++) mine.appendChild(el("span", "chip todo", "empty"));
    const need2 = roles.filter(r => !teamOfP(me).some(i => it[i].r === r));
    $("#dMineNote").textContent = (bid ? G.coins[me] + " coins left. " : "") + (slotsLeft(me) <= 0 ? "Your team is full." : need2.length && need2.length <= slotsLeft(me) ? "Still no " + need2.map(r => P.roles[r][0].toLowerCase()).join(", no ") + ". Each empty role costs 6 points." : need2.length ? "You can't cover every role now. Each empty role costs 6 points." : "Every role covered.");
    // the pool
    const tabs = $("#dTabs"); tabs.innerHTML = "";
    ["ALL"].concat(roles).forEach(r => { const b = el("button", "opt" + (dRole === r ? " on" : ""), r === "ALL" ? "All" : P.roles[r][0]); b.onclick = () => { dRole = r; render(); }; tabs.appendChild(b); });
    if (dSel >= 0 && G.taken[dSel] != null) dSel = -1;
    const list = $("#dPool"); list.innerHTML = "";
    const free = it.map((x, i) => i).filter(i => G.taken[i] == null && (dRole === "ALL" || it[i].r === dRole)).sort((a, b) => it[a].n.localeCompare(it[b].n));
    free.forEach(i => { const b = el("button", "opt dpick" + (dSel === i ? " on" : "")); b.appendChild(el("span", "", it[i].n)); b.appendChild(el("small", "", P.roles[it[i].r][0])); b.disabled = !myGo; b.onclick = () => { dSel = i; render(); }; list.appendChild(b); });
    if (!free.length) list.appendChild(el("p", "sub center", "Nothing left here. Try another tab."));
    $("#dPoolNote").textContent = Object.keys(G.taken).length + " taken, " + (it.length - Object.keys(G.taken).length) + " left. Ratings stay hidden until the verdict." + (myGo ? "" : " You can browse while you wait.");
    const go = $("#draftGo"); go.style.display = myGo ? "" : "none"; go.disabled = dSel < 0;
    go.textContent = dSel < 0 ? (G.phase === "draft" ? "Tap a " + P.unit + " to pick" : "Tap a " + P.unit + " to put up") : G.phase === "draft" ? "Draft " + it[dSel].n : "Put " + it[dSel].n + " up for bidding";
    // everyone
    const all = $("#dAll"); all.innerHTML = "";
    G.order.forEach(p => { const c = el("div", "dteam" + (p === G.up ? " up" : "")); c.appendChild(el("b", "", p + (p === me ? " (you)" : "") + (bid ? " · " + G.coins[p] + " coins" : "") + " · " + teamOfP(p).length + "/" + G.size)); c.appendChild(el("small", "", teamOfP(p).map(i => it[i].n + (bid ? " (" + G.paid[i] + ")" : "")).join(", ") || "No picks yet")); all.appendChild(c); });
    $("#dAuto").style.display = isHost && !myGo && (G.phase === "draft" || G.phase === "nominate") ? "" : "none";
    $("#dAuto").textContent = "Pick for " + G.up;
    show("s-draft");
  }
});
$("#draftGo").onclick = () => { if (dSel < 0) return; send({ a: G.phase === "draft" ? "pick" : "nominate", i: dSel }); dSel = -1; };
$("#nextRound").onclick = () => send({ a: "newround" });
twoTap($("#closeVote"), "Tap again to close voting now", () => send({ a: "closevote" }));
twoTap($("#dAuto"), "Tap again to pick at random for them", () => send({ a: "auto" }));
