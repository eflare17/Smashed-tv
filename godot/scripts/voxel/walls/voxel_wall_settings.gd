class_name VoxelWallSettings
extends Resource
## Every knob for the destructible-wall test in one place, so a settings menu can be hung off it later without
## hunting through the code (the owner, 6 Dec: "put the quality options into an easy-to-change settings resource").
##
## The saved one is assets/polyhaven/wall_test_settings.tres; the test scene loads that. Change a number there and
## run the scene again -- nothing is baked, so nothing needs rebuilding first.

@export_group("Voxels")
## How big one voxel is. THE setting: 0.05 is 5 cm. 0.025 works too and is the next thing to try -- it is eight
## times the voxels for the same wall, so expect the first hit on a section to take longer and the chunk to hold
## a lot more geometry.
@export_range(0.0125, 0.25, 0.0025) var voxel_size := 0.05
## How big a piece of wall turns to voxels at once. A hit voxelises only the sections it touches; the rest of the
## wall stays a smooth mesh. Each section is its own chunk and is remeshed on its own.
@export_range(0.25, 4.0, 0.25) var section_size := 1.0
## How deep the voxel wall is. The Poly Haven wall panels are facade skins with no thickness of their own, so the
## voxel version is given some: this is how far back from the face it goes.
@export_range(0.05, 1.0, 0.05) var wall_thickness := 0.25
## How much a hit takes out, in metres.
@export_range(0.05, 2.0, 0.05) var hit_radius := 0.35
## Voxels deeper than the face are darkened this much, so a fresh hole reads as broken-open brick rather than
## more wall surface.
@export_range(0.0, 1.0, 0.05) var inside_darken := 0.45

@export_group("Debris")
## How many little clumps fly out of a hit. Cosmetic only -- not one body per voxel.
@export_range(0, 24, 1) var debris_clumps := 6
@export_range(0.5, 20.0, 0.5) var debris_life := 4.0
@export_range(0.0, 12.0, 0.5) var debris_speed := 3.5

@export_group("Lighting")
## Real-time global illumination. There are no baked lightmaps here on purpose: the walls get holes in them, and
## a lightmap cannot follow that. Needs the Forward+ renderer.
@export var sdfgi := true
@export var ssao := true
## Screen-space indirect light. Costs more than SSAO and does less on a scene this small; off by default.
@export var ssil := false
@export var glow := true
@export var volumetric_fog := true
@export_range(0.0, 0.2, 0.005) var fog_density := 0.035
## 0 soft/cheap, 1 medium, 2 high. Feeds the directional light's shadow setting.
@export_range(0, 2, 1) var shadow_quality := 2
## The sun, late afternoon and low, so light comes through gaps at a shallow angle.
@export var sun_energy := 2.6
@export var sun_colour := Color(1.0, 0.78, 0.52)
@export_range(-80.0, -1.0, 0.5) var sun_pitch_deg := -11.0
@export_range(-180.0, 180.0, 1.0) var sun_yaw_deg := 42.0
## The alley lamps.
@export var lamp_colour := Color(1.0, 0.64, 0.33)
@export var lamp_energy := 8.0
## How bright the HDRI sky is.
@export_range(0.0, 4.0, 0.05) var sky_energy := 1.0
