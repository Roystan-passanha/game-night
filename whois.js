/* Who Is It? Two players. Each picks a secret face from the same 24. Take turns asking a yes or no question from the list;
   the game answers honestly and flips down the faces that no longer fit. Name the other player's face to win the round.
   The faces are drawn in code from a few traits. Secrets stay on the host phone (H), so the other phone never receives yours. */
const WBOT = "Bot 🤖";
const WHO = "Aarav|b|k|s|n|g,Bella|a|y|l|u|es,Carlos|c|k|c|n|m,Dana|a|r|l|g|ge,Emeka|d|x|b|n|b,Farah|b|k|l|n|he,George|a|w|s|u|gm,Hana|a|k|s|n|s,Ivan|a|y|s|u|b,Jaya|c|k|l|n|es,Kofi|d|k|c|n|h,Lena|a|n|l|g|g,Marco|b|n|s|n|bm,Nia|d|k|c|n|eg,Omar|b|x|b|n|mg,Priya|c|n|l|n|s,Quinn|a|r|s|g|h,Rosa|b|w|c|n|eg,Sam|a|n|c|u|s,Tara|c|r|c|g|e,Umar|c|k|s|n|bh,Vera|a|w|l|u|s,Will|a|y|c|g|mh,Zoe|d|y|s|n|es"
  .split(",").map(s => { const a = s.split("|"); return { n: a[0], skin: a[1], hair: a[2], style: a[3], eyes: a[4], f: a[5] }; });
