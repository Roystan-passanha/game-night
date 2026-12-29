/* Shared room layer for every Game Night game.
   The host phone owns the state G and publishes a snapshot after each change.
   Other phones render the snapshot and send actions back. A game plugs in with Room.init(GAME). */
const $ = s => document.querySelector(s);
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
};
const ALPHA = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const BOT_NAMES = ["Asha", "Ravi", "Zara", "Leo", "Mia", "Kabir", "Tara", "Sam", "Nina", "Omar"];
const uid = () => Math.random().toString(36).slice(2, 10);
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const cleanName = n => String(n || "").trim().replace(/\s+/g, " ").slice(0, 16);
const cleanCode = c => String(c || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 5);

let GAME = null, me = store.get("gn_me", ""), room = cleanCode(new URLSearchParams(location.search).get("room"));
let isHost = false, G = null, offset = 0, es = null;
let H = { seen: {} };                      // host-only, never published
let animated = null, animating = null;     // wheel animation bookkeeping
let curScreen = "s-home", pubTimer = null, lastWhole = -1, partyKey = null;

function show(id) {
  if (id === curScreen) return;
  curScreen = id;
  document.querySelectorAll(".screen").forEach(s => s.classList.toggle("active", s.id === id));
  const s = document.getElementById(id);
  if (window.gsap && s) {
    gsap.fromTo(s, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "power2.out", clearProps: "opacity" });
    const kids = s.querySelectorAll(".pop");
    if (kids.length) gsap.fromTo(kids, { scale: 0.6, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.5, ease: "back.out(2)", stagger: 0.06, clearProps: "transform,opacity" });
  }
  window.scrollTo(0, 0);
}
const topicS = () => "gamenight-" + room + "-state";
const topicA = () => "gamenight-" + room + "-act";
const topicC = () => "gamenight-" + room + "-chat";
const topicD = () => "gamenight-" + room + "-draw";
const withChat = t => t + (GAME.chat ? "," + topicC() : "") + (GAME.draw ? "," + topicD() : "");

const HOME_HTML = `
<section id="s-home" class="screen active">
  <p class="steps" id="homeSteps"></p>
  <h1 id="gTitle"></h1>
  <p class="sub" id="gSub"></p>
  <div class="card">
    <label class="label" for="meIn">Your name</label>
    <div class="row"><input id="meIn" type="text" maxlength="16" placeholder="Type your name" autocomplete="off"></div>
  </div>
  <div id="homeRoom" class="stack" style="display:none"><button class="btn-big" id="joinBtn">Join room</button></div>
  <div id="homeMain" class="stack">
    <button class="btn-big" id="createBtn">Create a room</button>
    <div class="card">
      <label class="label" for="codeIn">Joining a friend? Enter their room code</label>
      <div class="row">
        <input id="codeIn" type="text" maxlength="5" placeholder="e.g. K8BKZ" autocomplete="off" style="text-transform:uppercase">
        <button id="joinCodeBtn">Join</button>
      </div>
    </div>
  </div>
  <p class="err" id="homeErr"></p>
</section>
<section id="s-wait" class="screen center"><h2 id="waitMsg">Connecting to room…</h2><p class="sub" id="waitSub"></p></section>
<section id="s-lobby" class="screen">
  <p class="steps" id="lobbySteps"></p>
  <div class="center">
    <div class="label">Room code</div>
    <div class="code pop" id="roomCode"></div>
    <button class="btn-ghost" id="shareBtn">Share invite link</button>
    <p class="hint" id="shareHint">Everyone opens the link on their own phone.</p>
  </div>
  <div class="card" style="margin-top:14px">
    <div class="label">Players <span id="playerCount"></span></div>
    <div id="chips" class="chips" style="margin-top:0"></div>
    <p class="hint" id="lobbyEmpty"></p>
    <div class="host-only" id="addRow" style="margin-top:14px">
      <label class="label" for="nameIn">Someone without a phone? Add their name</label>
      <div class="row">
        <input id="nameIn" type="text" maxlength="16" placeholder="e.g. Grandma" autocomplete="off">
        <button id="addBtn">Add</button>
      </div>
    </div>
  </div>
  <p class="sub center guest-only" id="lobbyWait"></p>
  <div class="host-only">
    <p class="steps">Step 3 of 3 · Set up and start</p>
    <div id="settingsSlot"></div>
    <button class="btn-big btn-ghost" id="botBtn" style="display:none;margin-bottom:12px">Add a bot player 🤖</button>
    <p class="why" id="setupErr"></p>
    <button class="btn-big" id="startBtn">Start game</button>
  </div>
</section>`;
const END_HTML = `
<section id="s-end" class="screen center">
  <div class="trophy pop">🏆</div>
  <h1 id="endTitle" class="pop"></h1>
  <div class="card" style="text-align:left"><div id="endScores"></div></div>
  <button class="btn-big host-only" id="again">Play again</button>
  <p class="sub guest-only">Waiting for the host to start another game.</p>
</section>
<div id="liveCard" style="display:none;margin-top:18px">
  <div class="card"><div class="label">Live scores <span id="liveTurn"></span></div><div id="liveScores"></div></div>
  <button class="btn-big btn-red host-only danger-gap" id="finish">End game and crown the winner</button>
</div>
<p class="hint center" id="netHint"></p>
<section id="s-waitroom" class="screen center">
  <div class="emoji-big">🍿</div>
  <h1>You're in the waiting room</h1>
  <p class="sub" id="waitRoomSub"></p>
  <div class="order" id="waitRoomList"></div>
</section>
<canvas id="confetti"></canvas>`;
const CHAT_HTML = `
<div id="chat" class="chat" style="display:none">
  <button id="chatToggle" class="chat-bar">💬 Chat <span id="chatBadge"></span></button>
  <div class="chat-panel">
    <div id="chatLog"></div>
    <p class="hint" id="chatNote"></p>
    <div class="row"><input id="chatIn" type="text" maxlength="200" placeholder="Message" aria-label="Chat message" autocomplete="off"><button id="chatSend">Send</button></div>
  </div>
</div>`;

