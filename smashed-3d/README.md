# Smashed 3D

The 2D game (`Smashed.html`, b332) drawn in a lit 3D room, HD-2D style: flat sprites in a 3D world.
Lobby, arena, guns, enemies and online co-op. Played at `/smashed-3d/`; `/lobby-3d/` forwards here.

- `index.html` is the 2D game with its drawing rerouted. Rules, guns, enemies and netcode are the same code.
  `renderBase3D()` is the old `renderBase()` with `V3.*` calls saying where each thing belongs.
- `view3d.js` is the 3D view: the lobby, the arena, lights, camera, and the layers the game draws into.
  The comment at the top explains `V3.ground / ent / fx / over / dot / bolt`.
- `three.min.js` is three.js r128.

Left out on purpose: the bedroom, the backyard and farm, first person, and the mushroom trip.
The slot machine's secret room still uses the flat view.
