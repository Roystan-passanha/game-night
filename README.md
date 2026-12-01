# Game Night

Party games that run in the browser. The host creates a room, everyone joins on their own phone with a 5-character code, and scores update live.

Live: https://roystan-passanha.github.io/game-night/

## Games

- **Dumb Charades**: Bollywood, Hollywood or both. A 3D wheel picks who acts, with a time limit per turn. Solo scoring or two teams.
- **Imposter**: everyone gets the same secret word except the imposter, who only sees the category. One clue each, then vote.
- **Truth or Dare**: the wheel picks a player, they choose truth or dare, a point for doing it.
- **Mafia**: the phones are the narrator. Roles are dealt privately, everyone taps at night, the village votes by day.
- Heads Up, Taboo, Antakshari (planned)

## How it works

Plain HTML, CSS and JavaScript, no build step. `room.js` is the shared room layer (create, join, lobby, scores) and each game is a small file that plugs into it. The wheel uses Three.js with a flat canvas fallback, and GSAP handles the motion. The host phone owns the game state and publishes it after every change; other phones render it and send actions back. Messages go through the public ntfy.sh relay (`net.js`), which is rate limited and fine for testing. Swap `net.js` for Firebase before a real game night.

## Add movies

Edit `movies.js` and add titles to the `bolly` or `holly` list.
