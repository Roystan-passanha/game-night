/* Draft pools. Each entry is "Name:rating" plus, for the sports pools, career numbers the judge also uses.
   Ratings and numbers are the judge's own view, rounded, and stay hidden until the verdict.
   football: Name:rating:career goals:major trophies (league titles, European Cups, World Cups, continental cups)
   cricket:  Name:rating:international runs in thousands:international wickets:ICC titles
   builds:   Name:luxury score. Build pools also get a room vote. */
const DRAFT_POOLS = {
  footballnow: { label: "Football today", unit: "player", kind: "plain", roles: {
    GK: ["Goalkeeper", "Thibaut Courtois:90,Alisson Becker:89,Gianluigi Donnarumma:89,David Raya:87,Emiliano Martinez:87,Jan Oblak:87,Mike Maignan:87,Ederson:86,Marc-Andre ter Stegen:86,Unai Simon:85,Diogo Costa:85,Andre Onana:80,Gregor Kobel:86,Yann Sommer:85,Jordan Pickford:84,Nick Pope:83"],
    DEF: ["Defender", "Virgil van Dijk:90,William Saliba:89,Achraf Hakimi:89,Ruben Dias:88,Gabriel Magalhaes:88,Alessandro Bastoni:88,Nuno Mendes:88,Trent Alexander-Arnold:87,Antonio Rudiger:87,Josko Gvardiol:87,Marquinhos:87,Jules Kounde:87,Theo Hernandez:85,Pau Cubarsi:85,Alphonso Davies:85,Dani Carvajal:85,Reece James:84,Kyle Walker:82,Ibrahima Konate:86,Cristian Romero:86,Federico Dimarco:86,Micky van de Ven:85,Jeremie Frimpong:85,Dayot Upamecano:85,Kim Min-jae:85,Dean Huijsen:85,Marc Cucurella:85,Lisandro Martinez:84,John Stones:84,Andrew Robertson:83"],
    MID: ["Midfielder", "Jude Bellingham:91,Rodri:91,Pedri:91,Federico Valverde:89,Declan Rice:89,Jamal Musiala:89,Florian Wirtz:89,Vitinha:89,Kevin De Bruyne:88,Martin Odegaard:88,Bruno Fernandes:88,Cole Palmer:88,Phil Foden:87,Alexis Mac Allister:87,Moises Caicedo:87,Bernardo Silva:86,Frenkie de Jong:86,Luka Modric:85,Joshua Kimmich:89,Nicolo Barella:88,Dominik Szoboszlai:87,Aurelien Tchouameni:87,Joao Neves:87,Enzo Fernandez:86,Hakan Calhanoglu:86,Dani Olmo:86,Martin Zubimendi:86,Ryan Gravenberch:86,Bruno Guimaraes:86,Eduardo Camavinga:85"],
    FWD: ["Forward", "Kylian Mbappe:93,Erling Haaland:92,Lamine Yamal:92,Vinicius Junior:91,Harry Kane:91,Ousmane Dembele:91,Mohamed Salah:90,Raphinha:90,Bukayo Saka:89,Lionel Messi:88,Lautaro Martinez:88,Julian Alvarez:88,Viktor Gyokeres:88,Alexander Isak:88,Khvicha Kvaratskhelia:88,Robert Lewandowski:87,Rodrygo:86,Cristiano Ronaldo:84,Son Heung-min:84,Neymar:82,Victor Osimhen:88,Michael Olise:88,Rafael Leao:87,Luis Diaz:87,Nico Williams:87,Desire Doue:87,Serhou Guirassy:87,Bryan Mbeumo:86,Marcus Thuram:86,Cody Gakpo:85,Marcus Rashford:84,Antoine Semenyo:84,Darwin Nunez:82"] } },
  football: { label: "Football legends", unit: "player", kind: "football", roles: {
    GK: ["Goalkeeper", "Lev Yashin:94:0:6,Gianluigi Buffon:93:0:12,Manuel Neuer:92:0:15,Iker Casillas:91:0:11,Peter Schmeichel:91:0:8,Oliver Kahn:90:0:9,Thibaut Courtois:89:0:9,Alisson Becker:89:0:5,Ederson:88:0:8,David de Gea:88:0:2,Andre Onana:82:0:3"],
    DEF: ["Defender", "Paolo Maldini:96:30:12,Franz Beckenbauer:96:100:10,Franco Baresi:94:30:9,Sergio Ramos:92:130:13,Cafu:92:30:8,Roberto Carlos:92:110:10,Virgil van Dijk:91:60:5,Philipp Lahm:91:20:10,Fabio Cannavaro:91:20:3,Carles Puyol:90:20:11,Dani Alves:90:60:14,Marcelo:88:60:11,Rio Ferdinand:88:15:7,Thiago Silva:88:40:10,Ruben Dias:88:15:6,Achraf Hakimi:88:50:7,Trent Alexander-Arnold:87:25:4"],
    MID: ["Midfielder", "Zinedine Zidane:97:160:6,Andres Iniesta:95:95:16,Ronaldinho:95:300:7,Michel Platini:95:350:5,Xavi:94:120:15,Luka Modric:93:150:12,Lothar Matthaus:93:230:10,Kevin De Bruyne:92:170:8,Andrea Pirlo:92:90:9,Kaka:92:230:4,Toni Kroos:91:100:14,Rodri:91:50:6,Steven Gerrard:89:210:1,Paul Scholes:89:170:13,Yaya Toure:89:130:6,Jude Bellingham:88:90:2,David Beckham:88:150:9,Frank Lampard:88:300:4,Mesut Ozil:88:115:2,Bruno Fernandes:88:200:0,Pedri:88:30:3,Cole Palmer:87:60:2"],
    FWD: ["Forward", "Lionel Messi:99:850:19,Pele:99:760:11,Cristiano Ronaldo:98:900:13,Diego Maradona:98:350:4,Ronaldo Nazario (R9):97:410:6,Johan Cruyff:97:400:13,Marco van Basten:94:300:9,Eusebio:94:620:12,Thierry Henry:93:410:8,Kylian Mbappe:93:400:8,Robert Lewandowski:92:700:13,Neymar:91:440:9,Erling Haaland:91:300:4,Zlatan Ibrahimovic:91:570:12,Mohamed Salah:91:380:3,Luis Suarez:91:580:8,Karim Benzema:91:500:13,Vinicius Junior:91:130:5,Harry Kane:90:450:1,Lamine Yamal:90:40:3,Wayne Rooney:89:370:6,Son Heung-min:89:300:0,Antoine Griezmann:89:350:1,Bukayo Saka:88:90:0,Sunil Chhetri:78:250:5"] } },
  cricket: { label: "Cricket", unit: "player", kind: "cricket", roles: {
    BAT: ["Batter", "Sachin Tendulkar:98:34.4:201:1,Virat Kohli:96:27.5:9:4,Vivian Richards:96:15.3:150:2,Brian Lara:95:22.4:0:1,Ricky Ponting:94:27.5:0:5,AB de Villiers:94:20:0:0,Sunil Gavaskar:93:13.2:0:1,Rahul Dravid:92:24.2:0:0,Steve Smith:92:17.5:0:3,Rohit Sharma:90:19.7:0:4,Kane Williamson:90:19:0:0,Joe Root:90:21.5:0:1,Virender Sehwag:89:17.3:130:2,Babar Azam:88:14.5:0:1,Chris Gayle:88:19.6:260:3,Hashim Amla:87:18.7:0:0,David Warner:87:18.9:0:3,Sourav Ganguly:86:18.6:130:0,Suryakumar Yadav:84:3.5:0:1,Shubman Gill:82:6:0:1"],
    BOWL: ["Bowler", "Shane Warne:97:0:1001:1,Muttiah Muralitharan:97:0:1347:1,Wasim Akram:96:0:916:1,Glenn McGrath:95:0:949:4,Jasprit Bumrah:94:0:450:1,Dale Steyn:94:0:699:0,Anil Kumble:92:0:956:0,James Anderson:91:0:991:1,Waqar Younis:90:0:789:0,Pat Cummins:90:0:520:3,Rashid Khan:89:0:400:0,Brett Lee:88:0:718:3,Lasith Malinga:88:0:546:1,Mitchell Starc:88:0:700:3,Shoaib Akhtar:87:0:444:0,Kagiso Rabada:87:0:570:0,Trent Boult:86:0:610:0,Zaheer Khan:85:0:610:1,Harbhajan Singh:85:0:711:2,Mohammed Shami:85:0:460:1"],
    AR: ["All-rounder", "Garfield Sobers:97:8:235:0,Jacques Kallis:96:25.5:577:1,Imran Khan:95:7.5:544:1,Kapil Dev:93:9:687:1,Ben Stokes:90:10.5:300:2,Ravichandran Ashwin:90:4.4:765:2,Ravindra Jadeja:89:6.8:600:3,Shakib Al Hasan:88:14.7:710:0,Andrew Flintoff:87:7.3:400:0,Yuvraj Singh:87:11.8:148:2,Shane Watson:86:10.9:291:4,Hardik Pandya:84:4.5:200:2"],
    WK: ["Keeper", "Adam Gilchrist:95:15.4:0:4,MS Dhoni:94:17.3:0:3,Kumar Sangakkara:94:28:0:1,Rishabh Pant:87:6.5:0:2,Jos Buttler:87:12:0:2,Brendon McCullum:87:14.7:0:0,Quinton de Kock:86:13:0:0,Mark Boucher:84:10.5:0:1"] } },
  films: { label: "Bollywood movie night", unit: "film", kind: "plain", roles: {
    ACT: ["Action", "Sholay:97,Border:85,Uri:84,Don (2006):82,Ghajini:81,Pathaan:80,Jawan:80,Agneepath (2012):80,Dhoom 2:79,War:78,Singham:78,Krrish:77"],
    ROM: ["Romance", "Dilwale Dulhania Le Jayenge:96,Jab We Met:89,Kuch Kuch Hota Hai:88,Kal Ho Naa Ho:87,Veer-Zaara:86,Barfi!:86,Yeh Jawaani Hai Deewani:85,Devdas (2002):85,Hum Dil De Chuke Sanam:84,Rockstar:83,Dil To Pagal Hai:80,Aashiqui 2:78"],
    COM: ["Comedy", "3 Idiots:95,Hera Pheri:93,Munna Bhai M.B.B.S.:92,Andaz Apna Apna:91,Jaane Bhi Do Yaaro:90,Chupke Chupke:88,PK:86,Bhool Bhulaiyaa:84,Stree:84,Golmaal:80,Welcome:80,Dhamaal:79"],
    DRA: ["Drama", "Mughal-e-Azam:96,Lagaan:95,Dangal:93,Mother India:93,Taare Zameen Par:92,Rang De Basanti:92,Swades:90,Chak De! India:90,Dil Chahta Hai:90,Zindagi Na Milegi Dobara:89,Queen:87,Gully Boy:85"],
    THR: ["Thriller", "Gangs of Wasseypur:92,Andhadhun:91,Drishyam:89,Kahaani:89,A Wednesday:88,Black Friday:87,Tumbbad:86,Raazi:85,Special 26:84,Article 15:84,Baazigar:84,Talaash:80"] } },
  house: { label: "Dream house", unit: "item", kind: "build", roles: {
    HOME: ["Home", "Hilltop mansion:97,Beach villa:96,Castle:95,Penthouse:94,Bungalow:86,Farmhouse:84,Townhouse:80,Houseboat:78,Two-bedroom apartment:72,Treehouse:70,Tiny cabin:62,Studio apartment:60"],
    LOC: ["Location", "Maldives island:96,Palm Jumeirah:95,Swiss Alps:94,Downtown Dubai:92,New York:92,South Mumbai:90,London:90,Goa beachfront:88,Bali:86,Mangalore coast:82,Bangalore suburb:74,Quiet village:70"],
    OUT: ["Outdoor", "Private beach:97,Infinity pool:95,Swimming pool:88,Rooftop terrace:86,Tennis court:85,Big garden:84,Orchard:78,Barbecue deck:76,Koi pond:72,Small balcony:62"],
    PARK: ["Parking", "Helipad:97,Six-car garage:94,Private jetty:92,Two-car garage:82,Basement parking:78,Covered parking spot:70,Bike shed:58,Street parking:55"],
    IN: ["Inside", "Indoor pool:95,Bowling alley:93,Home cinema:92,Chef's kitchen:90,Games room:88,Home gym:86,Smart home system:86,Wine cellar:85,Library:84,Sauna:84,Walk-in wardrobe:82,Home office:76"],
    EXTRA: ["Extras", "Private chef:90,Rooftop bar:89,Butler:88,Art collection:88,Guest house:86,Security team:84,Solar roof:80,Housekeeper:80,Elevator:78,Pet park:74"] } },
  garage: { label: "Dream garage", unit: "item", kind: "build", roles: {
    SPORT: ["Sports car", "Bugatti Chiron:99,Ferrari SF90:96,Lamborghini Revuelto:96,McLaren 750S:94,Porsche 911:93,Aston Martin DB12:91,Nissan GT-R:89,Chevrolet Corvette:87,Ford Mustang:82,Mazda MX-5:76"],
    SUV: ["SUV", "Rolls-Royce Cullinan:98,Mercedes G-Class:94,Lamborghini Urus:94,Bentley Bentayga:93,Range Rover:92,Toyota Land Cruiser:88,Nissan Patrol:86,Jeep Wrangler:80,Toyota Fortuner:78,Mahindra Thar:74"],
    DAILY: ["Daily car", "Mercedes S-Class:94,Audi A6:86,BMW 3 Series:85,Tesla Model 3:84,Toyota Camry:76,Volkswagen Golf:76,Honda Civic:75,Toyota Corolla:72,Hyundai Creta:70,Maruti Swift:62"],
    BIKE: ["Bike", "Kawasaki Ninja H2:95,Ducati Panigale:94,Suzuki Hayabusa:92,BMW R 1250 GS:89,Harley-Davidson Fat Boy:88,Triumph Bonneville:84,Royal Enfield Bullet:80,KTM Duke:78,Vespa scooter:66,Honda Activa:58"],
    CLASSIC: ["Classic", "Mercedes 300SL Gullwing:97,Aston Martin DB5:96,Jaguar E-Type:94,Porsche 356:90,1960s Ford Mustang:88,Classic Mini Cooper:76,Volkswagen Beetle:74,Hindustan Ambassador:68"],
    EXTRA: ["Garage extras", "Private racetrack:98,Fuel for life:92,Number plate 1:90,Personal driver:86,Mechanic on call:82,Car lift:80,Detailing crew:76,EV fast charger:74"] } },
  holiday: { label: "Dream holiday", unit: "item", kind: "build", roles: {
    DEST: ["Destination", "Maldives:95,Switzerland:94,Tokyo:92,Santorini:92,Paris:90,New York:90,Iceland:90,Rome:89,Sydney:88,Bali:86,Cape Town:86,Phuket:80,Kerala:78,Goa:76"],
    STAY: ["Stay", "Luxury yacht:98,Overwater villa:97,Five-star hotel suite:92,Beach resort:88,Mountain chalet:88,Boutique hotel:82,Homestay:68,Campervan:66,Budget hotel:60,Hostel bunk:45"],
    TRAVEL: ["Getting there", "Private jet:99,First class:94,Business class:88,Luxury train:86,Cruise ship:84,Premium economy:76,Road trip:70,Economy:60"],
    DO: ["Things to do", "Northern lights tour:94,Safari:92,Helicopter tour:92,Skydiving:90,Scuba diving:88,Hot air balloon:86,Skiing:86,Street food tour:82,Theme park:80,Shopping spree:80,Spa day:78,Museum tour:70"],
    FOOD: ["Food", "Michelin-star dinner:95,Private chef:92,Rooftop restaurant:86,Beach barbecue:82,Local family dinner:80,All-inclusive buffet:78,Street food only:68,Instant noodles:40"],
    EXTRA: ["Extras", "Unlimited spending money:98,Extra week off:92,Bring five friends:90,Free upgrades:86,Personal photographer:84,Tour guide:76,Travel insurance:60,No phone signal:55"] } }
};
/* stat pools come straight from the ranked lists: the judge simply adds up the real numbers */
if (typeof LISTS !== "undefined") [["ucl", "Champions League scorers", "Scorer"], ["wcruns", "Cricket World Cup run scorers", "Batter"], ["wickets", "Cricket wicket takers", "Bowler"]].forEach(([k, label, role]) => {
  DRAFT_POOLS[k] = { label, unit: "player", kind: "stat", stat: LISTS[k].unit, roles: { ALL: [role, listItems(k).map(x => x.n + ":" + x.v).join(",")] } };
});
/* flat list for a pool: [{n: name, r: role key, v: rating, s: extra numbers}] in a fixed order, so every phone agrees on the numbers */
function draftItems(key) {
  const out = [], p = DRAFT_POOLS[key];
  Object.keys(p.roles).forEach(r => p.roles[r][1].split(",").forEach(e => { const a = e.split(":"); out.push({ n: a[0], r, v: +a[1], s: a.slice(2).map(Number) }); }));
  return out;
}
/* what the career numbers add on top of the rating, and how to say it. Capped, so a long career helps but does not decide everything. */
function draftBonus(kind, x) {
  if (kind === "football") {
    const g = x.s[0], t = x.s[1], gb = x.r === "FWD" ? Math.min(8, g / 100) : x.r === "MID" ? Math.min(5, g / 60) : 0, tb = Math.min(6, t / 2.5);
    return { b: Math.round(gb + tb), goals: x.r === "FWD" || x.r === "MID" ? g : 0, tro: t, t: (g && x.r !== "GK" ? "about " + g + " goals · " : "") + t + " major " + (t === 1 ? "trophy" : "trophies") };
  }
  if (kind === "cricket") {
    const runs = x.s[0], w = x.s[1], t = x.s[2], bat = x.r !== "BOWL", bowl = x.r === "BOWL" || x.r === "AR";
    const sb = Math.min(6, (bat ? runs / 5 : 0) + (bowl ? w / 150 : 0));
    return { b: Math.round(sb + Math.min(4, t)), tro: t, t: (bat ? "about " + runs + "k runs · " : "") + (bowl ? "about " + w + " wickets · " : "") + t + " ICC " + (t === 1 ? "title" : "titles") };
  }
  return { b: 0, tro: 0, t: "" };
}
