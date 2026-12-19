/* Football shirts drawn in code: national team colours, no badges, no photos. Used by Draft and Who Is It? */
const KIT_NAT = {
  ARG: "Lionel Messi|Emiliano Martinez|Cristian Romero|Lisandro Martinez|Alexis Mac Allister|Enzo Fernandez|Lautaro Martinez|Julian Alvarez|Diego Maradona",
  BRA: "Alisson Becker|Ederson|Gabriel Magalhaes|Marquinhos|Bruno Guimaraes|Vinicius Junior|Raphinha|Rodrygo|Neymar|Cafu|Roberto Carlos|Dani Alves|Marcelo|Thiago Silva|Ronaldinho|Kaka|Pele|Ronaldo Nazario (R9)",
  FRA: "Mike Maignan|William Saliba|Jules Kounde|Theo Hernandez|Ibrahima Konate|Dayot Upamecano|Aurelien Tchouameni|Eduardo Camavinga|Kylian Mbappe|Ousmane Dembele|Michael Olise|Desire Doue|Marcus Thuram|Zinedine Zidane|Michel Platini|Thierry Henry|Karim Benzema|Antoine Griezmann",
  ENG: "Jordan Pickford|Nick Pope|Trent Alexander-Arnold|Reece James|Kyle Walker|John Stones|Jude Bellingham|Declan Rice|Cole Palmer|Phil Foden|Harry Kane|Bukayo Saka|Marcus Rashford|Rio Ferdinand|Steven Gerrard|Paul Scholes|David Beckham|Frank Lampard|Wayne Rooney",
  ESP: "David Raya|Unai Simon|Pau Cubarsi|Dani Carvajal|Dean Huijsen|Marc Cucurella|Rodri|Pedri|Dani Olmo|Martin Zubimendi|Lamine Yamal|Nico Williams|Iker Casillas|David de Gea|Sergio Ramos|Carles Puyol|Andres Iniesta|Xavi",
  POR: "Diogo Costa|Ruben Dias|Nuno Mendes|Vitinha|Bruno Fernandes|Bernardo Silva|Joao Neves|Cristiano Ronaldo|Rafael Leao|Eusebio",
  GER: "Marc-Andre ter Stegen|Antonio Rudiger|Jamal Musiala|Florian Wirtz|Joshua Kimmich|Manuel Neuer|Oliver Kahn|Franz Beckenbauer|Philipp Lahm|Lothar Matthaus|Toni Kroos|Mesut Ozil",
  ITA: "Gianluigi Donnarumma|Alessandro Bastoni|Federico Dimarco|Nicolo Barella|Gianluigi Buffon|Paolo Maldini|Franco Baresi|Fabio Cannavaro|Andrea Pirlo",
  NED: "Virgil van Dijk|Micky van de Ven|Jeremie Frimpong|Frenkie de Jong|Ryan Gravenberch|Cody Gakpo|Johan Cruyff|Marco van Basten",
  BEL: "Thibaut Courtois|Kevin De Bruyne", CRO: "Josko Gvardiol|Luka Modric", NOR: "Martin Odegaard|Erling Haaland", URU: "Federico Valverde|Darwin Nunez|Luis Suarez",
  SWE: "Viktor Gyokeres|Alexander Isak|Zlatan Ibrahimovic", KOR: "Kim Min-jae|Son Heung-min", CMR: "Andre Onana|Bryan Mbeumo", SUI: "Yann Sommer|Gregor Kobel",
  MAR: "Achraf Hakimi", CAN: "Alphonso Davies", SVN: "Jan Oblak", SCO: "Andrew Robertson", ECU: "Moises Caicedo", HUN: "Dominik Szoboszlai", TUR: "Hakan Calhanoglu",
  EGY: "Mohamed Salah", GEO: "Khvicha Kvaratskhelia", POL: "Robert Lewandowski", NGA: "Victor Osimhen", COL: "Luis Diaz", GHA: "Antoine Semenyo", GUI: "Serhou Guirassy",
  RUS: "Lev Yashin", DEN: "Peter Schmeichel", CIV: "Yaya Toure", IND: "Sunil Chhetri"
};
/* shirt colour, trim colour, text colour, stripe colour (optional) */
const KIT_COL = { ARG: ["#ffffff", "#75aadb", "#1b2a4a", "#75aadb"], BRA: ["#f7d417", "#1f8a3b", "#12508a"], FRA: ["#1f2f6b", "#ffffff", "#ffffff"], ENG: ["#ffffff", "#1b2a5c", "#1b2a5c"], ESP: ["#c8102e", "#f6c400", "#f6c400"], POR: ["#b01226", "#0b6b3a", "#f6c400"], GER: ["#ffffff", "#111111", "#111111"], ITA: ["#1f5fbf", "#ffffff", "#ffffff"], NED: ["#f36c21", "#111111", "#111111"], BEL: ["#c8102e", "#111111", "#f6c400"], CRO: ["#ffffff", "#d21f2b", "#1b2a5c", "#d21f2b"], NOR: ["#c8102e", "#1b2a5c", "#ffffff"], URU: ["#7fb6e6", "#111111", "#111111"], SWE: ["#f6c400", "#1f4fa0", "#1f4fa0"], KOR: ["#d21f2b", "#111111", "#ffffff"], CMR: ["#0b7a3b", "#d21f2b", "#f6c400"], SUI: ["#d21f2b", "#ffffff", "#ffffff"], MAR: ["#c1272d", "#0b6b3a", "#ffffff"], CAN: ["#d21f2b", "#ffffff", "#ffffff"], SVN: ["#ffffff", "#2a7de1", "#1b2a5c"], SCO: ["#1b2a5c", "#ffffff", "#ffffff"], ECU: ["#f6c400", "#1f4fa0", "#1f4fa0"], HUN: ["#c8102e", "#ffffff", "#ffffff"], TUR: ["#d21f2b", "#ffffff", "#ffffff"], EGY: ["#c8102e", "#111111", "#ffffff"], GEO: ["#ffffff", "#d21f2b", "#d21f2b"], POL: ["#ffffff", "#d21f2b", "#d21f2b"], NGA: ["#0b8a4a", "#ffffff", "#ffffff"], COL: ["#f6c400", "#1b2a5c", "#1b2a5c"], GHA: ["#ffffff", "#111111", "#111111"], GUI: ["#d21f2b", "#f6c400", "#0b6b3a"], RUS: ["#111111", "#f6c400", "#f6c400"], DEN: ["#c8102e", "#ffffff", "#ffffff"], CIV: ["#f58220", "#0b8a4a", "#ffffff"], IND: ["#2a7de1", "#f58220", "#ffffff"] };
const KIT_OF = {}; Object.keys(KIT_NAT).forEach(k => KIT_NAT[k].split("|").forEach(n => { KIT_OF[n] = k; }));
const kitNation = name => KIT_OF[name] || null;
function kitSvg(name, label) {
  const nat = kitNation(name), c = KIT_COL[nat] || ["#3a3a44", "#8e8e97", "#ffffff"], id = "k" + (nat || "x");
  const body = "M30 14 L42 8 Q50 16 58 8 L70 14 L92 30 L82 48 L72 42 L72 98 L28 98 L28 42 L18 48 L8 30 Z";
  let s = '<svg viewBox="0 0 100 110" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><defs><clipPath id="' + id + '"><path d="' + body + '"/></clipPath></defs><path d="' + body + '" fill="' + c[0] + '"/>';
  if (c[3]) s += '<g clip-path="url(#' + id + ')" fill="' + c[3] + '"><rect x="28" y="0" width="9" height="110"/><rect x="45.5" y="0" width="9" height="110"/><rect x="63" y="0" width="9" height="110"/><rect x="0" y="20" width="16" height="40"/><rect x="84" y="20" width="16" height="40"/></g>';
  s += '<path d="M8 30 L18 48 L22 45 L12 27 Z M92 30 L82 48 L78 45 L88 27 Z M42 8 Q50 16 58 8 L62 10 Q50 24 38 10 Z" fill="' + c[1] + '"/><path d="' + body + '" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>';
  if (label) s += '<text x="50" y="70" text-anchor="middle" font-family="Inter Tight,Inter,sans-serif" font-size="' + (label.length > 2 ? 22 : 30) + '" font-weight="700" fill="' + c[2] + '" stroke="' + (c[3] ? c[0] : "none") + '" stroke-width="' + (c[3] ? 5 : 0) + '" paint-order="stroke">' + label + "</text>";
  return s + '<text x="50" y="108" text-anchor="middle" font-family="Inter,sans-serif" font-size="10" font-weight="600" fill="rgba(255,255,255,.7)" letter-spacing="1.5">' + (nat || "") + "</text></svg>";
}