const Room = {
  init(game) {
    GAME = game;
    setTimeout(howInit, 0);
    const wrap = $(".wrap");
    $(".top").insertAdjacentHTML("afterend", HOME_HTML);
    wrap.insertAdjacentHTML("beforeend", END_HTML);
    const gs = $("#gameSettings"); if (gs) $("#settingsSlot").appendChild(gs);
    if (GAME.chat) {
      document.body.insertAdjacentHTML("beforeend", CHAT_HTML); document.body.classList.add("has-chat");
      $("#chatToggle").onclick = () => { chatOpen = !chatOpen; if (chatOpen) chatUnread = 0; renderChat(); if (chatOpen) $("#chatIn").focus(); };
      $("#chatSend").onclick = chatSend;
      $("#chatIn").addEventListener("keydown", e => { if (e.key === "Enter") chatSend(); });
    }
    if (GAME.chat && GAME.react) rxInit();
    $("#topInfo").onclick = () => {
      if (!G) return;
      const url = location.origin + location.pathname + "?room=" + G.code;
      if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => toast("Invite link copied"), () => toast(url)); else toast(url);
    };
    $("#gTitle").textContent = GAME.title; $("#gSub").textContent = GAME.sub;
    if (!GAME.allowNoPhone) $("#addRow").remove();
    if (GAME.bots) { $("#botBtn").style.display = ""; $("#botBtn").onclick = () => send({ a: "bot" }); }
    $("#meIn").value = me;
    if (room) { $("#homeRoom").style.display = ""; $("#homeMain").style.display = "none"; $("#joinBtn").textContent = "Join room " + room; }

    $("#createBtn").onclick = () => {
      if (!readMe()) return;
      initAudio();
      room = Array.from({ length: 5 }, () => pick(ALPHA)).join("");
      G = Object.assign({ seq: 0, code: room, game: GAME.id, host: me, phase: "lobby", players: [me], scores: {} }, JSON.parse(JSON.stringify(GAME.defaults)));
      G.scores[me] = 0; H = { seen: {} };
      becomeHost(); commit();
    };
    $("#joinBtn").onclick = () => join(room);
    $("#joinCodeBtn").onclick = () => join($("#codeIn").value);
    $("#startBtn").onclick = () => { if (!GAME.canStart()) send({ a: "begin" }); };
    twoTap($("#finish"), "Tap again to end the game for everyone", () => send({ a: "finish" }));
    MAIN_BTNS.forEach(id => { const b = document.getElementById(id); if (b) b.classList.add("main-btn"); });
    wrap.insertAdjacentHTML("beforeend", '<div class="dockfade"></div>');     // inside .wrap so the main button stays above it
    $("#homeSteps").textContent = room ? "Step 1 of 2 · Your name" : "Step 1 of 3 · Your name";
    $("#again").onclick = () => send({ a: "again" });
    $("#shareBtn").onclick = () => {
      const url = location.origin + location.pathname + "?room=" + G.code, hint = $("#shareHint");
      if (navigator.share) navigator.share({ title: GAME.title, text: "Join my game, room " + G.code, url }).catch(() => {});
      else if (navigator.clipboard) navigator.clipboard.writeText(url).then(() => { toast("Invite link copied"); hint.textContent = "Link copied. Paste it in your group chat."; }, () => { hint.textContent = url; });
      else hint.textContent = url;
    };
    if ($("#addBtn")) {
      const add = () => { const i = $("#nameIn"); if (cleanName(i.value)) send({ a: "add", name: i.value }); i.value = ""; i.focus(); };
      $("#addBtn").onclick = add;
      $("#nameIn").addEventListener("keydown", e => { if (e.key === "Enter") add(); });
    }
    document.querySelectorAll(".optrow").forEach(row => row.querySelectorAll(".opt").forEach(b => b.onclick = () => {
      const inp = document.querySelector('.optcustom[data-k="' + row.dataset.k + '"]'); if (inp) inp.value = "";
      send({ a: "set", k: row.dataset.k, v: row.dataset.num ? +b.dataset.v : b.dataset.v });
    }));
    document.querySelectorAll(".optcustom").forEach(inp => inp.addEventListener("change", () => {
      const v = parseInt(inp.value, 10); if (v >= +inp.min && v <= +inp.max) send({ a: "set", k: inp.dataset.k, v });
    }));

    const saved = store.get("gn_host_" + GAME.id, null);   // resume as host after a refresh
    if (saved && saved.G && room && saved.G.code === room && me === saved.G.host) {
      const resume = () => {
        G = saved.G; H = Object.assign({ seen: {} }, saved.H || {});
        animated = G.spinId || null; becomeHost(); commit();
      };
      Net.get(topicS()).then(s => { if (s && s.host !== me) join(room); else { if (s && s.seq > saved.G.seq) saved.G = s; resume(); } }).catch(resume);
    } else {
      const last = store.get("gn_last", null);       // came back to a room you were in: go straight back in
      if (room && me && last && last.code === room && Date.now() - last.t < 6 * 3600e3) join(room);
    }
    setInterval(() => {
      const now = Date.now(), gap = now - lastTick; lastTick = now;
      if (isHost && G && gap > 8000) return verifyHost();
      if (G && GAME.tick && !suspect) GAME.tick();
    }, 250);
  }
};
const MAIN_BTNS = ["createBtn", "joinBtn", "startBtn", "teamsGo", "spinBtn", "startTimer", "gotIt", "nextTurn", "again", "secretBtn", "nextRound", "didIt", "roleBtn", "nextNight", "playAgain", "goBtn", "nextUp", "nextQ", "rematch", "lockBtn", "draftGo", "whoGo", "sbGo"];
const need = (min, extra) => { const n = min - G.players.length; return n > 0 ? "Add " + n + " more player" + (n > 1 ? "s" : "") + " to start. This game needs at least " + min + (extra ? ", " + extra : "") + "." : null; };
function twoTap(btn, warn, go) {       // destructive buttons ask for a second tap
  let armed = null; const label = btn.textContent;
  btn.onclick = () => {
    if (armed) { clearTimeout(armed); armed = null; btn.textContent = label; return go(); }
    btn.textContent = warn; armed = setTimeout(() => { armed = null; btn.textContent = label; }, 3500);
  };
}
function remember() { try { store.set("gn_last", { code: room, page: location.pathname.split("/").pop(), game: GAME.title, t: Date.now() }); } catch (e) {} }
function readMe() {
  me = cleanName($("#meIn").value);
  if (!me) { $("#homeErr").textContent = "Type your name in the box above, then tap again."; $("#meIn").focus(); return false; }
  store.set("gn_me", me); $("#homeErr").textContent = ""; return true;
}
function setUrl() { try { history.replaceState(null, "", location.pathname + "?room=" + room); } catch (e) {} }
function becomeHost() { presSeen = {}; presStart = Date.now(); isHost = true; document.body.classList.add("host"); setUrl(); connect(); wake(); lastTick = Date.now(); Net.pub(topicB(), ++beatN); }

