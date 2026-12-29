# Word Match

An iPad learning game that works without internet. Tap a word and its picture, or drag between them, and see if you got it right.
Owner: Alma Peterson. Purpose and scope: [docs/brief.md](docs/brief.md).

## Run and test
Needs Node 22+ and Python 3. There is nothing to install.

    npm start    # play at http://localhost:8080
    npm test
    npm run build    # after ANY change in public/: refreshes the offline file list

## Change the game
- Words and levels: `public/words.js` (at least 10 items per level)
- Pictures: `public/art/NAME.svg`
- Hearts and streaks: `rules` at the top of `public/game.js`
- Firework game (prices, coins, sky, length): `public/sky.js`
- Turn features off: `public/flags.js`

## Try things without playing through
Add `?test` to the address (https://almapeterson.github.io/word-match/?test) for buttons that skip a level, open the fireworks and add coins. Nothing is saved, so real progress is safe.

## Put it on an iPad (needs Wi-Fi once)
Address: https://almapeterson.github.io/word-match/ (published from `main` when tests pass)
1. Open the address in Safari. Tap Share, then Add to Home Screen.
2. While still on Wi-Fi, open it **from the new icon** and wait for "Ready to play without internet".
3. Turn on airplane mode and open it again to check.

To update, tap **Check for updates** on the home screen while on Wi-Fi. Progress and the record are kept.
To roll back, publish the earlier commit.

## How it fits together
`words.js` (content) and `game.js` (rules, no screen code) feed `app.js` (screen and taps).
For the firework game, `sky.js` has the rules, `show.js` the one-minute show, `shop.js` the shop, `sprites.js` the pictures and `song.js` the music and booms.
`sw.js` saves every file listed in the generated `precache.js`. Tests are in `test/`.

## Credits
Song: our own short arrangement of the end of the 1812 Overture by Tchaikovsky (public domain), performed by `scripts/make_song.py` with the MuseScore General instruments (MIT, see `public/audio/LICENSE.txt`).

Many pictures are our own: shapes, animals, superheroes, Bible scenes, seasons, some instruments, doors, glasses and apples (`scripts/draw_art.py`). The superhero characters belong to Marvel and DC; this is a free fan-made learning game, not connected to them. Other pictures by [OpenMoji](https://openmoji.org), [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). The app icon is adapted from OpenMoji under the same license.
