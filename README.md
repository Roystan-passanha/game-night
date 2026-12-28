# Game Night

Party games that run in the browser. The host creates a room, everyone joins on their own phone with a 5-character code, and scores update live.

Live: https://roystan-passanha.github.io/game-night/

## Games

- **Dumb Charades**: Bollywood, Hollywood or both. A 3D wheel picks who acts, with a time limit per turn. Solo scoring or two teams.
- **Imposter**: everyone gets the same secret word except the imposter, who only sees the category. One clue each, then vote.
- **Truth or Dare**: the wheel picks a player, they choose truth or dare, a point for doing it.
- **Mafia**: the phones are the narrator. Roles are dealt privately, everyone taps at night, the village votes by day.
- **Sketch & Guess**: one player draws on their phone, strokes stream live, everyone else types guesses.
- **Forehead**: phone on your forehead, the group gives clues, tilt down for correct and up to pass.
- **Trivia**: pick a category and answer on your own phone. Solo, everyone for themselves, or two teams.
- **Chess**: a 3D board you can turn, with a flat view too. Play the built-in bot at six levels or someone in the room. `chess-engine.js` is the rules and the bot, checked against standard perft counts.
- **Puzzles**: word guess, sudoku, sliding tiles and memory match in one game. The first three are a race on the same puzzle, memory match is turn by turn. `puzzles.js`.
- **Guess the Password**: one player sees a word and gives one-word clues, team mates guess. One team or two teams taking turns on the same word. `password.js`.
- **Draft**: build a team from a shared pool by snake draft or coin auction. A built-in judge scores hidden ratings and role balance. Pools are in `draftpools.js`, logic in `draft.js`.
- **Who Is It?**: two-player deduction game with yes or no questions. Cartoon faces drawn in code, plus name-only decks of footballers, cricketers, singers and actors. `whois.js`.
- **Higher or Lower** and **Name the Top 10**: both run on the ranked lists in `lists.js` (Champions League scorers, Ballon d'Or wins, cricket records, tallest buildings and more). `hilo.js`, `topten.js`. The same lists feed the Records category in Trivia and the stat pools in Draft.
- **Sea Battle**: two-player ship hunt on a 10 by 10 grid, with a bot opponent. `seabattle.js`.
- Antakshari (planned)

## How it works

Plain HTML, CSS and JavaScript, no build step. `room.js` is the shared room layer (create, join, lobby, scores) and each game is a small file that plugs into it. The wheel uses Three.js with a flat canvas fallback, and GSAP handles the motion. The host phone owns the game state and publishes it after every change; other phones render it and send actions back. The host also writes a heartbeat. If it stops, the next phone in line loads the saved private state and takes over as host. Messages go through a Firebase Realtime Database (`net.js`) using its REST and streaming API, with rules that only allow 5-character room paths.

## Add movies

Edit `movies.js` and add titles to the `bolly` or `holly` list.
