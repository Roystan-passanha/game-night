/* Guess the Password. One player sees a secret word and gives a one-word clue. Their team mates guess.
   Two teams: both clue givers see the same word and the teams take turns, so a wrong guess helps the other side.
   One team: everyone else guesses. Fewer clues used means more points. */
const PW_WORDS = "anchor,apple,arrow,baby,balloon,banana,bank,beach,beard,bed,bee,bell,bicycle,bird,blanket,boat,bone,book,bottle,bread,bridge,broom,bubble,bucket,butter,butterfly,button,cake,camel,camera,candle,carpet,castle,chain,chair,cheese,chicken,chimney,church,circus,clock,cloud,coconut,coffee,comb,cookie,cricket,crown,curtain,dentist,desert,diamond,doctor,dolphin,donkey,dragon,dream,drum,eagle,egg,elephant,engine,envelope,farmer,feather,fence,finger,fire,flag,flower,forest,fountain,fridge,frog,garden,ghost,giraffe,glove,goat,gold,grape,guitar,hammer,helmet,honey,horse,hospital,ice,island,jacket,jungle,kangaroo,key,king,kitchen,kite,knife,ladder,lamp,laptop,lemon,library,lion,lock,magnet,mango,market,medal,mirror,money,monkey,moon,mosquito,mountain,mouse,museum,mushroom,necklace,needle,nest,nurse,ocean,onion,orange,owl,palace,pancake,parrot,passport,peacock,pencil,penguin,pepper,piano,pillow,pilot,pirate,pizza,planet,pocket,police,potato,prison,pumpkin,puppet,pyramid,queen,rabbit,radio,rain,rainbow,river,robot,rocket,roof,rope,salt,sandwich,school,scissors,shadow,shark,sheep,ship,shoe,shower,singer,skeleton,snake,snow,soap,soldier,spider,spoon,stadium,star,station,storm,sugar,suitcase,sun,swing,sword,taxi,teacher,temple,tent,thunder,ticket,tiger,toilet,tomato,tooth,tower,tractor,traffic,train,treasure,tree,trumpet,tunnel,turtle,umbrella,uniform,village,violin,volcano,waiter,wallet,watch,waterfall,wedding,whale,wheel,whistle,window,winter,wizard,wolf,zebra,zoo".split(",");
const PW_HARD = "alibi,algorithm,ambition,ancestor,anxiety,applause,archive,auction,avalanche,bankrupt,betrayal,blackmail,boycott,bribe,budget,camouflage,ceasefire,census,chaos,charity,climate,coincidence,compromise,conscience,conspiracy,contract,courage,curfew,curiosity,deadline,debate,democracy,destiny,dictator,dilemma,diplomat,disguise,drought,eclipse,economy,ego,election,embargo,empathy,envy,equator,evidence,evolution,exile,famine,fiction,forgery,freedom,friction,galaxy,generation,gossip,gravity,grudge,guilt,habit,harvest,heritage,horizon,hostage,hypnosis,illusion,immunity,inflation,inheritance,instinct,insurance,irony,jealousy,justice,karma,legacy,legend,loophole,loyalty,luck,luxury,memory,migration,miracle,monopoly,mortgage,motive,mutiny,myth,nightmare,nostalgia,oath,orbit,oxygen,paradox,parole,patience,pension,phobia,plagiarism,poverty,prejudice,privacy,promise,propaganda,prophecy,protest,puberty,quarantine,ransom,rebellion,recession,refugee,regret,reputation,revenge,rhythm,riot,ritual,rivalry,rumour,sabotage,sarcasm,scandal,secret,sequel,shortcut,silence,smuggler,strategy,superstition,surrender,suspense,sympathy,talent,temptation,tradition,traitor,treaty,truce,tsunami,vaccine,vacuum,verdict,veto,victory,virus,vote,warranty,wisdom,witness".split(",");
const pwPool = () => (G.level === "hard" ? PW_HARD : G.level === "mixed" ? PW_WORDS.concat(PW_HARD) : PW_WORDS);
const PW_TEAMS = [{ name: "Team Red", cls: "red", color: "#ff6b6b" }, { name: "Team Blue", cls: "blue", color: "#6bb8ff" }];
const pwNorm = s => String(s || "").toLowerCase().replace(/[^a-z]/g, "");
const maxClues = () => (G.mode === "teams" ? 6 : 5);
const pwTeamOf = name => G.teams.findIndex(t => t.members.includes(name));
const pwGuessers = () => G.teams[G.side].members.filter(m => m !== G.givers[G.side]);

