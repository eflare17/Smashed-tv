# St Kilda

A shrunken St Kilda you can walk round, in the same style as Shepparton. Real places, in the right order along the water, with the distances squashed.

## Getting there
A tram stop on High Street, outside the GV. E: "TRAM TO ST KILDA". The screen dips to black with a tram bell, and you step off on the Esplanade. The same stop brings you home. Both players can go separately.

## Its own patch of the world
- Origin at pixel (40000, 6000). Same scale as Shepparton. Call the helper `V3.KM` (`mx`, `mz`, like `V3.SM`).
- New place name: `kilda`.
- St Kilda is hidden completely while you're in Shepparton, and the other way round.

## Which way it faces
Turned so inland is up the screen (north, minus z) and the bay is towards the camera (south, plus z). The fronts of the buildings then face you, like High Street does. Turn the camera round and you're looking out over the bay at the sunset, so that view has to be good too.

## The map, in metres
| Place | x | z | Real thing it's based on |
|---|---|---|---|
| Palm gardens with an arch | -118 to -84 | -14 to 7 | Catani Gardens and arch |
| Clock tower garden | -80 to -66 | -8 to 7 | Catani clock tower |
| Tram stop (you arrive here) | -62 | 11 | Esplanade tram stop |
| The big old pub, up on a terrace | -52 to -14 | -22 to 3.5 | Esplanade Hotel |
| The picture palace theatre | -6 to 26 | -26 to 3.5 | Palais Theatre |
| The laughing-face fun park | 34 to 84 | -48 to 3.5 | Luna Park |
| Cake Street, running up the screen | 90 to 106 | -60 to 3.5 | Acland Street |
| Road and tram tracks | -120 to 118 | 7.5 to 16 | Jacka Boulevard and the Esplanade |
| Promenade with palms | -120 to 118 | 16 to 22 | Foreshore walk |
| Sea baths with domes | -56 to -28 | 24 to 37 | St Kilda Sea Baths |
| Beach | -26 to 112 | 22 to 42 | St Kilda Beach |
| Pier, curving out to a kiosk | -76, from 22 | to 96 | The new curved pier (opened December 2024) and heritage kiosk |
| Breakwater and penguin boardwalk | -66 to -30 | 98 to 108 | Little penguin colony |
| The bay | everywhere past the sand | | Port Phillip |

The lead can shift these a few metres to make it work, but settles them before the builders start.

Inside the fun park, real layout from OpenStreetMap, in metres from the middle of the park (x east, z south), park about 135 by 176, so squash it to fit: carousel (12, -3), Enterprise (40, -3), Spider (28, -24), Twin Dragon (16, -46), Sky Rider (25, 14), Power Surge (24, 34), Speedy Beetle (-29, 28), drop tower (-44, 65), Supernova (-29, 75), Pharaoh (-44, 85). The wooden scenic railway runs right round the edge. Fuller data: `../godot/data/stkilda/luna.json`. The voxel game's versions of the rides are in `../godot/scripts/voxel/stkilda/map/` (`sk_scenic_railway.gd`, `sk_luna_rides.gd`): use them for shapes and layout, not for the look. Map data is from OpenStreetMap contributors, so credit them in the README.

## Names
All made up, all our own signs. Suggestions: MOONY PARK, THE SPLANNO (pub), THE GRAND PALAVER (theatre), CAKE STREET with shops like SLICE OF LIFE and CUSTARD'S LAST STAND, THE SALTY DOME (baths), PIER PRESSURE (kiosk). The laughing face must be our own design, not a copy of the real one.

## The mood
Just after sunset. The sky still orange and pink over the bay, deep blue inland. Fairy lights on the coaster, the face lit up, bulbs round the theatre sign, palms with lights round the trunks, all of it reflecting in wet sand and water. Same warm lamps as High Street.

## Something to do in each place
One small, finished thing each. Finished beats clever.
- **Fun park**: pay to get in with Smashed cash ($20). Ride the wooden coaster all the way round (camera follows the train). Laughing clowns: 5 balls, small cash prizes. The carousel you can hop on.
- **Pier and beach**: hot chips against the seagulls. Buy chips at the kiosk, keep the gulls off them, get paid for what's left. Penguins come up the rocks if you stand still.
- **Pub and theatre**: the pub's front bar is a room you can walk into, with a band on. Get up on stage and the crowd carries you.
- **Cake Street**: cake windows worth stopping at, and an eating contest against a local for a bet, using the way the pool bets work.

