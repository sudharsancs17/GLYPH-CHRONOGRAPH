# Glyph Chronograph

A side-scrolling mystery puzzle game in HTML5 Canvas and plain JavaScript. No build step, libraries or downloads.

## Run
Double-click `index.html` (Chrome, Edge or Firefox on a desktop).
Or serve the folder: `python3 -m http.server 8000`, then open http://localhost:8000

## Controls
A/D move · SPACE jump · E interact · Q rewind · F freeze · V vision · I inventory · J journal · ESC pause

## Abilities
| Ability | Key | Cost | Unlocks |
|---|---|---|---|
| Vision | V | drains while on | Level 1 |
| Rewind | Q | 30 | Level 2 |
| Freeze | F | 35, lasts 6 s | Level 4 |

Energy refills when the abilities are idle, and fully after a puzzle or death.

## Saving
Progress is kept in the browser's localStorage: level, checkpoint, puzzles, glyphs, inventory and journal.
Settings > Reset progress erases it. Pause > Restart Level resets just the current level.

## Files
- `js/main.js` game loop, input, level flow, endings
- `js/levels.js` the six layouts, story text, glyph art
- `js/world.js` level state and rendering
- `js/puzzles.js` the seven puzzle types
- `js/player.js`, `physics.js`, `chronograph.js` movement and abilities
- `js/inventory.js`, `journal.js`, `save.js`, `audio.js`, `ui.js`
- `assets/` empty by design: art and sound are generated in code
