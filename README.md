# Game Night

Party games that run in the browser. The host creates a room, everyone joins on their own phone with a 5-character code, and scores update live.

Live: https://roystan-passanha.github.io/game-night/

## Games

- **Dumb Charades** (playable): Bollywood, Hollywood or both. Add players, spin the wheel to pick who acts, set a time limit per turn. Small group mode scores each player; two-team mode splits a big group at random and the teams take turns.
- Imposter, Heads Up, Taboo, Antakshari, Truth or Dare wheel (planned)

## How it works

Plain HTML, CSS and JavaScript, no build step. The host phone owns the game state and publishes it after every change; other phones render it and send actions back. Messages go through the public ntfy.sh relay (`net.js`), which is rate limited and fine for testing. Swap `net.js` for Firebase before a real game night.

## Add movies

Edit `movies.js` and add titles to the `bolly` or `holly` list.
