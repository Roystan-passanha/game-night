# Game Night

Party games that run in the browser. One phone, a room full of people, pass the phone around.

Live: https://roystan-passanha.github.io/game-night/

## Games

- **Dumb Charades** (playable): Bollywood, Hollywood or both. Add players, spin the wheel to pick who acts, set a time limit per turn. Small group mode scores each player; two-team mode splits a big group at random and the teams take turns.
- Imposter, Heads Up, Taboo, Antakshari, Truth or Dare wheel (planned)

## How it works

Plain HTML, CSS and JavaScript. No build step, no backend. Player names and used movies are kept in the browser's local storage, so each phone runs its own game.

## Add movies

Edit `movies.js` and add titles to the `bolly` or `holly` list.
