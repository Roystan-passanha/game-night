/* Ranked lists with real numbers. Used by Higher or Lower, Name the Top 10, the Records category in Trivia, and the stat pools in Draft.
   Each list: title, what the number counts, the group it belongs to, and entries "Name:value" in rank order. An entry can carry
   extra accepted answers after a slash, e.g. "Ronaldo Nazario/r9". The Champions League list is copied from a table the site owner supplied;
   the others are written from memory and rounded where the source figures vary. */
const LISTS = {
  ucl: { top: "Who has the most Champions League goals?", title: "Champions League all-time top scorers", unit: "Champions League goals", group: "football", more: "more",
    items: "Cristiano Ronaldo:140,Lionel Messi:129,Robert Lewandowski:109,Karim Benzema:90,Kylian Mbappe:78,Raul Gonzalez/raul:71,Erling Haaland:63,Harry Kane:58,Thomas Muller/mueller:57,Ruud van Nistelrooy/nistelrooy:56,Mohamed Salah:50,Thierry Henry:50,Alfredo Di Stefano/stefano:49,Andriy Shevchenko/sheva:48,Zlatan Ibrahimovic/zlatan:48" },
  uclgames: { top: "Who has played the most Champions League games?", title: "Champions League games played by its top scorers", unit: "Champions League games", group: "football", more: "more", hiloOnly: true,
    items: "Cristiano Ronaldo:183,Lionel Messi:163,Thomas Muller:163,Karim Benzema:152,Robert Lewandowski:144,Raul Gonzalez:142,Zlatan Ibrahimovic:124,Thierry Henry:112,Kylian Mbappe:104,Andriy Shevchenko:100,Mohamed Salah:98,Harry Kane:74,Ruud van Nistelrooy:73,Erling Haaland:63,Alfredo Di Stefano:58" },
  ballon: { top: "Who has won the most Ballon d'Ors?", title: "Most Ballon d'Or wins", unit: "Ballon d'Or wins", group: "football", more: "more",
    items: "Lionel Messi:8,Cristiano Ronaldo:5,Michel Platini:3,Johan Cruyff/cruijff:3,Marco van Basten/basten:3,Franz Beckenbauer:2,Ronaldo Nazario/r9/ronaldo:2,Alfredo Di Stefano/stefano:2,Kevin Keegan:2,Karl-Heinz Rummenigge:2" },
  uclclubs: { top: "Which club has won the most European Cups?", title: "Clubs with the most European Cups", unit: "European Cup and Champions League titles", group: "football", more: "more",
    items: "Real Madrid/madrid:15,AC Milan/milan:7,Bayern Munich/bayern:6,Liverpool:6,Barcelona/barca:5,Ajax:4,Inter Milan/inter/internazionale:3,Manchester United/man utd/man united/united:3" },
  wcruns: { top: "Who has the most Cricket World Cup runs?", title: "Most runs in the men's Cricket World Cup", unit: "World Cup runs", group: "cricket", more: "more",
    items: "Sachin Tendulkar:2278,Virat Kohli:1795,Ricky Ponting:1743,Rohit Sharma:1575,Kumar Sangakkara:1532,David Warner:1527,Shakib Al Hasan/shakib:1332,Brian Lara:1225,AB de Villiers/abd/de villiers/devilliers:1207,Chris Gayle:1186" },
  wickets: { top: "Who has the most international wickets?", title: "Most international wickets, all formats", unit: "international wickets", group: "cricket", more: "more",
    items: "Muttiah Muralitharan/murali/muralidaran:1347,Shane Warne:1001,James Anderson/jimmy anderson:991,Anil Kumble:956,Glenn McGrath:949,Wasim Akram:916,Stuart Broad:847,Shaun Pollock:829,Waqar Younis/waqar:789,Tim Southee:776" },
  slams: { top: "Who has won the most Grand Slam singles titles?", title: "Most men's Grand Slam singles titles", unit: "Grand Slam singles titles", group: "sport", more: "more",
    items: "Novak Djokovic:24,Rafael Nadal:22,Roger Federer:20,Pete Sampras:14,Roy Emerson:12,Rod Laver:11,Bjorn Borg:11,Bill Tilden:10" },
  buildings: { top: "Which is the tallest?", title: "Tallest buildings in the world", unit: "metres tall", group: "world", more: "taller", ask: "Which is taller?",
    items: "Burj Khalifa/burj:828,Merdeka 118/merdeka:679,Shanghai Tower:632,Makkah Clock Tower/abraj al bait/clock tower/abraj al-bait:601,Ping An Finance Centre/ping an:599,Lotte World Tower/lotte:555,One World Trade Center/one wtc/freedom tower/world trade center:541,Guangzhou CTF Finance Centre/guangzhou ctf:530,Tianjin CTF Finance Centre/tianjin ctf:530,China Zun/citic tower/citic:528" },
  mountains: { top: "Which is the highest?", title: "Highest mountains in the world", unit: "metres high", group: "world", more: "higher", ask: "Which is higher?",
    items: "Mount Everest/everest:8849,K2:8611,Kangchenjunga/kanchenjunga:8586,Lhotse:8516,Makalu:8485,Cho Oyu:8188,Dhaulagiri:8167,Manaslu:8163,Nanga Parbat:8126,Annapurna:8091" },
  people: { top: "Which has the most people?", title: "Countries with the most people", unit: "million people", group: "world", more: "more", ask: "Which has more people?",
    items: "India:1450,China:1410,United States/usa/us/america:345,Indonesia:283,Pakistan:251,Nigeria:233,Brazil:212,Bangladesh:174,Russia:144,Ethiopia:132" },
  planets: { top: "Which is the biggest?", title: "Planets from largest to smallest", unit: "km across", group: "world", more: "bigger", ask: "Which is bigger?",
    items: "Jupiter:139820,Saturn:116460,Uranus:50724,Neptune:49244,Earth:12742,Venus:12104,Mars:6779,Mercury:4879" }
};
const LIST_GROUPS = { all: "Everything", football: "Football", cricket: "Cricket", world: "The world" };
function listItems(key) {                          // [{n, v, alt: [...]}] in rank order
  return LISTS[key].items.split(",").map(e => { const k = e.lastIndexOf(":"), names = e.slice(0, k).split("/"); return { n: names[0], v: +e.slice(k + 1), alt: names.slice(1) }; });
}
function listKeys(group, forHilo) { return Object.keys(LISTS).filter(k => (!group || group === "all" || LISTS[k].group === group) && (forHilo || !LISTS[k].hiloOnly)); }
const listNum = v => v.toLocaleString("en-US");
