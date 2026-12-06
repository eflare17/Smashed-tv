Smashed TV voxel arena -- Wall Test build (branch claude/voxel-walls, 6 Dec 2026)
=================================================================================

A test build, not a release. Everything the normal game has, plus one new place
on the phone.

THERE IS NO ZIP HERE ANY MORE
  Once the alley went in, the Windows build came to 148 MB, and GitHub will not
  take a file over 100 MB. Build it yourself in two clicks instead:
    Godot -> Project -> Export -> "Windows Voxel Arena" -> Export Project
  That preset runs Forward+, so it has the SDFGI and the volumetric fog that
  the editor cannot show you.

TO TRY THE WALLS
  1. Run the game (the exported .exe, or F6 on scripts/voxel/arena/voxel_arena.tscn).
  2. Press P for the phone, choose Travel, then "Wall Test".
  3. Shoot the brick with any gun, or swing a bat or your fists at it.
     R resets the walls. P takes you home.

WHAT TO LOOK FOR
  * You arrive at one end of an alley: a brick factory wall down one side that
    you CAN break, an apartment block down the other that you cannot (yet),
    street lamps, bins, an aircon unit, a fire escape, a hydrant and a
    chainlink fence across the far end. All Poly Haven's Hidden Alley collection.
  * The walls are ordinary smooth models until you hit them. Only the piece you
    hit turns to voxels -- the rest of the wall stays smooth. See whether you can
    tell where one meets the other.
  * Blow right through and the daylight comes in behind it.
  * The readout at the top left counts the voxels and says how many of the
    seventy-two sections have woken up.

This build runs Forward+, so it has SDFGI (real-time global illumination; there
are no baked lightmaps, because a lightmap cannot follow a hole), volumetric
fog, SSAO and AgX tonemapping, with Poly Haven's Urban Alley HDRI as the sky.
The walls are Poly Haven's modular_factory_facade. Both CC0 -- see
godot/assets/polyhaven/CREDITS.md.

The rest of the game is untouched: the arena, St Kilda, Luna Park, the Dig Site,
Demolition and the Corvette are all exactly as they were.
