# TRIVI LORE — Chapter 1: The Awakening

Static site, no build step. Host the folder on any static host (GitHub Pages, Netlify, Cloudflare Pages).
Run locally: `python3 -m http.server 8000`, then open http://localhost:8000

## Edit the story
All text the player reads is in `js/content.js` (examine lines, documents, terminal files, tape captions, ending).

## Leaderboard
Settings are in `js/config.js`. Empty = preview mode (scores stay on the device).
Follow "TRIVI LORE Leaderboard Setup" to connect a free Supabase database and make it public.
Code: `js/leaderboard.js` (data) and `js/boardui.js` (screens).

## Files
- `js/main.js`     title screen, opening sequence, game loop, input, saving, completion card
- `js/story.js`    interactions, time-lock puzzle, Polaroid, terminal, lights-out event, gallery ending, restore
- `js/room.js`     Observation Room B + gallery, mirror window, hidden service door, the figure (recording layer)
- `js/tape.js`     RECOVERED_FILE_001.VHS playback incl. the 8 extra seconds
- `js/ui.js`       captions, documents, dial lock, evidence, terminal
- `js/player.js`   mouse/keyboard + touch controls, collision
- `js/sfx.js`, `js/audio.js`  synthesized sound; `audio/` holds the two PA voice lines
- `js/textures.js` procedural textures · `js/post.js` analog post-processing
- `js/vendor/`     Three.js r170 + addons (MIT)

Progress saves in each player's browser (localStorage key `trivi.ch1`).

## Solution (for testing)
Read the incident notice on the floor → look at the painted mark in the observation window's
reflection (E on the window zooms in) → set the drawer dial to 5:58 → take the key → use the
terminal → play RECOVERED_FILE_001.VHS to the end → go through the service door → examine the monitor.