function pwMakeTeams() {
  if (G.mode === "teams") { const mixed = shuffle(G.players); G.teams = PW_TEAMS.map(m => ({ ...m, members: [], score: 0 })); mixed.forEach((p, i) => G.teams[i % 2].members.push(p)); }
  else G.teams = [{ name: "Everyone", cls: "", color: "#f4f4f5", members: G.players.slice(), score: 0 }];
}
function pwNewWord() {
  H.usedPw = H.usedPw || []; H.gi = H.gi || [0, 0];
  const all = pwPool(); let fresh = all.filter(w => !H.usedPw.includes(w)); if (!fresh.length) { H.usedPw = []; fresh = all; }
  G.word = pick(fresh); H.usedPw.push(G.word);
  G.n = (G.n || 0) + 1; G.clues = []; G.res = null;
  G.givers = G.teams.map((t, i) => t.members[H.gi[i]++ % t.members.length]);
  G.side = G.mode === "teams" ? (G.n + 1) % 2 : 0;
  G.left = []; G.phase = "clue";
}
/* why a clue is not allowed, or "" when it is fine */
function clueProblem(text) {
  const raw = String(text || "").trim(), c = pwNorm(raw), w = pwNorm(G.word);
  if (!raw) return "Type a clue first.";
  if (/\s/.test(raw)) return "One word only. Take out the space.";
  if (c.length < 2 || c.length > 20 || c.length !== raw.replace(/['-]/g, "").length) return "Use one plain word, letters only.";
  if (c === w || c.includes(w) || (c.length >= 4 && w.includes(c))) return "Your clue can't contain the password.";
  if (G.clues.some(x => pwNorm(x.clue) === c)) return "That clue was already used. Try a different word.";
  return "";
}
function pwEnd(ok, by) {
  const used = G.clues.length, pts = ok ? Math.max(1, maxClues() + 1 - used) : 0, team = G.teams[G.side];
  if (ok) { if (G.mode === "teams") team.score += pts; else { G.scores[by] += pts; G.scores[G.givers[0]] += pts; } }
  G.res = { ok, by: by || null, pts, team: ok ? G.side : -1, used };
  G.phase = "result";
}

Room.init({
  id: "password", title: "Guess the Password 🔑", sub: "You see a secret word. Give your team mate a clue of one word only. Fewer clues, more points.",
  allowNoPhone: false, chat: true, react: true, settings: ["mode", "level", "words"],
  defaults: { mode: "coop", level: "easy", words: 10, teams: [], n: 0, word: null, clues: [], givers: [], side: 0, left: [], res: null },
  canStart() { return G.mode === "teams" ? need(4, "two per team") : need(2); },
  begin() { G.n = 0; H.gi = [0, 0]; pwMakeTeams(); if (G.mode === "teams") G.phase = "teams"; else pwNewWord(); },
  onJoin(name) {
    if (!G.teams.length || G.phase === "lobby") return;
    (G.mode === "teams" && G.teams[1].members.length < G.teams[0].members.length ? G.teams[1] : G.teams[0]).members.push(name);
  },
  standings() { return G.mode === "teams" && G.teams.length ? G.teams.map(t => [t.name, t.score]).sort((a, b) => b[1] - a[1]) : playerStandings(); },
  liveNote() { return "password " + G.n + " of " + G.words; },
  turn() { return G.phase === "clue" ? G.givers[G.side] : G.phase === "guess" ? (G.left.includes(me) ? me : G.left[0]) : null; },
  turnKey() { return G.n + "." + G.clues.length + G.phase; },
  turnHint() { return G.phase === "clue" ? "Give a one-word clue" : "Guess the password"; },
  apply(a, host) {
    switch (a.a) {
      case "reshuffle": if (host && G.phase === "teams") pwMakeTeams(); else return false; break;
      case "go": if (host && G.phase === "teams") pwNewWord(); else return false; break;
      case "clue": {
        if (G.phase !== "clue" || a.from !== G.givers[G.side] || clueProblem(a.text)) return false;
        G.clues.push({ by: a.from, team: G.side, clue: String(a.text).trim().toLowerCase(), guesses: [] });
        G.left = pwGuessers(); G.phase = "guess"; break;
      }
      case "guess": {
        if (G.phase !== "guess" || !G.left.includes(a.from)) return false;
        const text = String(a.text || "").trim().slice(0, 24), ok = pwNorm(text) === pwNorm(G.word); if (!pwNorm(text)) return false;
        G.clues[G.clues.length - 1].guesses.push({ by: a.from, text: text.toLowerCase(), ok });
        G.left = G.left.filter(n => n !== a.from);
        if (ok) pwEnd(true, a.from);
        else if (!G.left.length) { if (G.clues.length >= maxClues()) pwEnd(false); else { if (G.mode === "teams") G.side = 1 - G.side; G.phase = "clue"; } }
        break;
      }
      case "skip": if ((host || G.givers.includes(a.from)) && (G.phase === "clue" || G.phase === "guess")) pwEnd(false); else return false; break;
      case "next": if ((host || G.givers.includes(a.from)) && G.phase === "result") { if (G.n >= G.words) G.phase = "end"; else pwNewWord(); } else return false; break;
      default: return false;
    }
  },
  render() {
    if (G.phase === "teams") {
      const box = $("#teamsBox"); box.innerHTML = "";
      G.teams.forEach(t => { const c = el("div", "card team pop " + t.cls); c.appendChild(el("h3", "", t.name)); const ul = el("ul"); t.members.forEach(m => ul.appendChild(el("li", "", m + (m === me ? " (you)" : "")))); c.appendChild(ul); box.appendChild(c); });
      return show("s-teams");
    }
    const giver = G.givers[G.side], iGive = G.givers.includes(me), myGo = giver === me && G.phase === "clue", over = G.phase === "result", team = G.teams[G.side];
    const iGuess = G.phase === "guess" && G.left.includes(me), tag = $("#pwTag");
    if (G.mode === "teams" && !over) { tag.textContent = team.name + "'s turn"; tag.style.background = team.color; tag.style.display = ""; } else tag.style.display = "none";
    $("#pwCount").textContent = "Password " + G.n + " of " + G.words + " · worth " + Math.max(1, maxClues() - G.clues.length + (G.phase === "guess" || over ? 1 : 0)) + (over ? "" : " now");
    $("#pwWord").textContent = iGive || over ? G.word.toUpperCase() : "? ? ?";
    $("#pwWord").classList.toggle("hid", !(iGive || over));
    $("#pwWordNote").textContent = over ? "" : iGive ? "Only clue givers see this. Keep your screen to yourself." : "Hidden from you. " + G.givers.join(" and ") + " can see it.";
    const list = $("#pwClues"); list.innerHTML = "";
    if (!G.clues.length) list.appendChild(el("p", "sub center", "No clues yet. The first clue is worth the most."));
    G.clues.forEach((c, i) => {
      const row = el("div", "pwrow" + (G.mode === "teams" ? " t" + c.team : ""));
      row.appendChild(el("span", "pwnum", String(i + 1))); const mid = el("div", "pwmid"); mid.appendChild(el("b", "", c.clue.toUpperCase())); mid.appendChild(el("small", "", "clue from " + c.by));
      c.guesses.forEach(g => mid.appendChild(el("span", "chip " + (g.ok ? "done" : "todo"), (g.ok ? "✓ " : "✗ ") + g.by + ": " + g.text)));
      row.appendChild(mid); list.appendChild(row);
    });
    const act = $("#pwAct"), show1 = myGo || iGuess; act.style.display = show1 ? "" : "none";
    if (show1) {
      $("#pwLabel").textContent = myGo ? "Your clue, one word only" : "Your guess for the clue “" + G.clues[G.clues.length - 1].clue.toUpperCase() + "”";
      $("#pwIn").placeholder = myGo ? "e.g. yellow" : "e.g. banana"; $("#pwBtn").textContent = myGo ? "Send clue" : "Guess";
      if (act.dataset.k !== G.n + "." + G.clues.length + G.phase) { act.dataset.k = G.n + "." + G.clues.length + G.phase; $("#pwIn").value = ""; $("#pwErr").textContent = ""; }
    }
    const st = $("#pwStatus");
    if (over) st.textContent = "";
    else if (myGo) st.textContent = "No pointing, no acting, no extra words out loud.";
    else if (iGuess) st.textContent = "You get one guess for this clue.";
    else if (G.phase === "clue") st.textContent = "Waiting for " + giver + " to give a clue" + (G.mode === "teams" ? " to " + team.name : "") + ".";
    else st.textContent = "Waiting for " + G.left.join(", ") + " to guess.";
    const res = $("#pwRes"); res.style.display = over ? "" : "none";
    if (over) {
      const r = G.res;
      $("#pwResTitle").textContent = r.ok ? (r.by === me ? "You got it!" : r.by + " got it!") : "Nobody got it";
      $("#pwResSub").textContent = r.ok ? "+" + r.pts + (G.mode === "teams" ? " for " + G.teams[r.team].name : " each for " + r.by + " and " + G.givers[0]) + ", on clue " + r.used + "." : "The password was " + G.word.toUpperCase() + ".";
      const can = isHost || iGive; $("#nextRound").style.display = can ? "" : "none"; $("#nextRound").textContent = G.n >= G.words ? "See the final scores" : "Next password";
      $("#pwResWait").textContent = can ? "" : "Waiting for " + G.givers.join(" or ") + " to move on.";
      party("pw" + G.n, r.ok && (G.mode !== "teams" || pwTeamOf(me) === r.team));
    }
    $("#pwSkip").style.display = !over && (isHost || iGive) ? "" : "none";
    show("s-pass");
  }
});

function pwSend() {
  const i = $("#pwIn"), t = i.value.trim(), clue = G.phase === "clue";
  if (clue) { const why = clueProblem(t); if (why) { $("#pwErr").textContent = why; buzz(60); return; } }
  else if (!pwNorm(t)) { $("#pwErr").textContent = "Type your guess first."; return; }
  $("#pwErr").textContent = ""; send({ a: clue ? "clue" : "guess", text: t }); i.value = "";
}
$("#pwBtn").onclick = pwSend;
$("#pwIn").addEventListener("keydown", e => { if (e.key === "Enter") pwSend(); });
$("#reshuffle").onclick = () => send({ a: "reshuffle" });
$("#teamsGo").onclick = () => send({ a: "go" });
$("#nextRound").onclick = () => send({ a: "next" });
twoTap($("#pwSkip"), "Tap again to skip this password", () => send({ a: "skip" }));
