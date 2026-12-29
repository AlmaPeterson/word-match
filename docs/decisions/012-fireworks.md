# 012: A minute of fireworks for finishing (2026-12-28)

**Changed by 015:** no more launching, aiming or reload; things explode when tapped.

- **Finishing all 17 levels** plays the end of the 1812 Overture and gives one 60-second firework turn. Then the game starts over at Level 1 with 1 heart. Replaces 007: children now have something to come back for.
- **Kept on each iPad, even after running out of hearts:** coins, upgrades, fireworks, gold medals and an unused turn.
- **Coins:** one for each right answer, and more in the show. The shop can be opened any time; the show only after a win.
- **It never ends:** strength, height and reload have no top level (bursts stop at a biggest size). The sky goes from the town past birds, clouds, planes, the Moon, planets and stars to numbered galaxies. Fireworks after the tenth are generated.
- **Nothing gets hurt:** birds, planes, helicopters, rockets and UFOs fly away when hit.
- No full-screen flashes; fewer sparks and no glow with Reduce Motion on.
- Turn off with `fireworkGame` in `flags.js`.

**Made harder, same day** (the owner found everything too easy to hit): smaller first bursts, targets about twice as fast and changing speed, and rockets take half a second to arrive, so you must aim ahead. A ring marks where each shot will burst. Numbers: `skyRules` in `sky.js`.

**Song:** the owner asked for the end of Tchaikovsky's 1812 Overture. The music (1880) is public domain, but recordings such as the Boston Pops' are not, so we made our own. The theme was checked against two published versions.

**Same day:** a firework explodes on the first thing in its path, so a clear path matters.

**Later the same day:**
- The song is now a recording (`public/audio/finale.mp3`, 1 MB, saved for offline) of our own rock-orchestra version, performed by `scripts/make_song.py` with free sampled instruments. Notes made live in the browser sounded like an old video game. It starts at the first tap, so its last chord lands with the finale.
- For children who found it hard to follow: a moving demo before the first tap, upgrades with pictures and plain words instead of numbers, "Need 5 more" on what they cannot afford, and a "Good pick!" tag.
- Coins from right answers are now seen: a counter while matching, a coin that flies to it, and the total after each level.
