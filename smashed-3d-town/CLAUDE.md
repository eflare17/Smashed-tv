# Smashed 3D (the town version)

Tyson's browser game: his 2D pixel-art game (Smashed.html, build 332) drawn as an HD-2D 3D world, like Octopath Traveler. Flat pixel sprites, real 3D places, warm lamps, bloom, soft focus at the edges. Look at `look-like-this/` before you draw anything: new places have to look like they came from the same game.

Read `HOW-IT-WORKS.md` for the code and `ST-KILDA.md` for the St Kilda job.

## Where things go
- This folder, `smashed-3d-town/`, is the only place this game's work goes.
- Never touch `smashed-3d/` (his friend is playing that link), `Smashed.html`, `stkilda/`, `godot/` or anything else in the repo.
- GitHub Pages publishes whatever reaches `main`. Work on a branch. Don't merge to `main`, and don't open anything to the public, unless Tyson says so.

## Talking to Tyson
- Plain, short, direct. Australian spelling. No jargon without a few plain words on what it means.
- Give times as real numbers, never "several" or "a while".
- Say straight what isn't right and what hasn't been tested. Never pass off part of a job as the whole thing.
- Tell him when an idea of his won't work well, and what would.
- One thing at a time when he has choices to make.

## Building
- Look up real references for every place before drawing it, and note what you used.
- Write code first. Take pictures at the end of a big step, on one sheet, not after every change.
- Camera only turns left and right (all the way round). It never tilts.
- Every shop and business gets a made-up name and our own sign. No real logos, no real beer brands, no copies of artwork or characters. Tyson's own Fusion Tinting is the only real business in the game.
- Nothing flashes more than 3 times a second.
- Anything with touch controls needs to work on a phone, and nothing should cover the view that can't be hidden.
- Keep the 2D game's own code working. `game/index.html` and `game/view3d.js` are built files: change `src/` and run `python build.py`.
