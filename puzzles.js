/* Puzzles: word guess, sudoku, sliding tiles and memory match, in one room game.
   Word, sudoku and tiles are a race: everyone gets the same puzzle on their own phone. Memory match is turn by turn on one shared board. */
const PZ_WORDS = "about,above,actor,adult,after,again,agree,ahead,alarm,album,alive,allow,alone,angry,apple,arena,argue,arise,aside,audio,avoid,awake,award,bacon,badge,baker,basic,beach,beard,begin,being,below,bench,berry,birth,black,blade,blame,blank,blind,block,blood,board,boost,brain,brand,brave,bread,break,brick,bride,brief,bring,broad,brown,brush,build,buyer,cabin,cable,camel,candy,carry,catch,cause,chain,chair,chalk,charm,chase,cheap,check,cheek,chest,chief,child,chili,clean,clear,clerk,click,climb,clock,close,cloud,coach,coast,color,couch,count,court,cover,crack,craft,crane,crazy,cream,crime,cross,crowd,crown,curry,curve,cycle,daily,dance,dealt,death,delay,depth,diary,dirty,doubt,dozen,draft,drama,dream,dress,drink,drive,eager,eagle,early,earth,eight,elbow,empty,enemy,enjoy,enter,equal,error,event,every,exact,exist,extra,faith,false,fancy,fault,feast,fence,fever,field,fifth,fight,final,first,flame,flash,fleet,floor,flour,fluid,focus,force,forth,frame,fresh,front,fruit,funny,giant,given,glass,globe,glory,grace,grade,grain,grand,grant,grape,grass,great,green,group,guard,guess,guest,guide,habit,happy,heart,heavy,hello,honey,horse,hotel,house,human,humor,ideal,image,index,inner,input,issue,jeans,jelly,jewel,joint,judge,juice,knife,knock,label,large,laser,later,laugh,layer,learn,least,leave,legal,lemon,level,light,limit,local,lucky,lunch,magic,major,maker,mango,march,match,maybe,mayor,medal,metal,might,minor,model,money,month,motor,mount,mouse,mouth,movie,music,naked,nerve,never,night,noise,north,novel,nurse,ocean,offer,often,onion,order,other,outer,owner,paint,panel,party,pasta,peace,pearl,phone,photo,piano,piece,pilot,pitch,pizza,place,plain,plane,plant,plate,point,pound,power,press,price,pride,prize,proof,proud,queen,quick,quiet,radio,raise,range,rapid,reach,ready,right,river,robot,rough,round,route,royal,rugby,salad,sauce,scale,scene,score,sense,serve,seven,shade,shake,shape,share,sharp,sheep,sheet,shelf,shell,shift,shine,shirt,shock,shoot,short,sight,skill,sleep,slice,small,smart,smile,smoke,snake,solid,sound,south,space,spare,speak,speed,spice,spoon,sport,staff,stage,stand,start,steam,steel,stick,still,stone,store,storm,story,study,style,sugar,sunny,super,sweet,table,taste,teach,thank,theme,thick,thing,think,third,three,throw,tiger,tight,tired,title,today,total,touch,tough,tower,track,trade,train,treat,trend,trial,truck,trust,truth,twice,uncle,under,union,until,upper,urban,usual,value,video,visit,voice,waste,watch,water,wheel,where,which,white,whole,woman,world,worry,worth,write,wrong,young,youth".split(",");
const PZ_EMOJI = ["🍕", "🚀", "🎸", "🐘", "🌈", "⚽", "🍩", "🦊", "🌵", "🎲", "🦋", "🍉", "👑", "🐙", "🔥", "🎈"];
const KINDS = { word: "Word guess", sudoku: "Sudoku", slide: "Sliding tiles", match: "Memory match" };
const RACE = k => k !== "match";
let L = null, Lid = null, pzSel = -1;