Leave alone for now: selling anything, the farm, fighting, digging, new characters to play as.

## Who builds what
Each builder writes only their own file. Nobody else touches it.

| Who | File | Gets |
|---|---|---|
| Lead | `game/kilda.js`, plus the hooks in `src/` and `street.js` | travel, ground, roads, tram line, sea level, walking areas, zones, cameras, lights, putting it all together |
| Moony | `game/kilda-park.js` | the fun park |
| Shore | `game/kilda-shore.js` | bay, sand, pier, kiosk, baths, penguins, gulls, sunset sky |
| Strip | `game/kilda-strip.js` | pub and its inside, theatre, clock tower, palm gardens, tram |
| Cakes | `game/kilda-cakes.js` | Cake Street, its shops, trams at the end of the line |
| Life (after those) | `game/kilda-life.js` | people strolling, buskers, bin chickens, sounds for each place |
| Checker (last) | `tests/kilda-*.js` only | tries to break it; writes down faults, doesn't fix them |

## Done means
1. You can catch the tram both ways, alone and with a mate, and starting a run from St Kilda still works.
2. Every place in the map table can be walked to on the keys, and nobody ends up in the water or stuck.
3. Each place looks right from the front, from behind, and on a phone.
4. No view is over the limits in `HOW-IT-WORKS.md`.
5. Shepparton, the pool, the trips and the arena still pass their tests.
6. One sheet of pictures per place, next to the real photos it was based on, with a straight list of what isn't right.

---

# Settled by the lead: where everything is, and how to plug in

Written after the bones were built and walked. Where this disagrees with anything above, this wins.

## Who builds what now
Tyson asked for a mega swarm, so the two biggest jobs were split. Seven builders, one file each, one port each.

| Who | File | Parts start with | Port | Owns |
|---|---|---|---|---|
| Moony | `game/kilda-park.js` | `park` | 8131 | the fun park's outside: face gate, walls, the wooden coaster round the edge and riding it, the $20 gate |
| Rides | `game/kilda-rides.js` | `rides` | 8132 | everything inside the park: carousel (hop on), laughing clowns, the other rides, stalls, the ground in there |
| Shore | `game/kilda-shore.js` | `shore` | 8133 | sky and sunset, the bay, sand and wet sand, the sea baths, things on the beach and promenade |
| Pier | `game/kilda-pier.js` | `pier` | 8134 | pier, kiosk, breakwater, penguins, chips against the seagulls |
| Strip | `game/kilda-strip.js` | `strip` | 8135 | theatre, clock tower, palm gardens and arch, the trams on the tracks |
| Pub | `game/kilda-pub.js` | `pub` | 8136 | the pub outside, its front bar inside, the band, the crowd carrying you |
| Cakes | `game/kilda-cakes.js` | `cakes` | 8137 | Cake Street, its shops, the end of the tram line, the eating contest |
| Life (after) | `game/kilda-life.js` | `life` | 8138 | people, buskers, bin chickens, sounds |

## Final positions, in metres
x east, z south (towards the camera and the bay). The ground is y = `F` (-.4). Heights below are above the road.

