/* Draft pools. Each entry is "Name:rating". The rating is the judge's view and stays hidden until the verdict.
   To add a pool, copy one block: a label, what one pick is called, and the roles with their entries. */
const DRAFT_POOLS = {
  cricket: { label: "Cricket legends", unit: "player", roles: {
    BAT: ["Batter", "Sachin Tendulkar:98,Virat Kohli:96,Vivian Richards:96,Brian Lara:95,Ricky Ponting:94,AB de Villiers:94,Sunil Gavaskar:93,Rahul Dravid:92,Steve Smith:92,Rohit Sharma:90,Kane Williamson:90,Joe Root:90,Virender Sehwag:89,Babar Azam:88,Chris Gayle:88,Hashim Amla:87,David Warner:87,Sourav Ganguly:86,Suryakumar Yadav:84,Shubman Gill:82"],
    BOWL: ["Bowler", "Shane Warne:97,Muttiah Muralitharan:97,Wasim Akram:96,Glenn McGrath:95,Jasprit Bumrah:94,Dale Steyn:94,Anil Kumble:92,James Anderson:91,Waqar Younis:90,Pat Cummins:90,Rashid Khan:89,Brett Lee:88,Lasith Malinga:88,Mitchell Starc:88,Shoaib Akhtar:87,Kagiso Rabada:87,Trent Boult:86,Zaheer Khan:85,Harbhajan Singh:85,Mohammed Shami:85"],
    AR: ["All-rounder", "Garfield Sobers:97,Jacques Kallis:96,Imran Khan:95,Kapil Dev:93,Ben Stokes:90,Ravichandran Ashwin:90,Ravindra Jadeja:89,Shakib Al Hasan:88,Andrew Flintoff:87,Yuvraj Singh:87,Shane Watson:86,Hardik Pandya:84"],
    WK: ["Keeper", "Adam Gilchrist:95,MS Dhoni:94,Kumar Sangakkara:94,Rishabh Pant:87,Jos Buttler:87,Brendon McCullum:87,Quinton de Kock:86,Mark Boucher:84"] } },
  football: { label: "Football legends", unit: "player", roles: {
    GK: ["Goalkeeper", "Lev Yashin:94,Gianluigi Buffon:93,Manuel Neuer:92,Iker Casillas:91,Peter Schmeichel:91,Oliver Kahn:90,Thibaut Courtois:89,Alisson Becker:89"],
    DEF: ["Defender", "Paolo Maldini:96,Franz Beckenbauer:96,Franco Baresi:94,Sergio Ramos:92,Cafu:92,Roberto Carlos:92,Virgil van Dijk:91,Philipp Lahm:91,Fabio Cannavaro:91,Carles Puyol:90,Dani Alves:90,Marcelo:88,Rio Ferdinand:88,Thiago Silva:88"],
    MID: ["Midfielder", "Zinedine Zidane:97,Andres Iniesta:95,Ronaldinho:95,Michel Platini:95,Xavi:94,Luka Modric:93,Lothar Matthaus:93,Kevin De Bruyne:92,Andrea Pirlo:92,Kaka:92,Toni Kroos:91,Steven Gerrard:89,Paul Scholes:89,Jude Bellingham:88,David Beckham:88,Frank Lampard:88"],
    FWD: ["Forward", "Lionel Messi:99,Pele:99,Cristiano Ronaldo:98,Diego Maradona:98,Ronaldo Nazario:97,Johan Cruyff:97,Marco van Basten:94,Eusebio:94,Thierry Henry:93,Kylian Mbappe:93,Robert Lewandowski:92,Neymar:91,Erling Haaland:91,Zlatan Ibrahimovic:91,Mohamed Salah:91,Luis Suarez:91,Karim Benzema:91,Harry Kane:90,Wayne Rooney:89,Sunil Chhetri:78"] } },
  films: { label: "Bollywood movie night", unit: "film", roles: {
    ACT: ["Action", "Sholay:97,Border:85,Uri:84,Don (2006):82,Ghajini:81,Pathaan:80,Jawan:80,Agneepath (2012):80,Dhoom 2:79,War:78,Singham:78,Krrish:77"],
    ROM: ["Romance", "Dilwale Dulhania Le Jayenge:96,Jab We Met:89,Kuch Kuch Hota Hai:88,Kal Ho Naa Ho:87,Veer-Zaara:86,Barfi!:86,Yeh Jawaani Hai Deewani:85,Devdas (2002):85,Hum Dil De Chuke Sanam:84,Rockstar:83,Dil To Pagal Hai:80,Aashiqui 2:78"],
    COM: ["Comedy", "3 Idiots:95,Hera Pheri:93,Munna Bhai M.B.B.S.:92,Andaz Apna Apna:91,Jaane Bhi Do Yaaro:90,Chupke Chupke:88,PK:86,Bhool Bhulaiyaa:84,Stree:84,Golmaal:80,Welcome:80,Dhamaal:79"],
    DRA: ["Drama", "Mughal-e-Azam:96,Lagaan:95,Dangal:93,Mother India:93,Taare Zameen Par:92,Rang De Basanti:92,Swades:90,Chak De! India:90,Dil Chahta Hai:90,Zindagi Na Milegi Dobara:89,Queen:87,Gully Boy:85"],
    THR: ["Thriller", "Gangs of Wasseypur:92,Andhadhun:91,Drishyam:89,Kahaani:89,A Wednesday:88,Black Friday:87,Tumbbad:86,Raazi:85,Special 26:84,Article 15:84,Baazigar:84,Talaash:80"] } }
};
/* flat list for a pool: [{n: name, r: role key, v: rating}] in a fixed order, so every phone agrees on the numbers */
function draftItems(key) {
  const out = [], p = DRAFT_POOLS[key];
  Object.keys(p.roles).forEach(r => p.roles[r][1].split(",").forEach(e => { const k = e.lastIndexOf(":"); out.push({ n: e.slice(0, k), r, v: +e.slice(k + 1) }); }));
  return out;
}