const WQ = [
  ["glasses", "Do they wear glasses?", c => c.f.includes("g")], ["hat", "Are they wearing a hat?", c => c.f.includes("h")],
  ["earr", "Do they wear earrings?", c => c.f.includes("e")], ["smile", "Do they have a big smile?", c => c.f.includes("s")],
  ["beard", "Do they have a beard?", c => c.f.includes("b")], ["moust", "Do they have a moustache?", c => c.f.includes("m")],
  ["facial", "Do they have any facial hair?", c => /[bm]/.test(c.f)],
  ["hk", "Is their hair black?", c => c.hair === "k"], ["hn", "Is their hair brown?", c => c.hair === "n"], ["hy", "Is their hair blonde?", c => c.hair === "y"],
  ["hr", "Is their hair red?", c => c.hair === "r"], ["hw", "Is their hair white?", c => c.hair === "w"], ["bald", "Are they bald?", c => c.style === "b"],
  ["long", "Do they have long hair?", c => c.style === "l"], ["curly", "Do they have curly hair?", c => c.style === "c"], ["short", "Do they have short straight hair?", c => c.style === "s"],
  ["eu", "Do they have blue eyes?", c => c.eyes === "u"], ["eg", "Do they have green eyes?", c => c.eyes === "g"], ["en", "Do they have brown eyes?", c => c.eyes === "n"]
];
const wq = id => QS().find(q => q[0] === id);
const SKIN = { a: "#f3d2b3", b: "#e0b088", c: "#b9814f", d: "#7a4e2d" }, HAIR = { k: "#1c1c22", n: "#6b4423", y: "#e8c35a", r: "#c2502a", w: "#e9e9ec", x: "#000" }, EYE = { n: "#5a3a1c", u: "#3f8fe0", g: "#3fa36b" };
const HATS = ["#c24545", "#3f6fd0", "#2f9e62", "#d08a2f", "#7a4fc0"];
function faceSvg(i) {
  const c = WHO[i], s = SKIN[c.skin], h = HAIR[c.hair], f = c.f, p = [];
  p.push('<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">');
  if (c.style === "l") p.push('<path d="M17 52 Q14 14 50 12 Q86 14 83 52 L86 100 Q72 106 68 80 L32 80 Q28 106 14 100 Z" fill="' + h + '"/>');
  if (c.style === "c") p.push('<g fill="' + h + '"><circle cx="24" cy="34" r="13"/><circle cx="38" cy="22" r="14"/><circle cx="56" cy="19" r="14"/><circle cx="72" cy="26" r="13"/><circle cx="80" cy="40" r="11"/><circle cx="19" cy="48" r="10"/></g>');
  p.push('<rect x="42" y="84" width="16" height="16" rx="6" fill="' + s + '"/><path d="M18 110 Q20 94 50 94 Q80 94 82 110 Z" fill="#2c2c34"/>');
  p.push('<ellipse cx="21" cy="57" rx="5" ry="7" fill="' + s + '"/><ellipse cx="79" cy="57" rx="5" ry="7" fill="' + s + '"/>');
  if (f.includes("e")) p.push('<circle cx="20" cy="67" r="3.2" fill="#f2c94c"/><circle cx="80" cy="67" r="3.2" fill="#f2c94c"/>');
  p.push('<ellipse cx="50" cy="56" rx="29" ry="34" fill="' + s + '"/>');
  if (c.style === "s") p.push('<path d="M21 50 Q18 18 50 17 Q82 18 79 50 Q74 32 60 31 Q40 30 30 34 Q24 38 21 50 Z" fill="' + h + '"/>');
  if (c.style === "l") p.push('<path d="M21 52 Q20 20 50 19 Q80 20 79 52 Q72 34 50 33 Q28 34 21 52 Z" fill="' + h + '"/>');
  if (c.style === "c") p.push('<path d="M22 46 Q26 26 50 26 Q74 26 78 46 Q66 34 50 35 Q34 34 22 46 Z" fill="' + h + '"/>');
  if (c.style === "b") p.push('<path d="M34 28 Q50 20 66 28" stroke="#fff" stroke-opacity=".35" stroke-width="3" fill="none" stroke-linecap="round"/>');
  if (f.includes("b")) p.push('<path d="M23 62 Q26 94 50 94 Q74 94 77 62 Q70 76 60 74 Q50 71 40 74 Q30 76 23 62 Z" fill="' + (c.style === "b" ? "#3a2a1e" : h) + '"/>');
  p.push('<ellipse cx="39" cy="55" rx="5" ry="5.5" fill="#fff"/><ellipse cx="61" cy="55" rx="5" ry="5.5" fill="#fff"/><circle cx="39" cy="56" r="3" fill="' + EYE[c.eyes] + '"/><circle cx="61" cy="56" r="3" fill="' + EYE[c.eyes] + '"/><circle cx="39" cy="56" r="1.3" fill="#111"/><circle cx="61" cy="56" r="1.3" fill="#111"/>');
  p.push('<path d="M32 46 Q39 42 45 46 M55 46 Q61 42 68 46" stroke="' + (c.style === "b" ? "#3a2a1e" : c.hair === "w" || c.hair === "y" ? "#8a7a55" : h) + '" stroke-width="2.4" fill="none" stroke-linecap="round"/>');
  p.push('<path d="M50 58 Q47 66 50 68 Q53 68 53 66" stroke="#000" stroke-opacity=".28" stroke-width="1.8" fill="none" stroke-linecap="round"/>');
  if (f.includes("s")) p.push('<path d="M38 73 Q50 87 62 73 Z" fill="#fff" stroke="#7a2b2b" stroke-width="1.6" stroke-linejoin="round"/>'); else p.push('<path d="M41 76 Q50 81 59 76" stroke="#7a2b2b" stroke-width="2.4" fill="none" stroke-linecap="round"/>');
  if (f.includes("m")) p.push('<path d="M36 72 Q43 65 50 70 Q57 65 64 72 Q57 75 50 72 Q43 75 36 72 Z" fill="' + (c.style === "b" ? "#3a2a1e" : h) + '"/>');
  if (f.includes("g")) p.push('<g fill="rgba(255,255,255,.18)" stroke="#16161a" stroke-width="2.6"><rect x="29" y="47" width="19" height="16" rx="6"/><rect x="52" y="47" width="19" height="16" rx="6"/><path d="M48 54 H52 M29 53 L21 50 M71 53 L79 50" fill="none"/></g>');
  if (f.includes("h")) { const hc = HATS[i % HATS.length]; p.push('<path d="M20 34 Q22 6 50 6 Q78 6 80 34 Z" fill="' + hc + '"/><rect x="12" y="31" width="76" height="8" rx="4" fill="' + hc + '"/><rect x="20" y="27" width="60" height="5" fill="rgba(0,0,0,.25)"/>'); }
  p.push("</svg>"); return p.join("");
}

