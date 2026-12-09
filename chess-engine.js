/* Chess rules and a small search engine. No dependencies.
   Loaded as a normal script for the rules (legal moves, check, mate, draws) and as a Web Worker for the bot.
   Squares are 0..63, a1 = 0, h1 = 7, a8 = 56. White pieces are 1..6 (P N B R Q K), black are -1..-6. */
const Chess = (() => {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
  const LET = " pnbrqk", KN = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
  const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]], ORTH = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = DIAG.concat(ORTH);
  const sqName = s => "abcdefgh"[s & 7] + ((s >> 3) + 1);
  const sqOf = n => (n.charCodeAt(0) - 97) + (n.charCodeAt(1) - 49) * 8;

  function load(fen) {
    const p = (fen || START).split(" "), b = new Int8Array(64);
    p[0].split("/").forEach((row, i) => {
      let f = 0; const r = 7 - i;
      for (const ch of row) {
        if (ch >= "1" && ch <= "8") f += +ch;
        else { const t = LET.indexOf(ch.toLowerCase()); b[r * 8 + f] = ch === ch.toLowerCase() ? -t : t; f++; }
      }
    });
    const c = p[2] || "-";
    return { b, t: p[1] === "b" ? -1 : 1, c: (c.includes("K") ? 1 : 0) | (c.includes("Q") ? 2 : 0) | (c.includes("k") ? 4 : 0) | (c.includes("q") ? 8 : 0),
      ep: p[3] && p[3] !== "-" ? sqOf(p[3]) : -1, hm: +(p[4] || 0), fm: +(p[5] || 1) };
  }
  function fen(S) {
    let out = "";
    for (let r = 7; r >= 0; r--) {
      let e = 0;
      for (let f = 0; f < 8; f++) {
        const v = S.b[r * 8 + f];
        if (!v) { e++; continue; }
        if (e) { out += e; e = 0; }
        const ch = LET[Math.abs(v)]; out += v > 0 ? ch.toUpperCase() : ch;
      }
      if (e) out += e; if (r) out += "/";
    }
    const c = (S.c & 1 ? "K" : "") + (S.c & 2 ? "Q" : "") + (S.c & 4 ? "k" : "") + (S.c & 8 ? "q" : "");
    return out + " " + (S.t > 0 ? "w" : "b") + " " + (c || "-") + " " + (S.ep >= 0 ? sqName(S.ep) : "-") + " " + S.hm + " " + S.fm;
  }

  function attacked(S, sq, by) {        // is `sq` attacked by side `by` (1 white, -1 black)?
    const b = S.b, f = sq & 7, r = sq >> 3;
    const pr = r - by;                  // pawns of `by` attack forward, so they stand one rank behind the target
    if (pr >= 0 && pr < 8) { if (f > 0 && b[pr * 8 + f - 1] === by * P) return true; if (f < 7 && b[pr * 8 + f + 1] === by * P) return true; }
    for (const [df, dr] of KN) { const x = f + df, y = r + dr; if (x >= 0 && x < 8 && y >= 0 && y < 8 && b[y * 8 + x] === by * N) return true; }
    for (const [df, dr] of ALL) { const x = f + df, y = r + dr; if (x >= 0 && x < 8 && y >= 0 && y < 8 && b[y * 8 + x] === by * K) return true; }
    for (const [df, dr] of DIAG) { let x = f + df, y = r + dr; while (x >= 0 && x < 8 && y >= 0 && y < 8) { const v = b[y * 8 + x]; if (v) { if (v === by * B || v === by * Q) return true; break; } x += df; y += dr; } }
    for (const [df, dr] of ORTH) { let x = f + df, y = r + dr; while (x >= 0 && x < 8 && y >= 0 && y < 8) { const v = b[y * 8 + x]; if (v) { if (v === by * R || v === by * Q) return true; break; } x += df; y += dr; } }
    return false;
  }
  function kingSq(S, side) { const b = S.b, k = side * K; for (let i = 0; i < 64; i++) if (b[i] === k) return i; return -1; }
  function inCheck(S, side) { return attacked(S, kingSq(S, side === undefined ? S.t : side), -(side === undefined ? S.t : side)); }

  function pseudo(S, capsOnly) {
    const b = S.b, t = S.t, out = [];
    const add = (f, to, fl, pr) => out.push({ f, t: to, p: b[f], x: fl === 1 ? -t * P : b[to], fl: fl || 0, pr: pr || 0 });
    for (let s = 0; s < 64; s++) {
      const v = b[s]; if (!v || (v > 0) !== (t > 0)) continue;
      const f = s & 7, r = s >> 3, a = Math.abs(v);
      if (a === P) {
        const nr = r + t, last = nr === (t > 0 ? 7 : 0);
        const push = (to, fl) => { if (last) { add(s, to, fl, Q); add(s, to, fl, N); add(s, to, fl, R); add(s, to, fl, B); } else add(s, to, fl); };
        if (!capsOnly || last) {
          if (!b[nr * 8 + f]) { push(nr * 8 + f, 0); if (!capsOnly && r === (t > 0 ? 1 : 6) && !b[(r + 2 * t) * 8 + f]) add(s, (r + 2 * t) * 8 + f, 4); }
        }
        for (const df of [-1, 1]) {
          const x = f + df; if (x < 0 || x > 7) continue; const to = nr * 8 + x, tv = b[to];
          if (tv && (tv > 0) !== (t > 0)) push(to, 0); else if (to === S.ep) add(s, to, 1);
        }
      } else if (a === N || a === K) {
        for (const [df, dr] of (a === N ? KN : ALL)) {
          const x = f + df, y = r + dr; if (x < 0 || x > 7 || y < 0 || y > 7) continue; const to = y * 8 + x, tv = b[to];
          if (!tv ? !capsOnly : (tv > 0) !== (t > 0)) add(s, to, 0);
        }
        if (a === K && !capsOnly) {
          const home = t > 0 ? 4 : 60;
          if (s === home && !attacked(S, home, -t)) {
            if (S.c & (t > 0 ? 1 : 4) && !b[home + 1] && !b[home + 2] && b[home + 3] === t * R && !attacked(S, home + 1, -t) && !attacked(S, home + 2, -t)) add(s, home + 2, 2);
            if (S.c & (t > 0 ? 2 : 8) && !b[home - 1] && !b[home - 2] && !b[home - 3] && b[home - 4] === t * R && !attacked(S, home - 1, -t) && !attacked(S, home - 2, -t)) add(s, home - 2, 3);
          }
        }
      } else {
        for (const [df, dr] of (a === B ? DIAG : a === R ? ORTH : ALL)) {
          let x = f + df, y = r + dr;
          while (x >= 0 && x < 8 && y >= 0 && y < 8) {
            const to = y * 8 + x, tv = b[to];
            if (!tv) { if (!capsOnly) add(s, to, 0); } else { if ((tv > 0) !== (t > 0)) add(s, to, 0); break; }
            x += df; y += dr;
          }
        }
      }
    }
    return out;
  }
  const RIGHTS = new Uint8Array(64).fill(15); RIGHTS[0] = 13; RIGHTS[7] = 14; RIGHTS[4] = 12; RIGHTS[56] = 7; RIGHTS[63] = 11; RIGHTS[60] = 3;
  function make(S, m) {
    const b = S.b, t = S.t, u = { c: S.c, ep: S.ep, hm: S.hm };
    b[m.t] = m.pr ? t * m.pr : m.p; b[m.f] = 0;
    if (m.fl === 1) b[m.t - 8 * t] = 0;
    else if (m.fl === 2) { b[m.t - 1] = b[m.t + 1]; b[m.t + 1] = 0; }
    else if (m.fl === 3) { b[m.t + 1] = b[m.t - 2]; b[m.t - 2] = 0; }
    S.ep = m.fl === 4 ? m.f + 8 * t : -1;
    S.c &= RIGHTS[m.f] & RIGHTS[m.t];
    S.hm = (Math.abs(m.p) === P || m.x) ? 0 : S.hm + 1;
    if (t < 0) S.fm++;
    S.t = -t; return u;
  }
  function unmake(S, m, u) {
    const b = S.b; S.t = -S.t; const t = S.t;
    if (t < 0) S.fm--;
    S.c = u.c; S.ep = u.ep; S.hm = u.hm;
    b[m.f] = m.p; b[m.t] = m.fl === 1 ? 0 : m.x;
    if (m.fl === 1) b[m.t - 8 * t] = -t * P;
    else if (m.fl === 2) { b[m.t + 1] = b[m.t - 1]; b[m.t - 1] = 0; }
    else if (m.fl === 3) { b[m.t - 2] = b[m.t + 1]; b[m.t + 1] = 0; }
  }
  function legal(S) {
    const out = [], t = S.t;
    for (const m of pseudo(S)) { const u = make(S, m); if (!attacked(S, kingSq(S, t), -t)) out.push(m); unmake(S, m, u); }
    return out;
  }
  function perft(S, d) { if (!d) return 1; let n = 0; for (const m of legal(S)) { const u = make(S, m); n += perft(S, d - 1); unmake(S, m, u); } return n; }
  function material(S) {             // true when neither side can possibly mate
    let minor = 0;
    for (let i = 0; i < 64; i++) { const a = Math.abs(S.b[i]); if (a === P || a === R || a === Q) return false; if (a === N || a === B) minor++; }
    return minor <= 1;
  }
  function status(S, reps) {
    const moves = legal(S), check = inCheck(S);
    if (!moves.length) return check ? { over: true, result: S.t > 0 ? "black" : "white", why: "checkmate", check } : { over: true, result: "draw", why: "stalemate", check };
    if (material(S)) return { over: true, result: "draw", why: "not enough pieces left to checkmate", check };
    if (S.hm >= 100) return { over: true, result: "draw", why: "50 moves without a capture or pawn move", check };
    if (reps && reps >= 3) return { over: true, result: "draw", why: "the same position three times", check };
    return { over: false, check };
  }
  function note(S, m) {              // short move text, e.g. Nf3, exd5, O-O, e8=Q+
    let s;
    if (m.fl === 2) s = "O-O"; else if (m.fl === 3) s = "O-O-O";
    else {
      const a = Math.abs(m.p), cap = m.x || m.fl === 1;
      s = (a === P ? (cap ? "abcdefgh"[m.f & 7] : "") : " PNBRQK"[a]) + (cap ? "x" : "") + sqName(m.t) + (m.pr ? "=" + " PNBRQK"[m.pr] : "");
    }
    const u = make(S, m), st = status(S); unmake(S, m, u);
    return s + (st.why === "checkmate" ? "#" : st.check ? "+" : "");
  }
  const key = S => fen(S).split(" ").slice(0, 4).join(" ");

  /* ---------- the bot ---------- */
  const VAL = [0, 100, 320, 330, 500, 900, 20000];
  const PST = {   // from white's side, rank 8 first
    1: [0,0,0,0,0,0,0,0, 50,50,50,50,50,50,50,50, 10,10,20,30,30,20,10,10, 5,5,10,25,25,10,5,5, 0,0,0,20,20,0,0,0, 5,-5,-10,0,0,-10,-5,5, 5,10,10,-20,-20,10,10,5, 0,0,0,0,0,0,0,0],
    2: [-50,-40,-30,-30,-30,-30,-40,-50, -40,-20,0,0,0,0,-20,-40, -30,0,10,15,15,10,0,-30, -30,5,15,20,20,15,5,-30, -30,0,15,20,20,15,0,-30, -30,5,10,15,15,10,5,-30, -40,-20,0,5,5,0,-20,-40, -50,-40,-30,-30,-30,-30,-40,-50],
    3: [-20,-10,-10,-10,-10,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,10,10,5,0,-10, -10,5,5,10,10,5,5,-10, -10,0,10,10,10,10,0,-10, -10,10,10,10,10,10,10,-10, -10,5,0,0,0,0,5,-10, -20,-10,-10,-10,-10,-10,-10,-20],
    4: [0,0,0,0,0,0,0,0, 5,10,10,10,10,10,10,5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, -5,0,0,0,0,0,0,-5, 0,0,0,5,5,0,0,0],
    5: [-20,-10,-10,-5,-5,-10,-10,-20, -10,0,0,0,0,0,0,-10, -10,0,5,5,5,5,0,-10, -5,0,5,5,5,5,0,-5, 0,0,5,5,5,5,0,-5, -10,5,5,5,5,5,0,-10, -10,0,5,0,0,0,0,-10, -20,-10,-10,-5,-5,-10,-10,-20],
    6: [-30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -30,-40,-40,-50,-50,-40,-40,-30, -20,-30,-30,-40,-40,-30,-30,-20, -10,-20,-20,-20,-20,-20,-20,-10, 20,20,0,0,0,0,20,20, 20,30,10,0,0,10,30,20]
  };
  function evaluate(S) {             // score for the side to move
    let sc = 0; const b = S.b;
    for (let i = 0; i < 64; i++) {
      const v = b[i]; if (!v) continue;
      if (v > 0) sc += VAL[v] + PST[v][(7 - (i >> 3)) * 8 + (i & 7)];
      else sc -= VAL[-v] + PST[-v][(i >> 3) * 8 + (i & 7)];
    }
    return sc * S.t;
  }
  let nodes = 0, stopAt = 0, stopped = false;
  const order = m => (m.x ? 10 * VAL[Math.abs(m.x)] - VAL[Math.abs(m.p)] : 0) + (m.pr ? 800 : 0);
  function quiesce(S, a, bta, ply) {
    nodes++;
    const stand = evaluate(S); if (stand >= bta) return bta; if (stand > a) a = stand;
    if (ply > 6) return a;
    const t = S.t, ms = pseudo(S, true).sort((x, y) => order(y) - order(x));
    for (const m of ms) {
      const u = make(S, m);
      if (attacked(S, kingSq(S, t), -t)) { unmake(S, m, u); continue; }
      const sc = -quiesce(S, -bta, -a, ply + 1); unmake(S, m, u);
      if (sc >= bta) return bta; if (sc > a) a = sc;
    }
    return a;
  }
  function search(S, d, a, bta, ply, quiet) {
    if ((++nodes & 2047) === 0 && Date.now() > stopAt) stopped = true;
    if (stopped) return 0;
    if (d <= 0) return quiet ? quiesce(S, a, bta, 0) : evaluate(S);
    const t = S.t, ms = pseudo(S).sort((x, y) => order(y) - order(x)); let any = false;
    for (const m of ms) {
      const u = make(S, m);
      if (attacked(S, kingSq(S, t), -t)) { unmake(S, m, u); continue; }
      any = true;
      const sc = -search(S, d - 1, -bta, -a, ply + 1, quiet); unmake(S, m, u);
      if (stopped) return 0;
      if (sc >= bta) return bta; if (sc > a) a = sc;
    }
    if (!any) return inCheck(S) ? -90000 + ply : 0;
    return a;
  }
  /* Six levels. depth = how far ahead it looks; ms = thinking time cap; wild = chance of a random move;
     fuzz = how sloppy the judgement is, in hundredths of a pawn. */
  const LEVELS = {
    beginner:     { name: "Beginner",     depth: 1, ms: 300,  wild: 0.45, fuzz: 250, quiet: false },
    amateur:      { name: "Amateur",      depth: 1, ms: 400,  wild: 0.12, fuzz: 110, quiet: false },
    intermediate: { name: "Intermediate", depth: 2, ms: 800,  wild: 0.04, fuzz: 50,  quiet: true },
    advanced:     { name: "Advanced",     depth: 3, ms: 1500, wild: 0,    fuzz: 15,  quiet: true },
    expert:       { name: "Expert",       depth: 4, ms: 2500, wild: 0,    fuzz: 0,   quiet: true },
    master:       { name: "Master",       depth: 6, ms: 4000, wild: 0,    fuzz: 0,   quiet: true }
  };
  function best(fenStr, level) {
    const L = LEVELS[level] || LEVELS.amateur, S = load(fenStr), moves = legal(S);
    if (!moves.length) return null;
    if (Math.random() < L.wild) return moves[Math.floor(Math.random() * moves.length)];
    nodes = 0; stopped = false; stopAt = Date.now() + L.ms;
    let pick = moves[0], scored = [];
    for (let d = 1; d <= L.depth; d++) {
      const round = []; let a = -1e9;
      moves.sort((x, y) => (y.sc || 0) - (x.sc || 0) || order(y) - order(x));
      for (const m of moves) {
        const u = make(S, m);
        const sc = -search(S, d - 1, -1e9, L.fuzz ? 1e9 : -a + 1, 1, L.quiet) ; unmake(S, m, u);
        if (stopped) break;
        m.sc = sc; round.push(m); if (sc > a) a = sc;
      }
      if (stopped && d > 1) break;      // keep the last finished depth
      scored = round.length ? round : scored; if (stopped) break;
    }
    if (!scored.length) return pick;
    scored.forEach(m => { m.j = m.sc + (L.fuzz ? (Math.random() - 0.5) * 2 * L.fuzz : 0); });
    scored.sort((x, y) => y.j - x.j);
    return scored[0];
  }
  return { START, load, fen, legal, make, unmake, status, inCheck, kingSq, perft, note, key, best, sqName, sqOf, LEVELS };
})();

if (typeof importScripts === "function") {          // running as the bot's worker
  onmessage = e => {
    const m = Chess.best(e.data.fen, e.data.level);
    postMessage({ id: e.data.id, move: m ? { f: m.f, t: m.t, pr: m.pr } : null });
  };
}
if (typeof module !== "undefined") module.exports = Chess;