/* ---------- making puzzles (host) ---------- */
function sudokuCount(g, cap) {           // number of solutions, stopping at cap
  let best = -1, opts = null;
  for (let i = 0; i < 81; i++) {
    if (g[i]) continue;
    const r = (i / 9) | 0, c = i % 9, br = r - r % 3, bc = c - c % 3; let mask = 0;
    for (let k = 0; k < 9; k++) mask |= (1 << g[r * 9 + k]) | (1 << g[k * 9 + c]) | (1 << g[(br + ((k / 3) | 0)) * 9 + bc + k % 3]);
    const cand = []; for (let d = 1; d <= 9; d++) if (!(mask & (1 << d))) cand.push(d);
    if (!cand.length) return 0;
    if (!opts || cand.length < opts.length) { best = i; opts = cand; if (cand.length === 1) break; }
  }
  if (best < 0) return 1;
  let n = 0;
  for (const d of opts) { g[best] = d; n += sudokuCount(g, cap - n); g[best] = 0; if (n >= cap) break; }
  return n;
}
function makeSudoku(level) {
  const sh = a => shuffle(a), bands = sh([0, 1, 2]), stacks = sh([0, 1, 2]), dig = sh([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const rows = [].concat(...bands.map(b => sh([0, 1, 2]).map(r => b * 3 + r))), cols = [].concat(...stacks.map(b => sh([0, 1, 2]).map(c => b * 3 + c)));
  const sol = []; for (let r = 0; r < 9; r++) for (let c = 0; c < 9; c++) sol.push(dig[(3 * (rows[r] % 3) + ((rows[r] / 3) | 0) + cols[c]) % 9]);
  const g = sol.slice(), target = level === "easy" ? 38 : level === "hard" ? 52 : 46; let gone = 0;
  for (const i of shuffle([...Array(81).keys()])) {
    if (gone >= target) break;
    const keep = g[i]; g[i] = 0;
    if (sudokuCount(g, 2) !== 1) g[i] = keep; else gone++;
  }
  return { g: g.join(""), s: sol.join("") };
}
function makeSlide(level) {
  const n = level === "easy" ? 3 : level === "hard" ? 5 : 4, t = [...Array(n * n - 1).keys()].map(i => i + 1).concat(0); let b = n * n - 1, last = -1;
  for (let k = 0; k < n * n * 40; k++) {          // shuffle by real moves, so it can always be solved
    const r = (b / n) | 0, c = b % n, opts = [];
    if (r > 0) opts.push(b - n); if (r < n - 1) opts.push(b + n); if (c > 0) opts.push(b - 1); if (c < n - 1) opts.push(b + 1);
    const to = pick(opts.filter(o => o !== last)); t[b] = t[to]; t[to] = 0; last = b; b = to;
  }
  return { n, t };
}
function newPuzzle() {
  H.usedPz = H.usedPz || [];
  const k = G.kind;
  if (k === "word") { let fresh = PZ_WORDS.filter(w => !H.usedPz.includes(w)); if (!fresh.length) { H.usedPz = []; fresh = PZ_WORDS; } const w = pick(fresh); H.usedPz.push(w); G.pz = { w }; }
  else if (k === "sudoku") G.pz = makeSudoku(G.level);
  else if (k === "slide") G.pz = makeSlide(G.level);
  else { const pairs = G.level === "easy" ? 6 : G.level === "hard" ? 10 : 8, set = shuffle(PZ_EMOJI).slice(0, pairs); G.pz = { cards: shuffle(set.concat(set)), found: {}, flips: [], turn: 0, moves: 0, order: shuffle(G.players), holdAt: 0 }; }
  G.pzId = uid(); G.prog = {}; G.rank = 0; G.startAt = Date.now(); G.round = (G.round || 0) + 1; G.phase = "play";
}
const active = () => G.players.filter(p => !(G.away || []).includes(p));
function checkOver() {
  if (RACE(G.kind)) { if (active().every(p => G.prog[p] && G.prog[p].done)) G.phase = "over"; }
  else if (Object.keys(G.pz.found).length >= G.pz.cards.length) G.phase = "over";
}

/* ---------- playing (each phone) ---------- */
function fresh() {
  const k = G.kind;
  return k === "word" ? { guesses: [], cur: "" } : k === "sudoku" ? { cells: G.pz.g.split("").map(Number) } : k === "slide" ? { t: G.pz.t.slice(), moves: 0 } : {};
}
function useLocal() {
  if (Lid === G.pzId) return;
  Lid = G.pzId; pzSel = -1; const saved = store.get("gn_pz", null);
  L = saved && saved.id === G.pzId ? saved.L : fresh();
}
function keep() { store.set("gn_pz", { id: G.pzId, L }); }
function report(extra) { send(Object.assign({ a: "prog" }, extra)); }
const mine = () => (G.prog && G.prog[me]) || {};
function wordScore(guess, word) {
  const res = Array(5).fill("x"), left = {};
  for (let i = 0; i < 5; i++) { if (guess[i] === word[i]) res[i] = "g"; else left[word[i]] = (left[word[i]] || 0) + 1; }
  for (let i = 0; i < 5; i++) if (res[i] !== "g" && left[guess[i]]) { res[i] = "y"; left[guess[i]]--; }
  return res;
}
function wordKey(k) {
  if (!G || G.phase !== "play" || G.kind !== "word" || mine().done) return;
  if (k === "enter") {
    if (L.cur.length < 5) return toast("Type all 5 letters first");
    const g = L.cur; L.guesses.push(g); L.cur = ""; keep();
    const ok = g === G.pz.w, out = !ok && L.guesses.length >= 6;
    beep(ok ? 880 : 420, 0.08, 0.15);
    report({ n: L.guesses.length, done: ok || out, ok });
  } else if (k === "back") L.cur = L.cur.slice(0, -1);
  else if (/^[a-z]$/.test(k) && L.cur.length < 5) L.cur += k;
  paintPuzzle();
}
function sudokuSet(d) {
  if (pzSel < 0 || +G.pz.g[pzSel] || mine().done) return;
  L.cells[pzSel] = d; keep();
  const blanks = [...G.pz.g].filter(ch => ch === "0").length, right = L.cells.filter((v, i) => G.pz.g[i] === "0" && v === +G.pz.s[i]).length;
  const done = L.cells.join("") === G.pz.s, pct = Math.round(right / blanks * 100);
  if (done || Math.floor(pct / 10) !== Math.floor((L.pct || 0) / 10)) report({ pct, done, ok: done });
  L.pct = pct; paintPuzzle();
}
function slideTap(i) {
  if (mine().done) return;
  const n = G.pz.n, t = L.t, b = t.indexOf(0), near = (Math.abs(((i / n) | 0) - ((b / n) | 0)) + Math.abs(i % n - b % n)) === 1;
  if (!near) return;
  t[b] = t[i]; t[i] = 0; L.moves++; keep(); beep(600, 0.03, 0.08);
  const done = t.every((v, k) => v === (k === n * n - 1 ? 0 : k + 1));
  if (done || L.moves % 10 === 0) report({ n: L.moves, done, ok: done });
  paintPuzzle();
}
const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

function paintPuzzle() {
  const k = G.kind, over = G.phase === "over", p = mine(), box = $("#pzBox"); box.innerHTML = ""; box.className = "pz-" + k;
  $("#pzTitle").textContent = KINDS[k] + (k === "word" ? "" : " · " + G.level);
  if (k === "word") {
    const grid = el("div", "wgrid");
    for (let r = 0; r < 6; r++) {
      const g = L.guesses[r], sc = g ? wordScore(g, G.pz.w) : null, txt = g || (r === L.guesses.length && !p.done ? L.cur : "");
      for (let c = 0; c < 5; c++) grid.appendChild(el("div", "wt" + (sc ? " " + sc[c] : txt[c] ? " typed" : ""), (txt[c] || "").toUpperCase()));
    }
    box.appendChild(grid);
    const best = {}; L.guesses.forEach(g => wordScore(g, G.pz.w).forEach((s, i) => { const ch = g[i]; if (s === "g" || (s === "y" && best[ch] !== "g") || (!best[ch])) best[ch] = s; }));
    const kb = el("div", "kb");
    ["qwertyuiop", "asdfghjkl", "↵zxcvbnm⌫"].forEach(row => { const rw = el("div", "kbrow"); [...row].forEach(ch => { const key = ch === "↵" ? "enter" : ch === "⌫" ? "back" : ch; const b = el("button", "key " + (best[ch] || "") + (key.length > 1 ? " wide" : ""), ch === "↵" ? "Enter" : ch.toUpperCase()); b.onclick = () => wordKey(key); rw.appendChild(b); }); kb.appendChild(rw); });
    if (!p.done && !over) box.appendChild(kb);
  } else if (k === "sudoku") {
    const grid = el("div", "sgrid"), sel = pzSel, sv = sel >= 0 ? L.cells[sel] : 0;
    for (let i = 0; i < 81; i++) {
      const v = L.cells[i], given = G.pz.g[i] !== "0", r = (i / 9) | 0, c = i % 9; let clash = false;
      if (v && !given) for (let j = 0; j < 81; j++) if (j !== i && L.cells[j] === v && (((j / 9) | 0) === r || j % 9 === c || ((((j / 9) | 0) / 3) | 0) === ((r / 3) | 0) && (((j % 9) / 3) | 0) === ((c / 3) | 0))) { clash = true; break; }
      const b = el("button", "sc" + (given ? " given" : "") + (i === sel ? " sel" : "") + (sv && v === sv && i !== sel ? " same" : "") + (clash ? " clash" : "") + (c % 3 === 2 && c < 8 ? " br" : "") + (r % 3 === 2 && r < 8 ? " bb" : ""), v || "");
      b.onclick = () => { pzSel = i; paintPuzzle(); }; grid.appendChild(b);
    }
    box.appendChild(grid);
    if (!p.done && !over) { const pad = el("div", "spad"); for (let d = 1; d <= 9; d++) { const b = el("button", "opt", d); b.onclick = () => sudokuSet(d); pad.appendChild(b); } const e = el("button", "opt", "Erase"); e.onclick = () => sudokuSet(0); pad.appendChild(e); box.appendChild(pad); }
  } else if (k === "slide") {
    const n = G.pz.n, grid = el("div", "tgrid"); grid.style.gridTemplateColumns = "repeat(" + n + ",1fr)";
    L.t.forEach((v, i) => { const b = el("button", "tile-n" + (v ? (v === i + 1 ? " home" : "") : " gap"), v || ""); b.onclick = () => slideTap(i); grid.appendChild(b); });
    box.appendChild(grid);
  } else {
    const z = G.pz, grid = el("div", "mgrid"), myTurn = z.order[z.turn] === me;
    grid.style.gridTemplateColumns = "repeat(4,1fr)";
    z.cards.forEach((c, i) => {
      const open = z.flips.includes(i), got = z.found[i];
      const b = el("button", "mc" + (open ? " open" : "") + (got ? " got" : ""), open || got ? c : "?");
      b.disabled = !myTurn || open || !!got || z.flips.length >= 2 || over; b.onclick = () => send({ a: "flip", i }); grid.appendChild(b);
    });
    box.appendChild(grid);
  }
  // status line
  const st = $("#pzStatus"), ans = k === "word" ? G.pz.w.toUpperCase() : "";
  if (k === "match") st.textContent = over ? "All pairs found." : G.pz.order[G.pz.turn] === me ? "Your turn. Flip two cards." : G.pz.order[G.pz.turn] + " is flipping.";
  else st.textContent = p.done ? (p.ok ? "Solved in " + clock(p.ms) + (p.pts ? " · +" + p.pts : "") + "." : "Out of tries. " + (ans ? "The word was " + ans + "." : "")) + (over ? "" : " Waiting for the others.")
    : over ? "Round over." + (ans ? " The word was " + ans + "." : "") : k === "word" ? "Guess the 5-letter word. Green is the right spot, yellow is in the word." : k === "sudoku" ? "Tap a square, then a number. Each row, column and box needs 1 to 9." : "Tap a tile next to the gap to slide it. Put them in order.";
  // everyone's progress
  const pr = $("#pzProg"); pr.innerHTML = "";
  if (k === "match") G.pz.order.forEach((n, i) => pr.appendChild(el("span", "chip" + (i === G.pz.turn && !over ? " done" : ""), n + " " + (G.scores[n] || 0))));
  else G.players.forEach(n => { const q = G.prog[n] || {}; pr.appendChild(el("span", "chip " + (q.done ? (q.ok ? "done" : "todo") : ""), (q.done ? (q.ok ? "✓ " : "✗ ") : "") + n + (n === me ? " (you)" : "") + " · " + (q.done && q.ok ? clock(q.ms) : k === "sudoku" ? (q.pct || 0) + "%" : k === "word" ? (q.n || 0) + "/6" : (q.n || 0) + " moves"))); });
  $("#giveUp").style.display = RACE(k) && !p.done && !over ? "" : "none";
  $("#nextRound").style.display = over ? "" : "none";
  $("#pzOverNote").textContent = over && !isHost ? "The host can start another puzzle." : "";
  $("#stopRound").style.display = over ? "none" : "";
  if (over) party("pz" + G.pzId, k === "match" ? playerStandings()[0][0] === me : !!p.ok);
}

Room.init({
  id: "puzzles", title: "Puzzles 🧩", sub: "Word guess, sudoku, sliding tiles and memory match. Play alone, or race your room on the same puzzle.",
  allowNoPhone: false, chat: true, settings: ["kind", "level"],
  defaults: { kind: (new URLSearchParams(location.search).get("kind") in KINDS) ? new URLSearchParams(location.search).get("kind") : "word", level: "medium", pz: null, pzId: null, prog: {}, rank: 0, startAt: 0, round: 0 },
  canStart() { return null; },
  begin() { G.round = 0; newPuzzle(); },
  lobby() { $("#levelCard").style.display = G.kind === "word" ? "none" : ""; $("#levelHint").textContent = G.kind === "sudoku" ? "More empty squares at higher levels." : G.kind === "slide" ? "Easy is 3 by 3, medium 4 by 4, hard 5 by 5." : "Easy is 12 cards, medium 16, hard 20."; },
  onJoin(name) { if (G.phase === "play" && G.kind === "match" && !G.pz.order.includes(name)) G.pz.order.push(name); },
  liveNote() { return "round " + G.round; },
  apply(a, host) {
    switch (a.a) {
      case "prog": {
        if (G.phase !== "play" || !RACE(G.kind) || !G.players.includes(a.from)) return false;
        const p = G.prog[a.from] = G.prog[a.from] || {}; if (p.done) return false;
        if (a.n != null) p.n = a.n; if (a.pct != null) p.pct = a.pct;
        if (a.done) { p.done = true; p.ok = !!a.ok; p.ms = Date.now() - G.startAt; if (p.ok) { G.rank++; p.pts = [3, 2, 1][G.rank - 1] || 1; G.scores[a.from] += p.pts; } checkOver(); }
        break;
      }
      case "flip": {
        const z = G.pz;
        if (G.phase !== "play" || G.kind !== "match" || a.from !== z.order[z.turn] || z.flips.length >= 2 || z.found[a.i] || z.flips.includes(a.i) || !(a.i >= 0 && a.i < z.cards.length)) return false;
        z.flips.push(a.i);
        if (z.flips.length === 2) {
          z.moves++;
          if (z.cards[z.flips[0]] === z.cards[z.flips[1]]) { z.flips.forEach(i => z.found[i] = a.from); z.flips = []; G.scores[a.from]++; checkOver(); }
          else z.holdAt = Date.now();          // shown for a moment, then turned back in tick()
        }
        break;
      }
      case "unflip": { const z = G.pz; if (!host || G.kind !== "match" || z.flips.length < 2) return false; z.flips = []; z.holdAt = 0; z.turn = (z.turn + 1) % z.order.length; break; }
      case "newround": if (host && G.phase === "over") newPuzzle(); else return false; break;
      case "stopround": if (host && G.phase === "play") G.phase = "over"; else return false; break;
      default: return false;
    }
  },
  tick() {
    if (G.phase !== "play" && G.phase !== "over") return;
    const p = mine();
    $("#pzTime").textContent = G.kind === "match" ? G.pz.moves + " turns" : clock(p.done ? p.ms : G.phase === "over" ? 0 : Date.now() + offset - G.startAt);
    if (isHost && G.phase === "play") {
      if (G.kind === "match" && G.pz.flips.length === 2 && G.pz.holdAt && Date.now() - G.pz.holdAt > 1100) apply({ a: "unflip", from: me, id: uid() });
      if (RACE(G.kind) && Object.keys(G.prog).length && active().every(n => G.prog[n] && G.prog[n].done)) { G.phase = "over"; commit(); }
    }
  },
  turn() { return G.phase === "play" && G.kind === "match" ? G.pz.order[G.pz.turn] : null; }, turnKey() { return G.pzId + "." + G.pz.moves; }, turnHint() { return "Flip two cards"; },
  render() { useLocal(); show("s-puzzle"); paintPuzzle(); }
});

document.addEventListener("keydown", e => {
  if (!G || G.phase !== "play" || document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName)) return;
  if (G.kind === "word") wordKey(e.key === "Enter" ? "enter" : e.key === "Backspace" ? "back" : e.key.toLowerCase());
  else if (G.kind === "sudoku" && /^[0-9]$/.test(e.key)) sudokuSet(+e.key);
});
twoTap($("#giveUp"), "Tap again to give up this puzzle", () => report({ done: true, ok: false, n: (L.guesses || []).length || L.moves || 0 }));
$("#nextRound").onclick = () => send({ a: "newround" });
twoTap($("#stopRound"), "Tap again to end this round for everyone", () => send({ a: "stopround" }));
