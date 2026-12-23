# How it works

Plain three.js r128 and hand-written scripts. No bundler, no packages in the game itself.

## Files
| File | What it is | How to change it |
|---|---|---|
| `src/Smashed-b332.html` | the 2D game, never edited | leave it |
| `src/patch.py` | the changes made to it, makes `game/index.html` (script tags are here) | edit, then `python build.py` |
| `src/head.js`, `part_build.js`, `mid.js`, `part_post.js`, `tail.js`, `asm.py` | the engine and the lobby, make `game/view3d.js` | edit, then `python build.py` |
| `game/street.js` | Jared's house, High Street, the showroom, the GV, the pool table | edit directly |
| `game/town.js` | the tools every place is built with, walking rules, cameras | edit directly |
| `game/town2.js`, `town3.js`, `town4.js` | roads and mall, lake, skate park and pool centre | edit directly |
| `game/kilda.js` | St Kilda: the tram, ground, walking, cameras, people, rides. See the bottom of ST-KILDA.md | edit directly |
| `game/kilda-*.js` | the places in St Kilda, one file each | edit directly |
| `game/pool8.js` | 8-ball rules, the three locals, bets | edit directly |
| `game/trip.js` to `trip4.js` | the three mushroom trips | edit directly |

Script order matters: three, view3d, town, town2, town3, town4, kilda, kilda-park, kilda-rides, kilda-shore, kilda-pier, kilda-strip, kilda-pub, kilda-cakes, kilda-life, trip, trip2, trip3, trip4, street, pool8. `street.js` calls `V3.buildTown` at the end of its build, so anything that adds to `V3.townParts` has to load before `street.js`.

`python build.py` rebuilds and checks every script. To play it, serve `game/` with any small web server and open `index.html`.

## Sizes and places
- The 2D game's world is in pixels. 1 metre = 44 pixels = 2.2 units in three.js (`U`). A lobby pixel is .05 units.
- Places outside the lobby are drawn in metres inside the street group: x east, z south (towards the camera), ground at y = `F` = -.4.
- Shepparton's origin is pixel (20000, 6000): `V3.SM.mx(px)` and `V3.SM.mz(py)` turn a player's position into metres. It runs from about x -265 to 51 and z -56 to 185.
- `o.x < 3000` means the lobby or arena. Anything past that is outside.
- St Kilda's origin is pixel (40000, 6000): `V3.KM.mx(px)` and `V3.KM.mz(py)`.
- `V3.placeAt(player)` returns `lobby`, `street`, `shop`, `gv`, `kilda` or `kbar` (inside the pub). `mid.js`, `tail.js` and `street.js` check for those names by hand in the camera, fog, cutaway and lights, so a new place name has to be added in each.

## Adding a place
`town.js` gives each part a toolkit: `V3.townParts.push(V => { ... })`. It has:
- `place(name)` returns three bags: `raw` (rough), `pt` (painted), `gl` (glowing; colours above 1 bloom). Each has `box(colour, x, y, z, w, h, d, turn)`, `cyl`, `bar(colour, from, to, radius)`, `put(shape, ...)`. Call `done()` at the end. Everything in a bag becomes one mesh, which is what keeps it fast.
- `shop({x, z, ry, w, d, h, name, wall, sign, ink, awn, kind, seed})`, `house({...})`, `car(...)`, `lampPost`, `bench`, `bin`, `plant`, `gumTree`.
- `pic(w, h, draw)` for a pixel texture, `board(...)` for a sign, `words(...)` for lettering, `lay(points, material, y, holes)` for ground, `grain(material, amount)` for texture on plain colours.
- `leaf(w, h, draw)` for a cut-out that turns with the camera. `many = true` draws hundreds in one go.
- `solid(x0, z0, x1, z1)` stops people walking through. `hide(object, x0, z0, x1, z1, height)` sinks a building when it would block the view.
- `fx('street', x, y, z, colour, strength, distance)` adds a light. The nearest 8 are lit, so put in as many as you like.
- `V3.townTicks.push((now, dt, px, pz, L) => { ... })` runs every frame. Skip the work when the player isn't near.

Where people can walk is the `AREAS` list of overlapping boxes. No box means nobody can go there.

## Two players
The host's copy of the world is the real one. The guest sends key presses and gets positions back. Anything only one person sees (trips, pool) stays on their screen. Cash changes from a guest go to the host: see `V3.pool.pay` and the `pool` message in `src/patch.py`.

## Rules learnt the hard way
- `camera0` in `mid.js` resets the camera every frame before the trip code runs, so don't read the camera's position there and expect last frame's.
- The 8 point lights, 2 spots and shadows are shared. Move them, never add more, or every material recompiles and the game freezes for a moment.
- New materials compile the first time they're seen. `trip2.js` shows how to do that one per frame after loading.
- Walls that are see-through from one side (`FrontSide`) keep the room open to the camera.
- A `//` comment inside a one-line block swallows the rest of the line.

## How heavy it can be
Measured with full lighting: Jared's house about 814 draw calls and 190 thousand triangles, the lake about 700 calls and 670 thousand triangles. Keep any one view under about 900 calls and 700 thousand triangles. Hide what's far away. Phones use the lighter setting (`V3.isFull()` is false): fewer of everything.

## Tests
Once: `cd tests`, `npm install`, `npx playwright install chromium`. Pictures land in `tests/out/`. `GPU=1` uses a real graphics card. `PORT=8124` lets a second one run at the same time; give every agent its own number.

| Command | What it does |
|---|---|
| `node look.js '[["name",null,null,[x,z]]]'` | stand Jared at x, z and take a picture |
| `node walk.js '[["place",x,z],...]'` | walks there on the keys and says if it got stuck |
| `node walk-rules.js`, `camera.js`, `cost.js` | water and ramps, turning the camera, draw calls |
| `node two-players.js`, `two-players-trip.js`, `pool-phone-and-two.js` | host and guest on this machine |
| `node pool-rules.js`, `pool-table.js`, `pool-locals.js 6` | every 8-ball rule, the table, how good the locals are |
| `node phone.js`, `trip-look.js`, `flash.js red` | phone controls, a moment of a trip, the flashing check |
| `node flash-count.js` | checks the flash counter itself on made-up flashes. Run it first: the old counter inside `flash.js` could never count anything, so every all-clear before 23 December 2026 meant nothing |
| `FROM=8@20 FOR=6 SHOTS=1 node flash.js gold` | just 6 seconds of a trip, and pictures of the worst one |
| `node flash-parts.js red blue gold` | whole trips through the flash counter in 8-second pieces, 2 at a time. Use this one: `flash.js` on a whole trip can run out of time |
| `node kilda-flash.js` | the flashing check around St Kilda, and from inside each thing you can do there (`ONE=trams` or `ONE=doing` for some of it) |
| `python sheet.py out/all.jpg a b c d` | puts pictures on one sheet |

## One file to send someone
`python3 pack.py out.html` writes the whole game into one page. It fetches nothing, so it runs from a double-click, in an app's preview, or in a locked-down frame. If a script in `game/` starts fetching something new, pack it there too, or High Street won't load and there'll be no front door. Two players won't connect inside a locked-down frame.
