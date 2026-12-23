# Smashed 3D
The 2D game (Smashed.html) runs unchanged; view3d.js draws it in 3D.
- street.js: Jared's house, High Street, the showroom, the GV, pool (physics, cue, table)
- town.js: the shrunken Shepparton's tools: ground, walking rules, lake shape, ramps, cameras, cows' names
- town2.js: roads, Wyndham Street, Maude Street Mall. town3.js: the lake, its mirror water, sheds, ducks. town4.js: skate park, pool centre, back lane, playground, cows
Made-up names on purpose: AQUAGROOVES, SHEPP PICTURES, every shop in the mall. The cow patterns are ours too.

## The mushrooms
Three in the bottom left of the lobby: E (or the button on a phone) eats one. First person, about a minute each, on your own screen only; anyone you're playing with just sees you wander about. Hold X (OUT on a phone) to come down early. Eaten ones grow back after 20 seconds. Starting a run ends a trip.
- **Red**: the walls breathe and melt, the floor turns to glass with wooden things living under it, a hallway that wasn't there, somebody behind you, and the room flips over.
- **Blue**: the room comes apart in slabs, a tunnel, and a city of tiny Jareds round a giant mushroom that's looking at you.
- **Gold**: the walls blow away as little blocks and the rug flies you to a palace.
`trip.js` has the bending room and first person, `trip2.js` the red one, `trip3.js` the blue one, `trip4.js` the gold one. How long each part lasts is the `TRIPS` list at the top of `trip.js`. Nothing's meant to flash more than 3 times a second.

## Pool at the GV
E at a table (or next to one of the locals) asks who you're playing: Dazza (easy), Shaz (handy) or Old Merv (hard), three bets each, or practise by yourself. Bets come out of the same Smashed cash as everything else. Leaving halfway costs you the bet; a run starting calls it off.
Pub rules: first ball in decides smalls (1 to 7) or bigs (9 to 15); hit one of your own first; a foul gives the other player two shots, and if the white went in they put it anywhere behind the line; black early, or with a foul, loses; black on the break is racked again; no calling pockets; winner breaks.
Your balls have a gold ring and theirs a blue one, the same colours as the two boards up top. B swaps to plain reds and yellows. `street.js` has the table and cue, `pool8.js` the game, the locals and how they think. How good each one is: `sig` in the `LOC` list (how far off their aim is).
