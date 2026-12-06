# Poly Haven assets (CC0)

Both from [Poly Haven](https://polyhaven.com), CC0: no attribution required, but here it is anyway.

- **modular_factory_facade** — glTF, 2k textures. Only the two brick wall pieces and the three brick textures are
  kept; the rest of the kit (windows, garage, doors, trim) was not downloaded. `src/` holds the original glTF and
  its .bin and has a `.gdignore`, so Godot never imports them and they never reach an export — `tools/factory_wall.gd`
  reads them directly and writes `wall_a.res` and `wall_b.res`.
  - `wall_a.res` — `wall_standard_standard_01`, a plain 3 x 3 m brick panel.
  - `wall_b.res` — `wall_door_window_small_01`, 3 x 3 m with a window, so there is something for light to come
    through besides the hole you make.
- **urban_alley_01** — HDRI, 2k, the sky and the ambient light for the test room.

These are for the destructible-wall test (`scenes/test/voxel_wall_test.tscn`) and are left out of the web and
Android exports; the game itself does not use them.