/* famous people decks: no photos, just names, and questions about public facts. Flags are letters, listed under each deck. */
function people(str) { return str.split(",").map(x => { const a = x.split("|"); return { n: a[0], f: a[1] || "" }; }); }
const has = ch => c => c.f.includes(ch);
const DECKS = {
  faces: { label: "Cartoon faces", people: WHO, q: WQ, art: true },
  football: { label: "Footballers",      // F M D G position, r retired, w World Cup winner, b Ballon d'Or, S South America, E Europe, m Real Madrid, c Barcelona, u Man United, p played in the Premier League
    people: people("Lionel Messi|FSwbc,Cristiano Ronaldo|FEbmup,Kylian Mbappe|FEwm,Erling Haaland|FEp,Neymar|FSc,Mohamed Salah|Fp,Harry Kane|FEp2,Vinicius Junior|FSm,Pele|FSwr,Zinedine Zidane|MEwbmr,Ronaldinho|MSwbcr,Luka Modric|MEbmp,Kevin De Bruyne|MEp,Jude Bellingham|MEm2,Andres Iniesta|MEwcr,Kaka|MSwbmr,David Beckham|MEmupr2,Sergio Ramos|DEwm,Virgil van Dijk|DEp,Paolo Maldini|DEr,Roberto Carlos|DSwmr,Gianluigi Buffon|GEwr,Iker Casillas|GEwmr,Manuel Neuer|GEw"),
    q: [["F", "Is this player a forward?", has("F")], ["M", "Is this player a midfielder?", has("M")], ["D", "Is this player a defender?", has("D")], ["G", "Is this player a goalkeeper?", has("G")], ["r", "Has this player retired?", has("r")], ["w", "Has this player won the World Cup?", has("w")], ["b", "Has this player won the Ballon d'Or?", has("b")], ["S", "Is this player from South America?", has("S")], ["E", "Is this player from Europe?", has("E")], ["m", "Has this player played for Real Madrid?", has("m")], ["c", "Has this player played for Barcelona?", has("c")], ["u", "Has this player played for Manchester United?", has("u")], ["p", "Has this player played in the Premier League?", has("p")], ["2", "Is this player English?", has("2")]] },
  cricket: { label: "Cricketers",        // B batter, O bowler, A all-rounder, K keeper, I India, U Australia, E England, P Pakistan, W West Indies, r retired, c captained, w won the 50-over World Cup, s spinner, f fast bowler
    people: people("Sachin Tendulkar|BIwrc,Virat Kohli|BIwc,Rohit Sharma|BIc,MS Dhoni|KIwcr,Rahul Dravid|BIcr,Kapil Dev|AIwcr,Jasprit Bumrah|OIf,Ravindra Jadeja|AIs,Ricky Ponting|BUwcr,Shane Warne|OUswr,Glenn McGrath|OUfwr,Adam Gilchrist|KUwr,Pat Cummins|OUfwc,Brian Lara|BWcr,Vivian Richards|BWwcr,Wasim Akram|OPfwcr,Imran Khan|APwcr,Babar Azam|BPc,Jacques Kallis|Ar,AB de Villiers|Bcr,Ben Stokes|AEwc,Joe Root|BEwc,Muttiah Muralitharan|Oswr,Kumar Sangakkara|Kcr"),
    q: [["B", "Is this player mainly a batter?", has("B")], ["O", "Is this player mainly a bowler?", has("O")], ["A", "Is this player an all-rounder?", has("A")], ["K", "Is this player a wicketkeeper?", has("K")], ["I", "Is this player Indian?", has("I")], ["U", "Is this player Australian?", has("U")], ["E", "Is this player English?", has("E")], ["P", "Is this player from Pakistan?", has("P")], ["W", "Is this player from the West Indies?", has("W")], ["r", "Has this player retired from international cricket?", has("r")], ["c", "Has this player captained their country?", has("c")], ["w", "Has this player won the 50-over World Cup?", has("w")], ["s", "Is this player a spinner?", has("s")], ["f", "Is this player a fast bowler?", has("f")]] },
  singers: { label: "Singers",           // f woman, I India, A USA, U Britain, C Canada, h Bollywood playback, r rapper, d no longer alive, b known from a band, e famous before 2000, o one-word name
    people: people("Arijit Singh|Ih,Shreya Ghoshal|fIh,Lata Mangeshkar|fIhde,Kishore Kumar|Ihde,Sonu Nigam|Ihe,Badshah|Iro,Diljit Dosanjh|I,Asha Bhosle|fIhe,Taylor Swift|fA,Beyonce|fAoe,Michael Jackson|Ade,Eminem|Aroe,Bruno Mars|A,Adele|fUo,Ed Sheeran|U,Freddie Mercury|Ubde,Dua Lipa|fU,Harry Styles|Ub,Justin Bieber|C,Drake|Cro,Celine Dion|fCe,Shakira|foe,Rihanna|fo,Bob Marley|de"),
    q: [["f", "Is this singer a woman?", has("f")], ["I", "Is this singer Indian?", has("I")], ["A", "Is this singer American?", has("A")], ["U", "Is this singer British?", has("U")], ["C", "Is this singer Canadian?", has("C")], ["h", "Is this a Bollywood playback singer?", has("h")], ["r", "Is this singer a rapper?", has("r")], ["d", "Has this singer passed away?", has("d")], ["b", "Did this singer become famous in a band?", has("b")], ["e", "Was this singer famous before 2000?", has("e")], ["o", "Does this singer go by a one-word name?", has("o")]] },
  actors: { label: "Actors",             // f woman, I India, A USA, U Britain, m Marvel film, o acting Oscar, d no longer alive, e famous before 2000, a born before 1960, y born after 1990, w Miss World, x former pro wrestler
    people: people("Shah Rukh Khan|Ie,Amitabh Bachchan|Iea,Deepika Padukone|fI,Alia Bhatt|fIy,Priyanka Chopra|fIw,Aishwarya Rai|fIwe,Sridevi|fIed,Ranbir Kapoor|I,Irrfan Khan|Id,Leonardo DiCaprio|Aoe,Tom Cruise|Ae,Robert Downey Jr|Amoe,Scarlett Johansson|fAm,Chris Hemsworth|m,Dwayne Johnson|Ax,Tom Hanks|Aoea,Meryl Streep|fAoea,Jennifer Lawrence|fAo,Angelina Jolie|fAoe,Zendaya|fAmy,Emma Watson|fU,Daniel Craig|U,Benedict Cumberbatch|Um,Tom Holland|Umy"),
    q: [["f", "Is this actor a woman?", has("f")], ["I", "Is this actor Indian?", has("I")], ["A", "Is this actor American?", has("A")], ["U", "Is this actor British?", has("U")], ["m", "Has this actor been in a Marvel film?", has("m")], ["o", "Has this actor won an Oscar for acting?", has("o")], ["d", "Has this actor passed away?", has("d")], ["e", "Was this actor famous before 2000?", has("e")], ["a", "Was this actor born before 1960?", has("a")], ["y", "Was this actor born after 1990?", has("y")], ["w", "Did this actor win Miss World?", has("w")], ["x", "Was this actor a pro wrestler first?", has("x")]] }
};
const D = () => DECKS[G.deck] || DECKS.faces, PPL = () => D().people, QS = () => D().q;
const CARD_COL = ["#3f6fd0", "#2f9e62", "#c24545", "#d08a2f", "#7a4fc0", "#2a9aa8"];
function cardArt(i) {                             // a drawn face for the cartoon deck, initials on a colour for real people
  if (D().art) return faceSvg(i);
  if (G.deck === "football") return kitSvg(PPL()[i].n, PPL()[i].n.split(/[\s.]+/).filter(Boolean).map(x => x[0]).slice(0, 2).join("").toUpperCase());
  const n = PPL()[i].n, ini = n.split(/[\s.]+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
  return '<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect x="8" y="10" width="84" height="90" rx="18" fill="' + CARD_COL[i % CARD_COL.length] + '"/><text x="50" y="68" text-anchor="middle" font-family="Inter Tight,Inter,sans-serif" font-size="36" font-weight="600" fill="#fff">' + ini + "</text></svg>";
}

let mySecret = -1, secretFor = "", whoTab = "ask", whoSel = -1;
const other = p => G.vs[0] === p ? G.vs[1] : G.vs[0];
const playing = () => G.vs.includes(me);
const fits = (i, by) => !(G.down[by] || []).includes(i);
function whoStart() {
  G.rnd = (G.rnd || 0) + 1; H.secret = {}; G.ready = []; G.log = []; G.down = {}; G.vs.forEach(p => G.down[p] = []); G.res = null; G.asked = {}; G.vs.forEach(p => G.asked[p] = []);
  if (G.vs.includes(WBOT)) { H.secret[WBOT] = Math.floor(Math.random() * PPL().length); G.ready = [WBOT]; }
  G.turn = G.vs[(G.rnd - 1) % 2]; G.phase = "pick"; G.botAt = 0;
}
function whoEnd(winner, how) {
  G.wins[winner]++; if (G.scores[winner] != null) G.scores[winner]++;
  G.res = { winner, how, secret: Object.assign({}, H.secret) }; G.phase = G.wins[winner] >= G.target ? "end" : "result";
}
function whoAsk(by, id) {
  const q = wq(id), sec = PPL()[H.secret[other(by)]], yes = !!q[2](sec);
  G.asked[by].push(id); G.log.push({ by, q: id, yes });
  PPL().forEach((c, i) => { if (!!q[2](c) !== yes && !G.down[by].includes(i)) G.down[by].push(i); });
  G.turn = other(by); G.botAt = Date.now() + 1600;
}
function whoGuess(by, i) {
  const right = H.secret[other(by)] === i; G.log.push({ by, guess: i, yes: right });
  whoEnd(right ? by : other(by), right ? by + " named " + PPL()[i].n + " and was right." : by + " guessed " + PPL()[i].n + ", which was wrong.");
}
function whoBot() {                              // the bot asks whatever splits its remaining faces closest to half
  const left = PPL().map((c, i) => i).filter(i => fits(i, WBOT));
  if (left.length <= 1) return whoGuess(WBOT, left.length ? left[0] : 0);
  let best = null; QS().forEach(q => { if (G.asked[WBOT].includes(q[0])) return; const y = left.filter(i => q[2](PPL()[i])).length; if (!y || y === left.length) return; const d = Math.abs(y - left.length / 2); if (!best || d < best.d) best = { id: q[0], d }; });
  if (!best) return whoGuess(WBOT, pick(left));
  whoAsk(WBOT, best.id);
}

Room.init({
  id: "whois", title: "Who Is It? 🕵️", sub: "Pick a secret face. Take turns asking yes or no questions, and name the other player's face before they name yours.",
  allowNoPhone: false, chat: true, react: true, settings: ["deck", "mode", "target", "opp"],
  defaults: { deck: "faces", mode: new URLSearchParams(location.search).get("solo") ? "bot" : "friend", target: 3, opp: null, vs: [], wins: {}, rnd: 0, ready: [], log: [], down: {}, asked: {}, turn: null, res: null, botAt: 0 },
  canStart() { return G.mode === "bot" ? null : need(2); },
  begin() {
    const o = G.mode === "bot" ? WBOT : (G.players.includes(G.opp) && G.opp !== G.host ? G.opp : G.players.find(p => p !== G.host));
    G.vs = [G.host, o]; G.wins = {}; G.vs.forEach(p => G.wins[p] = 0); G.rnd = 0; whoStart();
  },
  lobby() {
    const oc = $("#oppCard"), others = G.players.filter(p => p !== G.host); oc.style.display = G.mode === "friend" && others.length > 1 ? "" : "none";
    const row = $("#oppRow"); row.innerHTML = ""; const cur = others.includes(G.opp) ? G.opp : others[0];
    others.forEach(p => { const b = el("button", "opt" + (p === cur ? " on" : ""), p); b.disabled = !isHost; b.onclick = () => send({ a: "set", k: "opp", v: p }); row.appendChild(b); });
  },
  standings() { return G.vs.length ? G.vs.map(p => [p, G.wins[p] || 0]).sort((a, b) => b[1] - a[1]) : playerStandings(); },
  liveNote() { return "round " + G.rnd + " · first to " + G.target; },
  turn() { return G.phase === "play" ? G.turn : null; },
  turnKey() { return G.rnd + "." + G.log.length; },
  turnHint() { return "Ask a question or name who it is"; },
  apply(a, host) {
    switch (a.a) {
      case "secret": if (G.phase !== "pick" || !G.vs.includes(a.from) || G.ready.includes(a.from) || !(a.i >= 0 && a.i < PPL().length)) return false;
        H.secret[a.from] = a.i; G.ready.push(a.from); if (G.ready.length >= 2) { G.phase = "play"; G.botAt = Date.now() + 1600; } break;
      case "ask": if (G.phase !== "play" || a.from !== G.turn || !wq(a.q) || G.asked[a.from].includes(a.q)) return false; whoAsk(a.from, a.q); break;
      case "guess": if (G.phase !== "play" || a.from !== G.turn || !(a.i >= 0 && a.i < PPL().length)) return false; whoGuess(a.from, a.i); break;
      case "botgo": if (!host || G.phase !== "play" || G.turn !== WBOT) return false; whoBot(); break;
      case "newround": if ((host || G.vs.includes(a.from)) && G.phase === "result") whoStart(); else return false; break;
      default: return false;
    }
  },
  tick() { if (isHost && G.phase === "play" && G.turn === WBOT && Date.now() > (G.botAt || 0)) apply({ a: "botgo", from: me, id: uid() }); },
  render() {
    const key = room + "." + G.rnd; if (secretFor !== key) { secretFor = key; const sv = store.get("gn_who", null); mySecret = sv && sv.k === key ? sv.i : -1; whoTab = "ask"; whoSel = -1; }
    const P = playing(), opp = P ? other(me) : null, ph = G.phase, grid = $("#whoGrid"); grid.innerHTML = "";
    $("#whoScore").textContent = G.vs.map(p => p + " " + (G.wins[p] || 0)).join("  ·  ") + "  ·  first to " + G.target;
    const myTurn = ph === "play" && G.turn === me, picking = ph === "pick" && P && !G.ready.includes(me), guessing = myTurn && whoTab === "guess", view = P ? me : G.vs[0];
    PPL().forEach((c, i) => {
      const down = ph !== "pick" && !fits(i, view), b = el("button", "who" + (down ? " down" : "") + (i === mySecret && P ? " mine" : "") + (whoSel === i ? " on" : ""));
      b.innerHTML = cardArt(i); b.appendChild(el("span", "", c.n)); b.classList.toggle("txt", !D().art); b.setAttribute("aria-label", c.n + (down ? ", ruled out" : ""));
      b.disabled = !(picking || guessing); b.onclick = () => { whoSel = i; render(); }; grid.appendChild(b);
    });
    // my secret, shown small
    $("#whoMine").style.display = P && mySecret >= 0 && ph !== "pick" ? "" : "none";
    if (P && mySecret >= 0) { $("#whoMineFace").innerHTML = cardArt(mySecret); $("#whoMineName").textContent = "You are " + PPL()[mySecret].n + ". Keep it to yourself."; }
    const left = PPL().filter((c, i) => fits(i, view)).length, st = $("#whoStatus"), go = $("#whoGo");
    $("#whoAskBox").style.display = myTurn ? "" : "none"; $("#whoRes").style.display = ph === "result" ? "" : "none"; go.style.display = "none";
    if (ph === "pick") {
      st.textContent = !P ? "The players are choosing their secret faces." : picking ? "Tap who you want to be. " + opp + " will try to work out who it is." : "Waiting for " + opp + " to choose.";
      if (picking) { go.style.display = ""; go.disabled = whoSel < 0; go.textContent = whoSel < 0 ? "Tap a face to choose it" : "Be " + PPL()[whoSel].n; }
    } else if (ph === "play") {
      const last = G.log[G.log.length - 1], lt = last && last.q ? last.by + " asked: " + wq(last.q)[1] + " " + (last.yes ? "Yes." : "No.") + " " : "";
      st.textContent = lt + (myTurn ? left + " still fit. Your turn." : P ? "Waiting for " + G.turn + "." : G.turn + " is thinking.");
      if (myTurn) {
        $("#tabAsk").classList.toggle("on", whoTab === "ask"); $("#tabGuess").classList.toggle("on", whoTab === "guess");
        const ql = $("#whoQs"); ql.innerHTML = ""; ql.style.display = whoTab === "ask" ? "" : "none";
        if (whoTab === "ask") QS().forEach(q => { if (G.asked[me].includes(q[0])) return; const y = PPL().filter((c, i) => fits(i, me) && q[2](c)).length; if (!y || y === left) return; const b = el("button", "opt whoq", q[1]); b.onclick = () => send({ a: "ask", q: q[0] }); ql.appendChild(b); });
        if (whoTab === "ask" && !ql.children.length) ql.appendChild(el("p", "sub", "No question can narrow it further. Name their face."));
        $("#whoGuessNote").style.display = whoTab === "guess" ? "" : "none";
        if (whoTab === "guess") { go.style.display = ""; go.disabled = whoSel < 0; go.textContent = whoSel < 0 ? "Tap the face you think it is" : "It is " + PPL()[whoSel].n; }
      }
    } else if (ph === "result") {
      const r = G.res; st.textContent = "";
      $("#whoResTitle").textContent = r.winner === me ? "You win the round" : r.winner + " wins the round"; $("#whoResSub").textContent = r.how;
      const box = $("#whoReveal"); box.innerHTML = ""; G.vs.forEach(p => { const d = el("div", "whorev"); d.innerHTML = cardArt(r.secret[p]); d.appendChild(el("span", "", p + " was " + PPL()[r.secret[p]].n)); box.appendChild(d); });
      $("#nextRound").style.display = P || isHost ? "" : "none"; party("who" + G.rnd, r.winner === me);
    }
    // what has been asked so far
    const lg = $("#whoLog"); lg.innerHTML = "";
    G.log.slice().reverse().forEach(e => lg.appendChild(el("div", "wholog" + (e.by === me ? " me" : ""), e.q ? e.by + ": " + wq(e.q)[1] + " " + (e.yes ? "Yes" : "No") : e.by + " guessed " + PPL()[e.guess].n)));
    $("#whoLogLabel").style.display = G.log.length ? "" : "none";
    show("s-who");
  }
});
$("#tabAsk").onclick = () => { whoTab = "ask"; whoSel = -1; render(); };
$("#tabGuess").onclick = () => { whoTab = "guess"; render(); };
$("#whoGo").onclick = () => {
  if (whoSel < 0) return;
  if (G.phase === "pick") { mySecret = whoSel; store.set("gn_who", { k: room + "." + G.rnd, i: whoSel }); send({ a: "secret", i: whoSel }); }
  else send({ a: "guess", i: whoSel });
  whoSel = -1; render();
};
$("#nextRound").onclick = () => send({ a: "newround" });