| Place | Spot (x0, z0 to x1, z1) | Walk there now | Notes |
|---|---|---|---|
| Footpath | -120, 3.6 to 118, 7.5 | yes | lamps every 20 m at z 6.9 (x -100, -80, ... 120), but none at 60 (the fun park's mouth) and the one at 100 is at 107.6 (clear of Cake Street) |
| Road and tracks | 7.5 to 16 | yes | tram tracks centred on z 10 and z 13.4 |
| Promenade | 16 to 22.4 | yes | lamps at z 16.7 (x -110, -90, ...), palms at z 21.3 every 15 m from x -114 |
| Tram stop | -62, 11 | yes | E goes home. Keep 2 m clear round it |
| Palm gardens | -118, -14 to -82, 5 | yes | |
| Clock tower garden | -84, -8 to -66, 5 | yes | grey box for the tower -75, -3 to -71, 1 |
| Pub | -52, -22 to -14, 3 | no (building) | its terrace may come forward to z 3. Inside room: draw it at -50, -62 to -20, -40 |
| Theatre | -6, -26 to 26, 3 | no (building) | |
| Fun park, all of it | 34, -48 to 84, 3 | no | coaster station inside at 40.5, -26 to 44, -10: Rides keeps that clear |
| Fun park, the edge (Moony) | the outer 6 m on each side, and z -7 to 3 at the front | no | coaster, walls, face. Gate in the middle at x 59 |
| Fun park, inside (Rides) | 40.5, -41.5 to 77.5, -7 | Moony adds it | keep x 55 to 63, z -14 to -7 clear: you arrive there |
| Cake Street | road and footpaths 90, -60 to 106, 5 | yes | shops 84.3 to 90 on the west (the fun park's wall is at 84), 106 to 117 on the east |
| Sea baths | -56, 24 to -28, 37 | no (building) | stands over the water, front door on the promenade side at z 24 |
| Beach | -26, 20.6 to 112, 42.4 | yes | slopes from 0 at z 24 to -1.1 at z 42. Water's edge about z 42 |
| The bay | sea level -1.1 (`V.SEA` is its y) | no | |
| Pier | the curve in `V3.kilda.PIER`, 4.6 m wide, from -76, 20 to -76, 90 | yes | deck level with the promenade (height 0) |
| Kiosk end | -84, 88 to -67, 99 | yes | grey kiosk -80, 91 to -73, 96 |
| Penguin boardwalk | -69, 97 to -63, 101 to -50, 103 to -32, 103, 3.8 m wide | yes | rocks either side of it |

## How a builder plugs in
```js
{
V3.kildaParts.push({
  name: 'park',               // start it with your own word. You can push more than one part: 'park', 'park-coaster'
  box: [34, -48, 84, 3],      // the part is hidden when you're more than `far` metres from this box
  far: 70,                    // lower it for small things (45 for detail that only matters up close)
  replaces: ['park'],         // which grey things of mine to leave out: gardens, clock, pub, theatre, park, cakes, baths, kiosk, sand, sea
  build(V) { const b = V.place('park'); b.raw.box(0x884422, 50, V.F, -3, 4, 6, 2); b.done(); },
});
}
```
Files load in this order: town4, kilda, park, rides, shore, pier, strip, pub, cakes, life, then street. If your part throws an error, only your part is missing and the console says so.

`V` has everything in the town.js toolkit (listed in HOW-IT-WORKS.md; read `V3.townKit` for the details), in St Kilda metres, plus:

**Where you can walk.** No area means nobody can go there. Areas have to overlap by 1.2 m or more to walk from one to the next.
- `V.area(x0, z0, x1, z1)`, `V.path([[x, z], ...], halfWidth)`: walkable. Both hand back an object: set `.off = true` to close it.
- `V.solid(x0, z0, x1, z1)`, `V.round(x, z, r)`: in the way. `V.solidFn(() => ({ x, z, r }))` for something that moves: work its spot out from `V.clock()`, so both players' games agree.
- `V.height([x0, z0, x1, z1], y)`: ground height there. `y` is metres, or a function of (x, z) for a ramp or steps (hand back null for "not here"). People step up and drop down smoothly.

**What you see.**
- `V.zone('NAME', box)`: the big name when you walk in. (Outside, only `clamp` still counts: see Decisions.) `V.cam(box, { D, p, pb, y, rg, clamp })`: the camera in that box. `D` distance (48), `p` how steeply it looks down (.29), `pb` the same when turned right round (.15), `y` the height it looks at (5.4), `rg` how deep the sharp part is (10). `clamp` [x0, z0, x1, z1] keeps the middle of the view inside a box.
- `V.fx('kilda', x, y, z, colour, strength, distance)`: a light (y here is a real y: use `V.F + h`). The nearest 8 are lit. `V.lampPost(b, x, z, { h })` also casts shadows. Never make a new three.js light.
- `V.hide(object, x0, z0, x1, z1, h)`: sinks it when it's between you and the camera. Anything taller than about 2 m that you can walk behind needs this, and the camera goes all the way round.
- `V.palm(b, x, z, height, { fat, lit, y, solid })`: all the palms are one draw. `V.crowd(list, { solid, glow, max, cell, draw })`: people, all in one draw. Each is `{ x, z, y, f, flip, h, hide, look }`; `f` is 0 standing, 1 and 2 walking, 3 sitting, 4 arms up; `look` is any of `skin` 0 to 3, `top`, `legs`, `hair`, `shoes`, `style` (short, long, bun, mullet, afro, mohawk, bald), `hat` ['cap' | 'beanie' | 'wide' | 'chef' | 'boater', colour], `beard`, `mo`, `shades`, `apron`, `vest`, `stripe`, `badge`, `dress`, `short`, `sleeve`, `belly`, `slim`, `wide`, `hold` ['cup' | 'icecream' | 'chips' | 'beer' | 'balloon', colour]. Change x, z, f and so on whenever you like. With your own `draw(g, x, y, look, frame, w, h)` and `cell` [w, h] it draws birds, penguins or anything else.
- `V.text(g, words, x, y, { size, c, align })` for the HUD. The HUD is 860 wide and 520 high on every screen.

**Things to do.** Two kinds of E:
- `V.door({ at: [x, z], r, label, when(p), go(p, h) })`: moves a player or takes cash as they go through. It runs on the host for whoever pressed E, so it works for both. `h.to(x, z)` moves them, `h.cash(-20)` takes money and says false if they haven't got it.
- `V.act({ at, r, label, when(p), go(p) })`: starts something on your own screen only. `at` and `label` can be functions.
- `V.start({ ... })` puts you in a ride or a game: you stop walking, and the bottom bar goes away. All optional: `tick(dt, now)`, `cam(dt)` giving `{ p: [x, y, z], t: [x, y, z], rg, roll, fov }` in metres (`fov` is how wide the view is, 28 degrees if left out; it goes back by itself), `hud(g)`, `buttons()` giving `[{ x, y, w, h, t, f }]`, `down(q, e)`, `move(q, e, held)`, `up(q, e)` for the mouse or a finger in HUD spots, `key(k)` (say true if you used it), `keyup(k)`, `hideMe: true`, `exit` (the words on the way-out button, or false), `leave()` (say false to refuse), `end()`. `V.stop()` ends it. E, Escape and the button all get you off. It ends by itself if a run starts.
- `V.seat({ x, z, h })` every frame while you're on something draws you there, on your mate's screen too. `V.seat(null)` puts you back. Leaving a ride does that for you.
- `V.moveMe(x, z)` puts you down somewhere else when you get off (up to 30 m from where you got on, and somewhere you can stand). It works for the guest too.
- `V.coins()`, `V.pay(amount)` (minus takes; it reaches the host), `V.say('YOU WIN $20')`, `V.tone(seconds, from, to, volume, 'sine')`, `V.noise(seconds, pitch, q, volume, 'lowpass', endPitch)`, `V.hear(x, z, metres)` 0 to 1 for how close you are.
- `V.tick((now, dt, x, z, L) => {}, always)` every frame, only while your part is showing unless `always`. `V.hud(g => {}, always)` the same for the HUD. `V.at(x, y, z)` gives the HUD spot of a place.
- `V.clock()` is the host's clock: use it for anything that moves by itself (trams, rides), so both players see the same.
- `V.room({ box, areas, cam, hemi, hemiI, spots })` hands back a second toolkit for an inside room. Get people in and out with `V.door`.

## Rules for every builder
- Only write your own file. Need something changed anywhere else? Message the lead, and carry on with what you can.
- Nobody but the lead commits, or runs `build.py` (your file isn't a built file, so you don't need it).
- **Weight.** `node kilda-cost.js` with only your part on and without it: yours should add under 250 calls and 180 thousand triangles to any view (the ground on its own is about 120 and 80). Put things in bags. A new mesh costs about 4 to 10 calls. The toolkit does some of the trimming for you: big bags throw shadows from a rough copy, tiny balls and thin bars get fewer sides, and `place(...).done()` cuts a big place into 22 m squares so what's off the screen isn't drawn. So use `V.place` for anything big and still, and leave `castShadow` alone.
- Nothing flashes more than 3 times a second. No new lights. No real names, logos, beers or artwork.
- It has to look right from the front, from behind, along the street both ways, and work with a thumb on a phone.

## Testing (run from `tests/`, with your own PORT)
Three tests run at once on this machine and the rest queue, so ask for several pictures in one go. `ONLY=park` leaves out everyone else's work and is quicker. Allow 5 minutes for a run when it's busy.
- `PORT=8131 ONLY=park node kilda-look.js '[["pk_front",59,12,0],["pk_back",59,12,3.14]]'` pictures (start names with your own letters). See the top of the file for the free camera, phones, and running code first.
- `PORT=8131 node kilda-walk.js '[["gate",59,5],...]'`, `node kilda-cost.js '[["gate",59,12,0],...]'`, `PEER=9131 node kilda-two.js`.
- `python sheet.py out/pk_all.jpg pk_front pk_back` puts pictures on one sheet.

## Decisions
- The branch `smashed-3d-town` wasn't on GitHub, only the zip. The zip was unpacked into `smashed-3d-town/` on a branch made from the latest `main`, called `claude/smashed-3d-stkilda`.
- Seven builders instead of four, after Tyson said "mega swarm". Moony was split into Moony and Rides, Shore into Shore and Pier, Strip into Strip and Pub. Still one file each.
- The tram stop is on High Street just left of the GV's front door, at -57.6, 8.7.
- The beach starts at z 20.6, not 22, so you can step onto it from the promenade.
- `town.js`'s toolkit was moved into `V3.townKit` so St Kilda can use it. Shepparton comes out the same.
- Inside the pub is a real room, built away behind the pub where nobody sees it.
- Costs are counted over two frames, the way `cost.js` always has. The 900 and 700 thousand limits were set that way.
- `camera.js`'s "shots go to the pointer from behind" fails on this slow machine with Tyson's untouched copy too (the third shot doesn't leave in time). Not caused by St Kilda; try it on a real PC.
- Cake Street's west shops are 5.7 m deep, not 10: the first table overlapped them with the fun park.
- Turned round to the bay, the camera looks down only .09 (was .15), so the sunset fills the top third.
- `ONLY=` is now set before the page loads. Before that it often built every part anyway, so one part's fault showed up in everyone's pictures.
- Weight is handled in the toolkit (`slim` in kilda.js), not place by place. Before it, 11 of 17 views were over the limit (the park gate was 1.25 million triangles). After it, all 19 views measured were inside, the park gate the heaviest at 604 calls and 594 thousand.
- Nobody has compared any of this with real photos. Tyson allowed the photo sites, but Wikimedia answers "too many requests" to every try from this cloud machine, even one request on its own after a two hour rest, so we stopped asking. Places were built from written descriptions, map data and search summaries (the fun park's face from Tyson's own voxel game).
- Tyson saw the first laughing face (a ginger showman in a straw hat) and wanted it more like the one he made in his voxel game. It's been redone from that: cream moon face, sunburst, red, yellow and blue towers with silver domes, laughing more than his did. The sign says MOONY PARK.
- The fan of black rays out the front stops at the kerb. His is a half circle 14 m deep; here the road and the tram tracks are in the way.
- Anything between the camera and Jared goes see-through just around him, and anything looming right at the camera fades out (`addPeek` in `src/head.js`). It works by itself on every normal material; put `noPeek: true` in a material's `userData` to leave it out.
- Beat someone at the eating contest and they're too full to go again for 5 minutes, so nobody can farm Nanna Vera.
- A building that ducks out of the way leaves its flat roof on the ground on purpose, as in Shepparton: it shows where the walls still are.
- `tests/kilda-fence.js` tries every step from the street and from inside the fun park: nobody gets in without the gate, every place can be reached, and there's nowhere to get trapped. Run it again after moving anything solid.
- To keep the picture light: big shapes swap to a simpler copy of themselves past 40 m and again past 66 m (`simple` and `farTick` in `kilda.js`; put `noFar` in a material's userData to keep a shape out of it), the two nearest lamps take turns doing their shadows, and `tests/kilda-sweep.js` measures the weight from all over.
- Nothing flashes more than 3 times a second, and now it's really measured. A tram's windows blur into one streak above 5 m a second (`streak` in `kilda-strip.js`). In the trips your eyes lag by 5 to 11 hundredths of a second (`V3.tripLag` in `trip2.js`), which is what stops the patterns flashing as they rush past. All of red, blue and gold measured on 23 December 2026, in 8-second pieces at a steady 20 pictures a second: 3 a second at most anywhere. That's with nobody turning the view. If you change a trip's speed, patterns or lag, run `flash-parts.js` again.
- Nobody keeps a seat they're not in (`tidySeats` in `kilda.js`): someone who dropped out mid-ride used to come back to doors that wouldn't open. `kilda-drop.js` tests it.
- Life painted two crossings on the road, at x 55 and x -61.3, for the people waiting to cross.
- If a run starts while you're halfway through a paid game, nobody's paid. His game wipes everyone's coins at the start of a run anyway, so nothing's lost, and the host can't carry winnings in.
- On the coaster, the carousel and the crowd carry your eyes lag too, so what whizzes past turns into soft streaks. You and what you're riding stay sharp. Any ride can have it: put `lag: .13` (seconds) in `V.start({ ... })`, and `sharp: [x, z, how far round]` in metres to say what stays clear. The coaster has its own, in `kilda-park.js`.
- Fast trains on the coaster smear into one ribbon of their own colours when they cross your view, the way the trams do.
- Swat at nothing in the chips game and you can't swat for a bit, longer each time. Hammering the keys without looking used to make money; now it loses about $5 a go, and playing it carefully still makes about $7.
- Behind the gardens and the clock there's a back street of flats, terraces, a hotel and a milk bar. You can't walk to it. It's there so the world doesn't stop at a black edge.
- When a palm's top folds out of your way, its trunk goes down to a stump with it.
- The game draws 260 units deep. On an upright phone zoomed right out the camera sits further back than that, so in St Kilda it stretches to fit (`reach` in `kilda.js`), and goes back when you leave.
- Doors put you down further than their own reach from where they open, so pressing E twice never takes you straight back through (the fun park's used to charge $20 again).
- Another go at the chips or the clowns is Y, not Space. Space is what you've been hammering all game.
- K and L turn the camera, everywhere in the game, and X still straightens it. Getting off the tram tells you the bay's behind you, and there's a signpost by the stop.
- On a phone what E does is written twice as big upright and a third bigger sideways, over your head and on the round button (`V3.hs` in `src/patch.py`). That's in Shepparton too.
- A place can say its name only when you're looking at it: `V.zone(name, box, face)`, with `face` the way you'd be looking.
- The host closing the game takes player 2 off whatever they're on within about a second, and the menu's back. If the host's computer crashes instead, it took longer than a minute to notice when tried. That's the connection itself, same as in the first game.

- The camera outside is one distance (22 m) and one angle everywhere, because Tyson said it zoomed in and out all the time. The screen holds still while he's within 2.5 m of the middle (1.2 m towards or away; `SLACK` in `kilda.js`), then slides. Only Z zooms. Z pulled right back fits a whole building on the Esplanade. `V.cam`'s D, p, pb, y and rg no longer do anything outside, only `clamp`; rides, games and rooms keep their own cameras. `tests/kilda-cam.js` checks it.

## Still to fix (lead's list for joining up)
- On an upright phone facing the bay, the bottom quarter of the picture is plain dark ground.
- The gulls going for Kev's chips: one square of the picture in 1296 can flash 4 times a second when several cross in the same spot.
- Coaster on an upright phone: one square in 1296 goes over 3 a second, twice, for a quarter of a second or less.
- Turning the camera fast makes lights slide past quicker than 3 a second. Nothing's blinking, but it hasn't been compared with High Street.
- Nobody has heard any of the sound: band, organ, laughs, waves, bell, gulls, buskers, chatter. Loudness is only measured.
- People brush through each other and the bin chickens now and then. With two players side by side, a walker can step round a different side on each screen for a moment.
