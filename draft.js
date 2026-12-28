/* Draft. Everyone builds a team from one shared pool, by taking turns (snake order) or by bidding dollars in an auction.
   The judge is built in: every pick has a hidden rating, and a team loses points for each role it leaves empty. */
const BUDGET = 20, TURN_SECS = 15, SKIPS = 3;
const isKit = () => G.pool === "footballnow" || G.pool === "football", SHORT = { GK: "GK", DEF: "DEF", MID: "MID", FWD: "FWD" };
let dPop = "";
function lotPop(name, role, n) {          // each new item pops up in the middle of the screen before bidding starts
  let o = $("#lotPop"); if (!o) { o = el("div"); o.id = "lotPop"; document.body.appendChild(o); }
  o.innerHTML = ""; const c = el("div", "popcard"); c.appendChild(el("small", "", "On the block · item " + String(n).padStart(2, "0"))); if (isKit()) { const a = el("div", "popkit"); a.innerHTML = kitSvg(name, ""); c.appendChild(a); } c.appendChild(el("b", "", name)); c.appendChild(el("span", "", role + " · bids start at $1")); o.appendChild(c);
  o.classList.remove("on"); void o.offsetWidth; o.classList.add("on"); sfx("phase"); buzz(30); clearTimeout(lotPop.t); lotPop.t = setTimeout(() => o.classList.remove("on"), 1200);
}
let ITEMS = [], itemsKey = "", dSel = -1, dRole = "ALL", dLot = "", dAmt = 1;
const pool = () => DRAFT_POOLS[G.pool];
function items() { if (itemsKey !== G.pool) { ITEMS = draftItems(G.pool); itemsKey = G.pool; } return ITEMS; }
const teamOfP = p => G.squads[p] || [];
const slotsLeft = p => G.size - teamOfP(p).length;
const maxBid = p => slotsLeft(p) > 0 ? (G.coins[p] || 0) - (slotsLeft(p) - 1) : 0;   // keep $1 for every other empty slot, so every team can finish
const allFull = () => G.players.every(p => slotsLeft(p) <= 0);
function snakeTurn() {                       // 1 2 3 3 2 1 1 2 3 ..., skipping anyone already full
  const n = G.order.length; if (allFull()) return null;
  for (let k = G.pickN; k < G.pickN + 2 * n; k++) { const round = Math.floor(k / n), i = k % n, p = G.order[round % 2 ? n - 1 - i : i]; if (slotsLeft(p) > 0) { G.pickN = k; return p; } }
  return null;
}
/* auction: the game puts a random item on the block. Going round the table, each player bids higher or passes. A pass puts you out for that item. */
function nextLot() {
  G.lot = null; if (allFull()) return finish();
  H.seen = H.seen || {}; H.deck = H.deck || [];
  if (!H.deck.length) H.deck = shuffle(items().map((x, i) => i).filter(i => G.taken[i] == null));     // items nobody wanted come round again
  if (!H.deck.length) return finish();
  const i = H.deck.shift(), n = G.order.length, inn = []; G.lotN = (G.lotN || 0) + 1;
  for (let k = 0; k < n; k++) { const p = G.order[(G.lotN - 1 + k) % n]; if (maxBid(p) >= 1) inn.push(p); }
  G.lot = { i, bid: 0, by: null, in: inn, passed: [], n: G.lotN, again: !!H.seen[i] }; H.seen[i] = 1;
  G.phase = "bid"; G.up = inn[0]; settle();
}
function settle() {                              // after every bid or pass: skip anyone who can't raise, sell when one bidder is left
  const Lt = G.lot, it = items();
  for (;;) {
    if (Lt.by && Lt.in.length === 1) { give(Lt.by, Lt.i, Lt.bid); G.note = Lt.by + " got " + it[Lt.i].n + " for $" + Lt.bid + "."; return nextLot(); }
    if (!Lt.in.length) {
      if (Lt.again) { const p = G.order.filter(x => slotsLeft(x) > 0).sort((x, y) => slotsLeft(y) - slotsLeft(x) || G.coins[y] - G.coins[x])[0]; give(p, Lt.i, 1); G.note = "Nobody wanted " + it[Lt.i].n + " twice, so " + p + " takes it for $1."; }
      else G.note = "Nobody wanted " + it[Lt.i].n + ". It goes back in the pile.";
      return nextLot();
    }
    const p = G.up, k = Lt.in.indexOf(p);
    if (p === Lt.by) { G.up = Lt.in[(k + 1) % Lt.in.length]; continue; }
    if (maxBid(p) > Lt.bid) break;
    Lt.in.splice(k, 1); Lt.passed.push(p); G.up = Lt.in[k % Math.max(1, Lt.in.length)];      // can't afford to raise: out
  }
  G.paused = false; G.endAt = Date.now() + TURN_SECS * 1000;
}
function leave(p) { const Lt = G.lot, k = Lt.in.indexOf(p); Lt.in.splice(k, 1); Lt.passed.push(p); G.up = Lt.in[k % Math.max(1, Lt.in.length)]; settle(); }
function give(p, i, cost) { (G.squads[p] = G.squads[p] || []).push(i); G.taken[i] = p; if (G.style === "bid") { G.coins[p] -= cost; G.paid[i] = cost; } G.lastPick = { p, i, cost: cost || 0 }; }
function advance() {
  G.lot = null; G.paused = false;
  if (allFull()) return finish();
  G.pickN++; G.up = snakeTurn(); G.phase = "draft";
}
const votable = () => pool().kind === "build" && G.players.length >= 3;
function finish() { G.lot = null; G.up = null; if (votable()) { H.votes = {}; G.voted = []; G.phase = "vote"; } else judge(); }
function judge() {
  const it = items(), kind = pool().kind, roles = Object.keys(pool().roles), ideal = Math.min(G.size, roles.length), votes = {};
  if (kind === "build" && H.votes) Object.keys(H.votes).forEach(p => { votes[H.votes[p]] = (votes[H.votes[p]] || 0) + 1; });
  const rows = G.players.map(p => {
    const sq = teamOfP(p), quality = sq.reduce((s, i) => s + it[i].v, 0), bon = sq.map(i => draftBonus(kind, it[i])), career = bon.reduce((s, x) => s + x.b, 0), goals = bon.reduce((s, x) => s + (x.goals || 0), 0), tro = bon.reduce((s, x) => s + x.tro, 0), have = roles.filter(r => sq.some(i => it[i].r === r)), missing = roles.filter(r => !have.includes(r)).slice(0, Math.max(0, ideal - have.length));
    const pen = 6 * Math.max(0, ideal - have.length), sorted = sq.slice().sort((a, b) => it[b].v - it[a].v);
    let steal = null; if (G.style === "bid") sq.forEach(i => { const s = it[i].v - 70 - G.paid[i] * 4; if (!steal || s > steal.s) steal = { i, s }; });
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
      : gap <= 5 ? "Only " + gap + (gap === 1 ? " point" : " points") + " in it. " + it[a.best].n + " made the difference." : a.p + " had the stronger " + pool().unit + "s from top to bottom.";
  } else if (winners.length > 1) why = "Dead level on points. The judge can't split them.";
  G.verdict = { rows, winners, why, fav, voted: !!topV }; G.phase = "verdict"; G.up = null;
}
function startDraft() {
  G.squads = {}; G.taken = {}; G.paid = {}; G.coins = {}; G.skips = {}; G.players.forEach(p => { G.squads[p] = []; G.coins[p] = BUDGET; G.skips[p] = SKIPS; });
  G.order = shuffle(G.players); G.pickN = 0; G.lotN = 0; G.note = ""; H.deck = null; H.seen = {}; G.lot = null; G.voted = []; G.verdict = null; G.lastPick = null; G.round = (G.round || 0) + 1;
  if (G.style === "bid") nextLot(); else { G.up = snakeTurn(); G.phase = "draft"; }
}

Room.init({
  id: "draft", title: "Draft 🏆", sub: "Build the best team from one shared pool. Take turns picking, or bid for each one. A built-in judge names the winner.",
  allowNoPhone: false, chat: true, react: true, settings: ["pool", "style", "size"],
  defaults: { pool: "footballnow", voted: [], style: "bid", size: 5, squads: {}, taken: {}, paid: {}, coins: {}, order: [], pickN: 0, lotN: 0, note: "", skips: {}, up: null, lot: null, verdict: null, lastPick: null, round: 0, endAt: 0, paused: false, remaining: 0 },
  canStart() { const most = Math.floor(draftItems(G.pool).length / G.size); return need(2) || (G.players.length > most ? "This pool only has enough for " + most + " players at " + G.size + " picks each. Pick a smaller team." : null); },
  begin() { G.round = 0; startDraft(); },
  onJoin(name) { if (G.phase !== "lobby" && G.phase !== "end" && !G.squads[name]) { G.squads[name] = []; G.coins[name] = BUDGET; G.skips[name] = SKIPS; if (!G.order.includes(name)) G.order.push(name); } },
  timed() { return G.phase === "bid"; },
  liveNote() { return "draft " + G.round; },
  hideLive() { return G.phase === "vote"; },
  turn() { return G.phase === "draft" || G.phase === "bid" ? G.up : null; },
  turnKey() { return G.round + "." + Object.keys(G.taken).length + G.phase + (G.lot ? G.lot.n + "." + G.lot.bid + G.up : ""); },
  turnHint() { return G.phase === "draft" ? "Pick one for your team" : "Bid higher or pass"; },
  apply(a, host) {
    const it = items();
    switch (a.a) {
      case "pick": {
        if (G.phase !== "draft" || a.from !== G.up || !it[a.i] || G.taken[a.i] != null) return false;
        give(a.from, a.i, 0); advance(); break;
      }
      case "bid": {
        const Lt = G.lot; if (G.phase !== "bid" || !Lt || a.from !== G.up || a.from === Lt.by || !(a.amt > Lt.bid) || a.amt > maxBid(a.from) || a.amt !== Math.floor(a.amt)) return false;
        Lt.bid = a.amt; Lt.by = a.from; G.up = Lt.in[(Lt.in.indexOf(a.from) + 1) % Lt.in.length]; settle(); break;
      }
      case "pass": {                             // letting the top bidder have it is free; saying no to an item nobody has bid on uses one of your skips
        const Lt = G.lot; if (G.phase !== "bid" || !Lt || a.from !== G.up || a.from === Lt.by) return false;
        if (!Lt.by) { if (!(G.skips[a.from] > 0)) return false; G.skips[a.from]--; }
        leave(a.from); break;
      }
      case "timeout": {                          // too slow counts as a pass. With no skips left and no bid yet, it counts as a $1 bid instead
        const Lt = G.lot, p = G.up; if (!host || G.phase !== "bid" || !Lt) return false;
        if (!Lt.by && !(G.skips[p] > 0)) { Lt.bid = 1; Lt.by = p; G.up = Lt.in[(Lt.in.indexOf(p) + 1) % Lt.in.length]; settle(); }
        else { if (!Lt.by) G.skips[p]--; leave(p); }
        break;
      }
      case "auto": {                           // host moves things on when someone has gone quiet
        if (!host || G.phase !== "draft") return false;
        const free = it.map((x, i) => i).filter(i => G.taken[i] == null), mineR = teamOfP(G.up).map(i => it[i].r), want = free.filter(i => !mineR.includes(it[i].r));
        give(G.up, pick(want.length ? want : free), 0); advance(); break;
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
    if (isHost && left <= 0) apply({ a: "timeout", from: me, id: uid() });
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
        head.appendChild(el("b", "", "#" + r.rank + " " + r.p + (r.p === me ? " (you)" : ""))); head.appendChild(el("span", "vtotal", listNum(r.total))); c.appendChild(head);
        c.appendChild(el("p", "sub", (K === "build" ? "Luxury " : K === "stat" ? "Total " + P.stat + ": " : "Quality ") + listNum(r.quality) + (sport ? " · careers +" + r.career + (K === "football" ? " (about " + r.goals + " goals from attackers, " + r.tro + " trophies)" : " (" + r.tro + " ICC titles)") : "") + (v.voted ? " · " + r.votes + (r.votes === 1 ? " vote" : " votes") : "") + (r.pen ? " · no " + r.missing.map(x => P.roles[x][0].toLowerCase()).join(", no ") + " −" + r.pen : K === "stat" ? "" : " · every role covered") + (bid ? " · $" + G.coins[r.p] + " unspent" : "")));
        const list = el("div", "vpicks");
        teamOfP(r.p).slice().sort((a, b) => it[b].v - it[a].v).forEach(i => { const row = el("div", "vpick"); row.appendChild(el("span", "", it[i].n)); const bo = draftBonus(K, it[i]); row.appendChild(el("small", "", P.roles[it[i].r][0] + (bo.t ? " · " + bo.t : "") + (bid ? " · paid $" + G.paid[i] : ""))); row.appendChild(el("b", "", it[i].v + (bo.b ? "+" + bo.b : ""))); list.appendChild(row); });
        c.appendChild(list);
        if (bid && r.steal != null) c.appendChild(el("p", "sub", "Best buy: " + it[r.steal].n + " for $" + G.paid[r.steal] + "."));
        box.appendChild(c);
      });
      $("#nextRound").style.display = isHost ? "" : "none"; $("#vWait").textContent = isHost ? "" : "The host can start another draft.";
      party("dr" + G.round, iWon); return show("s-draft");
    }
    const myGo = G.up === me && G.phase === "draft", lot = G.lot;
    $("#dTag").textContent = P.label + " · " + (bid ? "auction, $" + BUDGET + " each" : "taking turns") + " · " + G.size + " picks";
    // the item on the block
    $("#lotCard").style.display = G.phase === "bid" ? "" : "none"; $("#dPoolWrap").style.display = bid ? "none" : "";
    if (G.phase === "bid") {
      const x = it[lot.i], lead = lot.by === me, cap = maxBid(me), full = slotsLeft(me) <= 0, mine = G.up === me, out = lot.passed.includes(me);
      $("#lotName").textContent = x.n; $("#lotArt").style.display = isKit() ? "" : "none"; if (isKit() && $("#lotArt").dataset.n !== x.n) { $("#lotArt").dataset.n = x.n; $("#lotArt").innerHTML = kitSvg(x.n, SHORT[x.r] || ""); } $("#lotRole").textContent = "On the block · item " + String(lot.n).padStart(2, "0") + " · " + P.roles[x.r][0];
      $("#lotBid").textContent = lot.bid ? "$" + lot.bid : "$0"; $("#lotBy").textContent = lot.by ? (lead ? "current bid · you" : "current bid · " + lot.by) : "no bids yet";
      $("#lotCard").classList.toggle("lead", lead); $("#lotCard").classList.toggle("mine", mine);
      const who = $("#lotWho"); who.innerHTML = "";
      G.order.forEach(p => { const st = p === lot.by ? "top bid" : lot.in.includes(p) ? (p === G.up ? "deciding" : "still in") : lot.passed.includes(p) ? "passed" : "full"; who.appendChild(el("span", "chip " + (st === "passed" || st === "full" ? "todo" : "done") + (p === G.up ? " up" : ""), p + " · " + st)); });
      if (dPop !== G.round + "." + lot.n) { dPop = G.round + "." + lot.n; lotPop(x.n, P.roles[x.r][0], lot.n); }
      const key = lot.n + "." + lot.bid; if (dLot !== key) { if (dLot.split(".")[0] === String(lot.n) && !lead) { sfx("move"); buzz(20); } dLot = key; dAmt = lot.bid + 1; }
      $("#bidBox").style.display = mine ? "" : "none";
      if (mine) {
        const left = G.skips[me] || 0, must = !lot.by && left <= 0;
        $("#bidBtn").textContent = "$" + (lot.bid + 1); $("#passBtn").disabled = must;
        $("#passBtn").textContent = lot.by ? lot.by + " can have " + (P.unit === "player" ? "him" : "it") : must ? "No skips left" : "No bid (" + left + " left)";
        const more = $("#bidMore"); more.innerHTML = "";
        for (let amt = lot.bid + 2; amt <= cap; amt++) { const b = el("button", "opt", "$" + amt); b.onclick = () => send({ a: "bid", amt }); more.appendChild(b); }
        $("#bidMoreLabel").style.display = more.children.length ? "" : "none";
      }
      $("#bidWhy").textContent = mine ? (!lot.by && (G.skips[me] || 0) <= 0 ? "You have used all " + SKIPS + " skips, so you must bid on this one. " : "") + "You have $" + G.coins[me] + " and can bid up to $" + cap + "."
        : full ? "Your team is full. You are watching." : lead ? "You hold the top bid. It is yours if the others pass." : out ? (cap <= lot.bid ? "You are out: you can't go above $" + cap + " on this one." : "You passed on this one.") : "Waiting for " + G.up + " to bid or pass.";
    }
    // status
    const lp = G.lastPick, st = $("#dStatus");
    st.textContent = bid ? (G.note || "") + (G.phase === "bid" && !G.note ? "First item. Bid in turn, or pass." : "") : (lp ? lp.p + " got " + it[lp.i].n + ". " : "") + (myGo ? "Your pick." : "Waiting for " + G.up + " to pick.");
    // my team
    const mine = $("#dMine"); mine.innerHTML = "";
    teamOfP(me).forEach(i => mine.appendChild(el("span", "chip done", it[i].n + " · " + P.roles[it[i].r][0])));
    for (let k = 0; k < slotsLeft(me); k++) mine.appendChild(el("span", "chip todo", "empty"));
    const need2 = roles.filter(r => !teamOfP(me).some(i => it[i].r === r));
    $("#dMineNote").textContent = (bid ? "$" + G.coins[me] + " left. " : "") + (slotsLeft(me) <= 0 ? "Your team is full." : need2.length && need2.length <= slotsLeft(me) ? "Still no " + need2.map(r => P.roles[r][0].toLowerCase()).join(", no ") + ". Each empty role costs 6 points." : need2.length ? "You can't cover every role now. Each empty role costs 6 points." : "Every role covered.");
    // the pool
    const tabs = $("#dTabs"); tabs.innerHTML = "";
    ["ALL"].concat(roles).forEach(r => { const b = el("button", "opt" + (dRole === r ? " on" : ""), r === "ALL" ? "All" : P.roles[r][0]); b.onclick = () => { dRole = r; render(); }; tabs.appendChild(b); });
    if (dSel >= 0 && G.taken[dSel] != null) dSel = -1;
    const list = $("#dPool"); list.innerHTML = "";
    const free = it.map((x, i) => i).filter(i => G.taken[i] == null && (dRole === "ALL" || it[i].r === dRole)).sort((a, b) => it[a].n.localeCompare(it[b].n));
    free.forEach(i => { const b = el("button", "opt dpick" + (dSel === i ? " on" : "")); b.appendChild(el("span", "", it[i].n)); b.appendChild(el("small", "", P.roles[it[i].r][0])); b.disabled = !myGo; b.onclick = () => { dSel = i; render(); }; list.appendChild(b); });
    if (!free.length) list.appendChild(el("p", "sub center", "Nothing left here. Try another tab."));
    $("#pileNote").style.display = bid ? "" : "none"; $("#pileNote").textContent = (it.length - Object.keys(G.taken).length) + " items still in the pile. Nobody knows which comes next.";
    $("#dPoolNote").textContent = Object.keys(G.taken).length + " taken, " + (it.length - Object.keys(G.taken).length) + " left. Ratings stay hidden until the verdict." + (myGo ? "" : " You can browse while you wait.");
    const go = $("#draftGo"); go.style.display = myGo ? "" : "none"; go.disabled = dSel < 0;
    go.textContent = dSel < 0 ? "Tap a " + P.unit + " to pick" : "Draft " + it[dSel].n;
    // everyone
    const all = $("#dAll"); all.innerHTML = "";
    G.order.forEach(p => { const c = el("div", "dteam" + (p === G.up ? " up" : "")); c.appendChild(el("b", "", p + (p === me ? " (you)" : "") + (bid ? " · $" + G.coins[p] + " left · " + (G.skips[p] || 0) + " skips" : "") + " · " + teamOfP(p).length + "/" + G.size)); c.appendChild(el("small", "", teamOfP(p).map(i => it[i].n + (bid ? " ($" + G.paid[i] + ")" : "")).join(", ") || "No picks yet")); all.appendChild(c); });
    $("#dAuto").style.display = isHost && !myGo && G.phase === "draft" ? "" : "none";
    $("#dAuto").textContent = "Pick for " + G.up;
    show("s-draft");
  }
});
$("#draftGo").onclick = () => { if (dSel < 0) return; send({ a: "pick", i: dSel }); dSel = -1; };
$("#bidBtn").onclick = () => { if (G.lot) send({ a: "bid", amt: G.lot.bid + 1 }); };
$("#passBtn").onclick = () => send({ a: "pass" });
$("#nextRound").onclick = () => send({ a: "newround" });
twoTap($("#closeVote"), "Tap again to close voting now", () => send({ a: "closevote" }));
twoTap($("#dAuto"), "Tap again to pick at random for them", () => send({ a: "auto" }));