/* ---------- connections, and handing the host job to another phone ----------
   The host phone referees the game. It writes a heartbeat every few seconds. If the heartbeat stops
   (phone locked, tab closed, no signal), the next phone in line picks up the saved private state and
   becomes the host, so the game carries on. */
let subs = [], joined = false, suspect = false, pendingActs = [], lastTick = Date.now(), beatN = 0, beatSeen, beatStale = 0, taking = false;
const topicP = () => "gamenight-" + room + "-priv";
const topicB = () => "gamenight-" + room + "-beat";
function onState(s) {
  if (!s || s.code !== room) return;
  if (s.game !== GAME.id) { $("#waitMsg").textContent = "Room " + room + " is playing a different game"; $("#waitSub").textContent = "Ask the host for the invite link."; return; }
  if (isHost) {
    if (s.host !== me && s.seq > G.seq) demote(s);            // someone took over while this phone was away
    else if (s.host !== me && !suspect) commit();             // a stale write from an old host: put the current state back
    return;
  }
  if (G && s.seq <= G.seq) return;
  G = s; offset = s.t - Date.now(); render();
}
function connect() {
  subs.forEach(e => { try { e.close(); } catch (x) {} });
  subs = Net.sub(withChat(topicS()), (m, t) => t === topicC() ? chatIn(m) : t === topicD() ? GAME.onDraw(m) : onState(m),
    () => { if (!isHost) { Net.pub(topicA(), { a: joined ? "hello" : "join", name: me, from: me, id: uid() }); joined = true; } });
  if (isHost) subs = subs.concat(Net.sub(topicA(), a => { if (!a || !a.id || H.seen[a.id]) return; H.seen[a.id] = 1; apply(a); }));
}
function demote(s) {
  isHost = false; suspect = false; pendingActs = []; joined = true;
  G = s; offset = s.t - Date.now(); beatStale = 0; connect(); render();
  toast(s.host + " took over as host while this phone was away");
}
function verifyHost() {           // this phone may have been asleep: check nobody took over before touching the game
  if (suspect) return; suspect = true;
  const done = () => { suspect = false; lastTick = Date.now(); const q = pendingActs; pendingActs = []; q.forEach(apply); if (isHost) commit(); };
  Net.get(topicS()).then(s => { if (s && s.host !== me && s.seq >= G.seq) demote(s); else done(); }).catch(done);
}
function takeOver() {
  if (taking || isHost) return; taking = true;
  Promise.all([Net.get(topicB()), Net.get(topicS()), Net.get(topicP()), Net.list(topicA())]).then(([b, s, priv, acts]) => {
    if (b !== beatSeen || !s || s.host !== G.host) { beatSeen = b; beatStale = 0; return; }     // the host is back, or someone else already took over
    const old = s.host;
    G = s; ["endAt", "startAt"].forEach(k => { if (G[k]) G[k] -= offset; }); offset = 0;         // move the timers onto this phone's clock
    H = Object.assign({ seen: {} }, priv || {}); H.seen = H.seen || {};
    G.host = me; becomeHost();
    acts.forEach(a => { if (a && a.id && !H.seen[a.id]) { H.seen[a.id] = 1; apply(a); } });      // anything players tapped while nobody was refereeing
    commit(); toast("You are the host now. " + old + " dropped out.");
  }).catch(() => {}).then(() => { taking = false; });
}
/* Presence: every phone ticks its own counter; the host watches them and lists who has gone quiet in G.away. */
const presKey = n => String(n).replace(/[.#$\[\]\/]/g, "_");
const presUrl = n => Net.db + "/r/" + room + "/pres" + (n ? "/" + encodeURIComponent(presKey(n)) : "") + ".json";
let presSeen = {}, presStart = Date.now();
function presence() {
  if (!G || !room || !me) return;
  fetch(presUrl(me), { method: "PUT", body: String(Date.now()) }).catch(() => {});
  if (!isHost || suspect) return;
  fetch(presUrl()).then(r => r.json()).then(all => {
    all = all || {}; const now = Date.now();
    Object.keys(all).forEach(k => { const p = presSeen[k]; if (!p || p.v !== all[k]) presSeen[k] = { v: all[k], at: now }; });
    const away = (G.phones || []).filter(p => { const s = presSeen[presKey(p)]; return p !== me && (s ? now - s.at > 30000 : now - presStart > 40000); });
    if (JSON.stringify(away) !== JSON.stringify(G.away || [])) { G.away = away; commit(); }
  }).catch(() => {});
}
setInterval(presence, 10000);
setInterval(() => {               // host: heartbeat. Others: watch it.
  if (!G || !room) return;
  if (isHost) { if (!suspect) Net.pub(topicB(), ++beatN); return; }
  Net.get(topicB()).then(b => {
    if (b !== beatSeen) { beatSeen = b; beatStale = 0; return; }
    beatStale++;
    const line = (G.phones || []).filter(p => p !== G.host), rank = line.indexOf(me);
    if (rank >= 0 && beatStale >= 3 + rank) takeOver();
  }).catch(() => {});
}, 5000);
function join(code) {
  if (!readMe()) return;
  code = cleanCode(code);
  if (code.length < 5) { $("#homeErr").textContent = "Room codes are 5 letters or numbers, like K8BKZ. Ask the host to read theirs out."; return; }
  initAudio(); room = code; setUrl();
  $("#waitMsg").textContent = "Connecting to room " + room + "…"; $("#waitSub").textContent = ""; show("s-wait");
  joined = false; connect();
  let tries = 0;
  const retry = setInterval(() => {
    if (G) return clearInterval(retry);
    if (++tries > 3) { clearInterval(retry); if (!$("#waitSub").textContent) { $("#waitMsg").textContent = "Can't find room " + room; $("#waitSub").textContent = "Check the code with the host, or ask them to tap Share invite link and send you the link."; } return; }
    Net.pub(topicA(), { a: "join", name: me, from: me, id: uid() });
  }, 3000);
}

/* ---------- send / apply ---------- */
function send(a) { a.from = me; a.id = uid(); if (isHost) apply(a); else Net.pub(topicA(), a); }
function commit(delay) {
  if (suspect) return;
  G.seq++; G.t = Date.now();
  store.set("gn_host_" + GAME.id, { G, H });   // H.seen is kept so replayed actions stay ignored after a refresh
  clearTimeout(pubTimer);
  pubTimer = setTimeout(() => {
    G.t = Date.now();
    Net.pub(topicS(), G).then(ok => { $("#netHint").textContent = ok ? "" : "No connection. Other phones won't update until you're back online."; });
    Net.pub(topicP(), H);        // private host data, so another phone can take over
  }, delay || 120);
  render();
}
function addPlayer(name) {
  name = cleanName(name);
  const has = l => (l || []).some(p => p.toLowerCase() === name.toLowerCase());
  if (!name || has(G.players) || has(G.waiting)) return;
  if (GAME.lateJoin === "wait" && G.phase !== "lobby") { (G.waiting = G.waiting || []).push(name); return; }   // sits out until the next game
  G.players.push(name); G.scores[name] = 0;
  if (GAME.onJoin) GAME.onJoin(name);
}
function mergeWaiting() { (G.waiting || []).forEach(n => { G.players.push(n); G.scores[n] = 0; }); G.waiting = []; }
function apply(a) {
  if (!G) return;
  if (suspect) { pendingActs.push(a); return; }
  const host = a.from === G.host;
  if ((a.a === "join" || a.a === "hello") && a.from && a.from !== G.host && !(G.phones = G.phones || []).includes(a.from)) G.phones.push(a.from);
  switch (a.a) {
    case "join": addPlayer(a.name); break;
    case "hello": break;
    case "add": if (host && GAME.allowNoPhone) addPlayer(a.name); break;
    case "bot": {
      if (!host || !GAME.bots || G.phase !== "lobby") return;
      const free = BOT_NAMES.map(n => n + " 🤖").filter(n => !G.players.includes(n)); if (!free.length) return;
      addPlayer(free[0]); (G.bots = G.bots || []).push(free[0]); break;
    }
    case "remove": if (host) G.bots = (G.bots || []).filter(b => b !== a.name);
      if (host && a.name !== G.host && (G.waiting || []).includes(a.name)) { G.waiting = G.waiting.filter(p => p !== a.name); break; }
      if (host && G.phase === "lobby" && a.name !== G.host) { G.players = G.players.filter(p => p !== a.name); delete G.scores[a.name]; } break;
    case "set": if (host && GAME.settings.includes(a.k)) G[a.k] = a.v; break;
    case "begin": if (host && G.phase === "lobby" && !GAME.canStart()) { G.players.forEach(p => G.scores[p] = 0); GAME.begin(); } break;
    case "finish": if (host && G.phase !== "lobby") G.phase = "end"; break;
    case "again": if (host) { G.phase = "lobby"; mergeWaiting(); } break;
    default: { const r = GAME.apply(a, host); if (r === false) return; if (r === "slow") return commit(1500); }
  }
  commit();
}

/* ---------- render ---------- */
function scoreRows(box, rows) {
  box.innerHTML = "";
  rows.forEach(([n, s], i) => {
    const r = el("div", "score"); r.appendChild(el("span", "", (i === 0 && s > 0 ? "👑 " : "") + n + (n === me ? " (you)" : "")));
    r.appendChild(el("b", "", s)); box.appendChild(r);
  });
}
function playerStandings() { return G.players.map(p => [p, G.scores[p] || 0]).sort((a, b) => b[1] - a[1]); }
function render() {
  if (!G) return;
  document.body.classList.toggle("host", isHost);
  if (!render.kept) { render.kept = true; remember(); }
  const standings = GAME.standings ? GAME.standings() : playerStandings();
  $("#topInfo").textContent = "Room " + G.code + (isHost ? " · host" : "") + " ⧉";
  const inGame = G.phase !== "lobby" && G.phase !== "end" && (!GAME.hideLive || !GAME.hideLive());
  $("#liveCard").style.display = inGame ? "" : "none";
  if (inGame) { scoreRows($("#liveScores"), standings); $("#liveTurn").textContent = GAME.liveNote ? "· " + GAME.liveNote() : ""; }

  feel();
  renderChat();
  if ((G.waiting || []).includes(me) && G.phase !== "lobby") {
    $("#waitRoomSub").textContent = "A game is running. You are in for the next one, as soon as " + G.host + " starts it.";
    const wb = $("#waitRoomList"); wb.innerHTML = "";
    G.players.forEach(p => wb.appendChild(el("span", "chip", p))); G.waiting.forEach(p => wb.appendChild(el("span", "chip", "⏳ " + p + (p === me ? " (you)" : ""))));
    $("#liveCard").style.display = "none";
    return show("s-waitroom");
  }
  if (G.phase === "lobby") {
    $("#roomCode").textContent = G.code;
    $("#playerCount").textContent = "(" + G.players.length + ")";
    const box = $("#chips"); box.innerHTML = "";
    G.players.forEach(p => {
      const c = el("span", "chip", p + (p === G.host ? " ★" : ""));
      if (isHost && p !== G.host) { const x = el("button", "", "×"); x.onclick = () => send({ a: "remove", name: p }); c.appendChild(x); }
      else c.style.paddingRight = "14px";
      box.appendChild(c);
    });
    $("#lobbyWait").textContent = "You're in. " + G.host + " starts the game when everyone has joined.";
    $("#lobbySteps").textContent = isHost ? "Step 2 of 3 · Get everyone in" : "Step 2 of 2 · Wait for the host";
    $("#lobbyEmpty").textContent = G.players.length > 1 ? "" : isHost ? "Just you so far. Tap Share invite link and send it to your group." : "";
    if (GAME.lobby) GAME.lobby();
    const why = GAME.canStart(); $("#startBtn").disabled = !!why; $("#setupErr").textContent = why || "";
    document.querySelectorAll(".optrow").forEach(row => row.querySelectorAll(".opt").forEach(o => o.classList.toggle("on", o.dataset.v === String(G[row.dataset.k]))));
    return show("s-lobby");
  }
  if (G.phase === "end") {
    const top = standings[0][1], winners = standings.filter(r => r[1] === top).map(r => r[0]);
    $("#endTitle").textContent = top === 0 ? "No points scored 😅" : winners.length > 1 ? "It's a tie! 🤝" : winners[0] + " wins!";
    scoreRows($("#endScores"), standings);
    party("end" + G.seq, top > 0);
    return show("s-end");
  }
  GAME.render();
}
/* Wheel helper shared by wheel games. Returns true while the wheel screen should stay up. */
function wheelView(waiting) {
  if (waiting) { if (!animating) Wheel.set(G.wheel); return true; }
  if (animated === G.spinId) return false;
  if (animating !== G.spinId) {
    const id = G.spinId; animating = id;
    Wheel.spin(G.wheel, G.win, () => { if (animating === id) { animated = id; animating = null; render(); } });
  }
  return true;
}

/* ---------- timer, sound, confetti ---------- */
function timeLeft() { return G.paused ? G.remaining : (G.endAt - (Date.now() + offset)) / 1000; }
function paintTimer(total) {
  const left = timeLeft(), s = Math.max(0, Math.ceil(left)), t = $("#timer"), ring = $("#ringFill");
  if (!t) return;
  t.textContent = s >= 60 ? Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0") : s;
  const low = s <= 10 && s > 0 && !G.paused;
  t.classList.toggle("low", low);
  if (ring) { const C = 565.5; ring.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, left / total))); ring.style.stroke = s <= 10 ? "var(--red)" : "var(--teal)"; }
  if (s !== lastWhole) {
    if (s <= 5 && s > 0 && !G.paused) beep(660, 0.12);
    if (s === 0 && lastWhole > 0) { beep(220, 0.9, 0.3); if (navigator.vibrate) navigator.vibrate([300, 100, 300]); }
    lastWhole = s;
  }
}
/* ---------- feel: sounds, haptics, turn bar and banner ---------- */
let muted = false; try { muted = localStorage.getItem("gn_mute") === "1"; } catch (e) {}
const SFX = { tap: [[520, 0.03, 0.05]], turn: [[660, 0.09, 0.16], [880, 0.14, 0.16, 90]], move: [[440, 0.05, 0.1]], good: [[660, 0.08, 0.15], [990, 0.16, 0.15, 80]], bad: [[300, 0.12, 0.14], [220, 0.2, 0.14, 110]], phase: [[392, 0.07, 0.1], [523, 0.1, 0.1, 70]] };
function sfx(name) { if (muted) return; (SFX[name] || []).forEach(n => setTimeout(() => tone(n[0], n[1], n[2]), n[3] || 0)); }
function buzz(p) { if (muted) return; try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
function banner(text, sub) {
  let b = $("#banner"); if (!b) { b = el("div"); b.id = "banner"; b.setAttribute("role", "status"); document.body.appendChild(b); }
  b.innerHTML = ""; b.appendChild(el("b", "", text)); if (sub) b.appendChild(el("span", "", sub));
  b.classList.remove("on"); void b.offsetWidth; b.classList.add("on"); clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.remove("on"), 1900);
}
(function soundBtn() {
  const top = document.querySelector(".top"); if (!top) return;
  const b = el("button", "", ""); b.id = "muteBtn"; b.type = "button";
  const paint = () => { b.textContent = muted ? "🔇" : "🔊"; b.setAttribute("aria-label", muted ? "Sound is off. Tap to turn on" : "Sound is on. Tap to turn off"); };
  b.onclick = () => { muted = !muted; try { localStorage.setItem("gn_mute", muted ? "1" : "0"); } catch (e) {} paint(); toast(muted ? "Sound and vibration off" : "Sound and vibration on"); };
  paint(); top.insertBefore(b, top.lastElementChild);
})();
/* ---------- how to play: the ? button in the top bar opens the rules for this game ---------- */
const HOWTO = {
  charades: ["The wheel picks who acts. Only that player sees the movie.", "Act it out. No talking, no lip sync, no pointing at things in the room.", "The others shout guesses before the timer ends.", "Small group: the actor and the first to guess get a point each. Two teams: your own team guesses and the team gets the point."],
  mafia: ["Everyone gets a secret role on their own phone: Mafia, Doctor, Detective or Villager.", "At night everyone closes their eyes. Mafia pick someone to kill, the Doctor picks someone to protect, the Detective checks one player.", "In the morning the phones say who died, or that the Doctor saved them.", "By day, talk it over and vote one player out. The role is shown when they leave.", "Villagers win when all Mafia are out. Mafia win when they match the villagers in number."],
  imposter: ["Everyone gets the same secret word, except the imposter who only gets the category.", "Go round the group. Each player says one word linked to the secret word.", "The imposter bluffs and tries to work out the word.", "Everyone votes for who they think the imposter is. Catch them and everyone else gets a point. Miss and the imposter gets 2."],
  truth: ["Spin the wheel. It picks one player.", "That player picks truth or dare and gets a prompt.", "Answer the truth or do the dare for a point. They can swap the prompt once if it does not suit the group.", "Skip it and nobody scores. Then spin again."],
  sketch: ["One player is the artist. They pick one of three words and draw it on their phone.", "Everyone else sees the drawing live and types guesses.", "The faster you guess, the more points. The artist gets a point for every player who gets it.", "No letters or numbers in the drawing. Everyone draws once per round."],
  heads: ["Hold the phone on your forehead with the screen facing your friends.", "They give clues for the word on screen without saying the word.", "Tilt the phone down when you get it right, tilt up to pass.", "Get as many as you can before the timer ends. Then the next player goes."],
  trivia: ["Pick a category, how many questions and the time per question.", "Tap an answer. You can change it as often as you like until you tap Lock in, or until time runs out.", "Solo: a right answer is 1 point, and the first right answer locked in gets 2.", "Two teams: a team scores when at least half of it is right."],
  chess: ["Tap a piece, then tap where it goes. Legal squares light up.", "Play the bot at six levels, or pick someone in your room.", "Drag to turn the 3D board, pinch to zoom, or switch to the flat board.", "If the other player leaves you can carry on against the bot. You can resign or ask for a rematch at any time."],
  puzzles: ["Pick a puzzle and a level. In a room everyone gets the same puzzle.", "Word guess: 6 tries at a 5-letter word. Green is the right spot, yellow is in the word but elsewhere.", "Sudoku: every row, column and box needs 1 to 9. Sliding tiles: put the numbers in order.", "Those three are a race: first to finish gets 3 points, then 2, then 1.", "Memory match: take turns flipping two cards. A pair scores a point and you go again."],
  draft: ["Everyone builds a team from the same pool. Once someone has an item, nobody else can have it.", "Auction: everyone starts with $20. The game puts one random item on the block. Going round the table, each player bids higher or passes.", "You can bid any amount up to what you can afford: tap the next price, or jump straight to a higher one.", "Letting the top bidder have it is free. Saying No bid on something nobody has bid on uses one of your 3 skips. With no skips left you have to bid, so nobody can sit and wait for a better pick.", "You must keep $1 for every empty slot, so every team ends full. You get 20 seconds per turn, then it counts as a pass.", "Take turns instead: no money. The order runs forwards then backwards, and you pick from the full list.", "The judge scores each team on hidden ratings. Football and cricket also count career goals, runs, wickets and trophies. Each empty position or category costs 6 points. In the dream builds the room votes too, for a bonus point."],
  whois: ["Two players. You both see the same 24 cards. Each of you secretly picks one to be.", "On your turn, ask one yes or no question from the list. The game answers honestly and greys out everyone who no longer fits.", "Or name who you think it is. Right, and you win the round. Wrong, and you lose it.", "Good questions cut the remaining cards about in half.", "Boards: cartoon faces, footballers, cricketers, singers or actors. The famous boards use names and facts, with no photos."],
  seabattle: ["Two players. You each hide five ships on a 10 by 10 grid: 5, 4, 3, 3 and 2 squares long.", "Place your ships yourself: pick a ship from the list, choose across or down, and tap the square where it starts. Tap a placed ship to lift it. Or tap Shuffle for a random layout.", "Lock in your fleet once all five are placed.", "On your turn, tap a square on their waters and fire. A cross is a hit, a dot is a miss.", "A hit earns another shot. A miss passes the turn.", "Sink all five ships to win the battle."],
  hilo: ["Each question shows two names from the same ranked list, such as Champions League top scorers.", "Tap the one with the bigger number. You can't change your answer.", "Everyone answers at once, with 12 seconds on the clock.", "Each right answer is a point. The numbers are shown after every question."],
  topten: ["You see a ranked list with the numbers showing and the names hidden.", "Type a name and tap Guess. A surname is enough, and spelling has to be close to exact.", "The first player to name an entry gets the point and their name goes beside it.", "When the clock runs out, the names nobody found are shown in grey. Then the host starts the next list."],
  password: ["One player sees the secret password. Their team mates do not.", "The clue giver types a clue of one word only. It can't contain the password.", "Each team mate gets one guess per clue. A wrong guess means another clue, worth one point less.", "One team: giver and guesser both score. Two teams: both givers see the word and the teams take turns, so a wrong guess helps the other side.", "No acting, no pointing and no extra hints out loud."]
};
function howInit() {
  const top = document.querySelector(".top"), steps = HOWTO[GAME && GAME.id]; if (!top || !steps) return;
  let seen = false; try { seen = localStorage.getItem("gn_how_" + GAME.id) === "1"; } catch (e) {}
  const b = el("button", seen ? "" : "new", seen ? "?" : "? How to play"); b.id = "howBtn"; b.type = "button"; b.setAttribute("aria-label", "How to play " + GAME.title);
  const ov = el("div"); ov.id = "how"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
  const card = el("div", "howcard"), prog = el("div", "label"), title = el("h2", "", "How to play"), body = el("p", "howtext"), dots = el("div", "howdots");
  const row = el("div", "row"), back = el("button", "btn-ghost", "Back"), next = el("button", "", "Next"), all = el("button", "howall", "Show all the rules"), list = el("ol", "howlist");
  steps.forEach(s => { dots.appendChild(el("i")); list.appendChild(el("li", "", s)); });
  row.appendChild(back); row.appendChild(next); [prog, title, body, list, dots, row, all].forEach(x => card.appendChild(x)); ov.appendChild(card); document.body.appendChild(ov);
  let i = 0, full = false;
  function paint() {
    prog.textContent = full ? GAME.title : "Step " + (i + 1) + " of " + steps.length; body.textContent = steps[i];
    body.style.display = dots.style.display = full ? "none" : ""; list.style.display = full ? "" : "none";
    [...dots.children].forEach((d, k) => d.className = k === i ? "on" : "");
    back.style.visibility = !full && i > 0 ? "visible" : "hidden"; next.textContent = full || i === steps.length - 1 ? "Got it" : "Next";
    all.textContent = full ? "Show one step at a time" : "Show all the rules";
  }
  function close() { ov.classList.remove("on"); try { localStorage.setItem("gn_how_" + GAME.id, "1"); } catch (e) {} b.textContent = "?"; b.className = ""; }
  b.onclick = () => { i = 0; full = false; paint(); ov.classList.add("on"); };
  next.onclick = () => { if (full || i === steps.length - 1) close(); else { i++; paint(); } };
  back.onclick = () => { if (i > 0) { i--; paint(); } };
  all.onclick = () => { full = !full; paint(); };
  ov.addEventListener("click", e => { if (e.target === ov) close(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && ov.classList.contains("on")) close(); });
  top.insertBefore(b, top.lastElementChild);
}
let feelTurn = null, feelPhase = null;
function feel() {
  let bar = $("#turnBar");
  if (!bar) { bar = el("div"); bar.id = "turnBar"; const top = document.querySelector(".top"); if (top && top.parentNode) top.parentNode.insertBefore(bar, top.nextSibling); else return; }
  const playing = G.phase !== "lobby" && G.phase !== "end" && !(G.waiting || []).includes(me);
  let up = null; try { up = playing && GAME.turn ? GAME.turn() : null; } catch (e) {}
  bar.className = up ? (up === me ? "on mine" : "on") : "";
  bar.textContent = up ? (up === me ? "Your turn" : up + "'s turn") : "";
  const key = up ? up + "|" + (GAME.turnKey ? GAME.turnKey() : "") : null;
  if (key !== feelTurn) { if (up === me && feelTurn !== undefined) { banner("Your turn", GAME.turnHint ? GAME.turnHint() : ""); sfx("turn"); buzz([40, 60, 40]); } feelTurn = key; }
  if (G.phase !== feelPhase) { if (feelPhase && G.phase !== "lobby") sfx("phase"); feelPhase = G.phase; }
}
document.addEventListener("click", e => { const b = e.target.closest && e.target.closest("button, a.game"); if (b && !b.disabled) { initAudio(); sfx("tap"); buzz(8); } }, true);
let audio = null;
function initAudio() { try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); if (audio.state === "suspended") audio.resume(); } catch (e) {} }
function beep(freq, dur, vol) { if (!muted) tone(freq, dur, vol); }
function tone(freq, dur, vol) {
  if (!audio) return;
  try { const o = audio.createOscillator(), g = audio.createGain(); o.frequency.value = freq; const t = audio.currentTime, v = vol || 0.2; o.type = "sine"; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(audio.destination); o.start(t); o.stop(t + dur + 0.02); } catch (e) {}
}
function party(key, on) {
  if (key === partyKey) return; partyKey = key;
  if (!on) return;
  beep(880, 0.15); setTimeout(() => beep(1175, 0.25), 150);
  const c = $("#confetti"); if (!c || !c.getContext) return;
  const x = c.getContext("2d"); if (!x || !window.requestAnimationFrame) return;
  c.width = innerWidth; c.height = innerHeight; c.style.display = "block";
  const cols = ["#ffffff", "#c9c9cf", "#8f8f99", "#e8e8ec", "#55555d", "#fff"];
  const bits = Array.from({ length: 110 }, () => ({ x: Math.random() * c.width, y: -20 - Math.random() * c.height * 0.5, vx: (Math.random() - 0.5) * 5, vy: 2 + Math.random() * 5, s: 5 + Math.random() * 7, r: Math.random() * 6, c: pick(cols) }));
  const t0 = performance.now();
  (function f(now) {
    x.clearRect(0, 0, c.width, c.height);
    bits.forEach(b => { b.x += b.vx; b.y += b.vy; b.vy += 0.05; b.r += 0.2; x.save(); x.translate(b.x, b.y); x.rotate(b.r); x.fillStyle = b.c; x.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2); x.restore(); });
    if (now - t0 < 2600) requestAnimationFrame(f); else { x.clearRect(0, 0, c.width, c.height); c.style.display = "none"; }
  })(t0);
}

