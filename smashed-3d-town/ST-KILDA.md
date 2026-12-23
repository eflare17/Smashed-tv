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