/* ---------- keep phones in step ---------- */
function wake() { try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(() => {}); } catch (e) {} }
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible" || !G) return;
  if (isHost) { wake(); verifyHost(); } else Net.pub(topicA(), { a: "hello", from: me, id: uid() });
});
document.addEventListener("pointerdown", initAudio, { once: true });

/* ---------- chat (games opt in with chat: true) ---------- */
let chatLog = [], chatSeen = {}, chatUnread = 0, chatOpen = false, chatLast = 0;
const chatChan = () => GAME.chatChannel ? GAME.chatChannel() : { ch: "all", note: "" };
const chatSees = ch => GAME.chatSees ? GAME.chatSees(ch) : true;
function chatIn(m) {
  if (m && m.id && typeof m.rx === "string") {            // a reaction: floats up the screen, not kept in the chat
    if (chatSeen[m.id]) return; chatSeen[m.id] = 1;
    if (G && chatSees(m.ch || "all") && !(m.ts && Date.now() + offset - m.ts > 15000)) rxFloat(m);
    return;
  }
  if (!m || !m.id || chatSeen[m.id] || typeof m.text !== "string") return;
  chatSeen[m.id] = 1;
  const msg = { from: cleanName(m.from) || "?", text: m.text.slice(0, 200), ch: m.ch || "all" };
  chatLog.push(msg); if (chatLog.length > 80) chatLog.shift();
  if (!chatOpen && msg.from !== me && G && chatSees(msg.ch)) chatUnread++;
  renderChat();
}
function chatSend() {
  const i = $("#chatIn"), text = i.value.trim().slice(0, 200), c = chatChan();
  if (!text || !c.ch || Date.now() - chatLast < 800) return;
  chatLast = Date.now(); i.value = "";
  const m = { id: uid(), from: me, text, ch: c.ch };
  chatIn(m); Net.pub(topicC(), m);
}
function renderChat() {
  if (!GAME || !GAME.chat || !G) return;
  if (GAME.react) $("#rxBtn").style.display = "";
  const box = $("#chat"), c = chatChan();
  box.style.display = ""; box.classList.toggle("open", chatOpen);
  $("#chatBadge").textContent = chatUnread ? "(" + chatUnread + " new)" : chatOpen ? "▾" : "▴";
  $("#chatNote").textContent = c.note || "";
  $("#chatIn").disabled = $("#chatSend").disabled = !c.ch;
  $("#chatIn").placeholder = c.ch ? "Message" : "Chat is closed";
  if (!chatOpen) return;
  const log = $("#chatLog"), stick = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  log.innerHTML = "";
  const rows = chatLog.filter(m => chatSees(m.ch));
  if (!rows.length) log.appendChild(el("p", "hint", "No messages yet. Type below to say hi to the room."));
  rows.forEach(m => {
    const d = el("div", "msg" + (m.from === me ? " mine" : "") + (m.ch !== "all" ? " " + m.ch : ""));
    d.appendChild(el("b", "", (m.ch === "ghost" ? "👻 " : m.ch === "mafia" ? "🔪 " : "") + m.from)); d.appendChild(el("span", "", m.text)); log.appendChild(d);
  });
  if (stick) log.scrollTop = log.scrollHeight;
}

function voteChips(names, done) {      // who has voted and who we are waiting for
  const box = $("#voteWho"); box.innerHTML = "";
  const left = names.filter(p => !done(p));
  names.forEach(p => box.appendChild(el("span", "chip " + (done(p) ? "done" : "todo"), (done(p) ? "✓ " : "… ") + p + (p === me ? " (you)" : ""))));
  $("#voteWait").textContent = left.length ? "Waiting for " + left.join(", ") : "Everyone has voted";
}
function toast(msg) {
  let t = $("#toast"); if (!t) { t = el("div"); t.id = "toast"; document.body.appendChild(t); }
  t.textContent = msg; t.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("on"), 2200);
}

/* ---------- reactions and taunts (games opt in with react: true, needs chat) ---------- */
const RX = {
  "Emoji": ["😂", "😱", "🤔", "👀", "😈", "🤫", "😇", "🙄", "👏", "💀", "🔪", "🤡", "🫣", "😴", "🧐", "🫡", "❤️", "🔥", "😭", "🥶"],
  "Taunts": ["🤥 Liar liar", "🧢 That's cap", "👉😈 It's YOU", "🙋 Not me!", "🐍 Snake", "🕵️ Sus…", "🪦 RIP", "🤐 I know something", "😇 Innocent, promise", "🗳️ Vote already!", "🩺 Doc, where were you?", "🫵😂 Clown move", "⏰ Hurry up", "🍿 Here for the drama", "🧠 Big brain", "🤝 Trust me", "🔪💤 Sleep tight", "👻 Boo from the grave"],
  "Faces": ["ಠ_ಠ", "(╯°□°)╯︵ ┻━┻", "¯\\_(ツ)_/¯", "(ง •̀_•́)ง", "(¬‿¬)", "(ಥ﹏ಥ)", "ʕ•ᴥ•ʔ", "(⌐■_■)", "٩(◕‿◕)۶", "(－‸ლ)", "(ʘ‿ʘ)", "ლ(ಠ益ಠლ)"]
};
let rxTab = "Emoji", rxLast = 0;
function rxInit() {
  document.body.insertAdjacentHTML("beforeend", '<button id="rxBtn" style="display:none" aria-label="Reactions">😀</button><div id="rxTray"><div class="row" id="rxTabs"></div><div id="rxGrid"></div></div>');
  $("#rxBtn").onclick = () => { $("#rxTray").classList.toggle("on"); rxPaint(); };
  Object.keys(RX).forEach(k => { const b = el("button", "opt", k); b.onclick = () => { rxTab = k; rxPaint(); }; $("#rxTabs").appendChild(b); });
}
function rxPaint() {
  [...$("#rxTabs").children].forEach(b => b.classList.toggle("on", b.textContent === rxTab));
  const g = $("#rxGrid"); g.innerHTML = ""; g.className = rxTab === "Emoji" ? "emoji" : "";
  RX[rxTab].forEach(t => { const b = el("button", "btn-ghost", t); b.onclick = () => rxSend(t); g.appendChild(b); });
}
function rxSend(text) {
  const c = chatChan();
  if (!c.ch) return toast(c.note || "Reactions are closed right now");
  if (Date.now() - rxLast < 700) return; rxLast = Date.now();
  const m = { id: uid(), from: me, rx: String(text).slice(0, 40), ch: c.ch, ts: Date.now() + offset };
  chatIn(m); Net.pub(topicC(), m);
  if (rxTab !== "Emoji") $("#rxTray").classList.remove("on");
}
function rxFloat(m) {
  const d = el("div", "rx" + ([...m.rx].length <= 2 ? " solo" : ""));
  d.appendChild(el("span", "", m.rx)); d.appendChild(el("small", "", (m.ch === "ghost" ? "👻 " : m.ch === "mafia" ? "🔪 " : "") + (cleanName(m.from) || "?")));
  d.style.left = (6 + Math.random() * 58) + "%";
  document.body.appendChild(d); setTimeout(() => d.remove(), 3000);
}
