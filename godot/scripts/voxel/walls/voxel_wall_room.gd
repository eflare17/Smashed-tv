class_name VoxelWallRoom
extends Node3D
## "Wall Test" on the phone (the owner, 6 Dec: "Could it just be like another phone call, another phone thing?").
##
## The same two Poly Haven brick walls as scenes/test/voxel_wall_test.tscn, but somewhere you travel to with your
## own player and your own weapons: shoot them, swing a bat at them, blow them up. Built the way Demolition is
## (VoxelDemolition) -- go() takes you there and remembers where you were, home() puts you back.
##
## The walls themselves are VoxelWall: smooth meshes until something hits them, voxels only where it landed.
## Every weapon reaches them through one call, VoxelWallRoom.hit_at, which is the same call a network message
## would carry later.
##
## The lighting is swapped in while you are here and swapped back when you leave: Poly Haven's Urban Alley sky,
## SDFGI, volumetric fog, a low warm sun. SDFGI and the fog need Forward+, which is what the Windows and Linux
## builds already run (project.godot's rendering_method.voxel_arena); in the editor and on the web it falls back
## to Compatibility and you get the walls and the smashing without the fancy light. The HUD line says which.

const AT := Vector3(0.0, 0.0, 4000.0)        # well clear of the arena, St Kilda and Demolition
const START := Vector3(0.0, 0.05, 6.5)       # where you arrive, looking at the walls
const SETTINGS := "res://assets/polyhaven/wall_test_settings.tres"
const WALL_A := "res://assets/polyhaven/modular_factory_facade/wall_a.res"
const WALL_B := "res://assets/polyhaven/modular_factory_facade/wall_b.res"
const DIR := "res://assets/polyhaven/modular_factory_facade"
const HDRI := "res://assets/polyhaven/hdri/urban_alley_01_2k.hdr"

var arena: VoxelArena
var settings: VoxelWallSettings
var walls: Array[VoxelWall] = []
var active := false
var built := false

var _env: Environment
var _arena_env: Environment
var _we: WorldEnvironment
var _sun: DirectionalLight3D
var _home_at := Vector3.ZERO
var _home_yaw := 0.0
var _home_pitch := 0.0
var _was_frozen := false
var _help_text := ""
var _hud: Label
var _prewarm_due := false


func setup(a: VoxelArena) -> void:
	arena = a
	name = "WallRoom"
	visible = false
	process_mode = Node.PROCESS_MODE_DISABLED
	position = AT
	for n in a.get_children():
		if n is WorldEnvironment:
			_we = n


func build() -> void:
	if built:
		return
	built = true
	settings = load(SETTINGS) if ResourceLoader.exists(SETTINGS) else VoxelWallSettings.new()
	_make_env()
	_make_lights()
	_make_ground()
	_make_walls()
	_make_hud()


# ---------------------------------------------------------------- the room

func _make_env() -> void:
	_env = Environment.new()
	var sky := Sky.new()
	var pan := PanoramaSkyMaterial.new()
	if ResourceLoader.exists(HDRI):
		pan.panorama = load(HDRI)
	pan.energy_multiplier = settings.sky_energy
	sky.sky_material = pan
	_env.background_mode = Environment.BG_SKY
	_env.sky = sky
	_env.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	_env.ambient_light_sky_contribution = 1.0
	_env.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	# real time, because there are holes coming and a lightmap cannot follow a hole
	_env.sdfgi_enabled = settings.sdfgi
	_env.sdfgi_use_occlusion = true
	_env.sdfgi_bounce_feedback = 0.5
	_env.sdfgi_cascades = 4
	_env.sdfgi_min_cell_size = 0.1
	_env.ssao_enabled = settings.ssao
	_env.ssao_radius = 0.6
	_env.ssao_intensity = 2.2
	_env.ssil_enabled = settings.ssil
	_env.glow_enabled = settings.glow
	_env.glow_intensity = 0.5
	_env.glow_bloom = 0.12
	_env.glow_hdr_threshold = 1.1
	_env.volumetric_fog_enabled = settings.volumetric_fog
	_env.volumetric_fog_density = settings.fog_density
	_env.volumetric_fog_gi_inject = 1.0
	_env.volumetric_fog_length = 70.0
	_env.tonemap_mode = Environment.TONE_MAPPER_AGX
	_env.tonemap_white = 6.0


func _make_lights() -> void:
	_sun = DirectionalLight3D.new()
	_sun.name = "Sun"
	_sun.light_color = settings.sun_colour
	_sun.light_energy = settings.sun_energy
	_sun.shadow_enabled = true
	_sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	_sun.directional_shadow_max_distance = 60.0
	_sun.light_angular_distance = 0.6
	_sun.rotation = Vector3(deg_to_rad(settings.sun_pitch_deg), deg_to_rad(settings.sun_yaw_deg), 0.0)
	_sun.shadow_blur = [2.0, 1.0, 0.6][clampi(settings.shadow_quality, 0, 2)]
	add_child(_sun)
	for at in [Vector3(-3.4, 2.7, 2.6), Vector3(3.6, 2.4, -1.8)]:
		var lamp := OmniLight3D.new()
		lamp.position = at
		lamp.light_color = settings.lamp_colour
		lamp.light_energy = settings.lamp_energy
		lamp.omni_range = 11.0
		lamp.shadow_enabled = true
		add_child(lamp)
		var bulb := MeshInstance3D.new()
		var sph := SphereMesh.new()
		sph.radius = 0.07
		sph.height = 0.14
		bulb.mesh = sph
		var gm := StandardMaterial3D.new()
		gm.emission_enabled = true
		gm.emission = settings.lamp_colour
		gm.emission_energy_multiplier = 6.0
		gm.albedo_color = settings.lamp_colour
		bulb.material_override = gm
		bulb.position = at
		add_child(bulb)


func _make_ground() -> void:
	var mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(60, 60)
	mi.mesh = pm
	var m := StandardMaterial3D.new()
	m.albedo_color = Color("#3b3a38")
	m.roughness = 0.95
	mi.material_override = m
	add_child(mi)
	var body := StaticBody3D.new()
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(60, 0.4, 60)
	cs.shape = box
	cs.position = Vector3(0, -0.2, 0)
	body.add_child(cs)
	add_child(body)


func _make_walls() -> void:
	var tex := func(n: String) -> Texture2D:
		var p := "%s/modular_factory_facade_%s_2k.jpg" % [DIR, n]
		return load(p) if ResourceLoader.exists(p) else null
	var i := 0
	for spec in [[WALL_A, Vector3(-1.7, 0, 0)], [WALL_B, Vector3(1.7, 0, 0)]]:
		if not ResourceLoader.exists(spec[0]):
			continue
		var w := VoxelWall.new()
		w.name = "Wall%d" % i
		w.wall_id = i
		w.settings = settings
		w.wall_mesh = load(spec[0])
		w.albedo = tex.call("brick_diff")
		w.normal_map = tex.call("brick_nor_gl")
		w.orm = tex.call("brick_arm")
		w.depth_axis = 2
		w.position = spec[1]
		add_child(w)
		walls.append(w)
		i += 1


func _make_hud() -> void:
	_hud = Label.new()
	_hud.position = Vector2(14, 92)
	_hud.add_theme_font_size_override("font_size", 15)
	_hud.add_theme_color_override("font_outline_color", Color(0, 0, 0))
	_hud.add_theme_constant_override("outline_size", 5)
	_hud.visible = false
	arena.get_node("HUD").add_child(_hud) if arena.has_node("HUD") else arena.add_child(_hud)


# ---------------------------------------------------------------- going there and back

func go() -> void:
	if active:
		return
	build()
	_home_at = arena.player.global_position
	_home_yaw = arena.look_yaw
	_home_pitch = arena.look_pitch
	_was_frozen = arena.frozen
	arena.frozen = true
	if arena.waves and arena.waves._banner:
		arena.waves._banner.visible = false
	active = true
	visible = true
	process_mode = Node.PROCESS_MODE_INHERIT
	if _we:
		_arena_env = _we.environment
		_we.environment = _env
	arena.sun.visible = false
	_help_text = arena.help.text
	arena.help.text = "WALL TEST   shoot or swing at the brick   the wall turns to voxels only where you hit it   P phone (home)   R reset the walls   1-5 weapons   WASD walk   mouse look"
	if _hud:
		_hud.visible = true
	arena.player.global_position = AT + START
	arena.player.velocity = Vector3.ZERO
	arena.look_yaw = 0.0        # (looking at the walls: in this game yaw 0 faces -z, and they stand at -z of START)
	arena.look_pitch = 0.0
	_prewarm_due = true


func home() -> void:
	if not active:
		return
	active = false
	visible = false
	process_mode = Node.PROCESS_MODE_DISABLED
	if _we and _arena_env:
		_we.environment = _arena_env
	arena.sun.visible = true
	arena.help.text = _help_text
	if _hud:
		_hud.visible = false
	arena.frozen = _was_frozen
	arena.player.global_position = _home_at
	arena.look_yaw = _home_yaw
	arena.look_pitch = _home_pitch
	arena.player.velocity = Vector3.ZERO
	arena.player.reset_physics_interpolation()


func reset() -> void:
	for w in walls:
		w.reset()


# ---------------------------------------------------------------- what the weapons call

## Something hit the world here while you are in the room. If it landed on one of the walls, take a bite out of
## it. One call, a place and a radius -- the shape a network message will take later.
func hit_at(world_at: Vector3, radius := -1.0) -> bool:
	if not active:
		return false
	for w in walls:
		var local := w.to_local(world_at)
		var box: AABB = (w.wall_mesh as Mesh).get_aabb().grow(0.6)
		if box.has_point(local):
			w.hit(world_at, radius)
			return true
	return false


## A gun or an explosion landed on the world (VoxelArena's shot path).
func world_shot(at: Vector3, _dir: Vector3, radius := -1.0) -> bool:
	return hit_at(at, radius if radius > 0.0 else settings.hit_radius)


## A bat, a hammer, a fist (VoxelMelee.wall_strike). A swing takes a bigger, rougher bite than a bullet.
func melee_strike(from: Vector3, dir: Vector3, reach: float, r: float) -> int:
	if not active:
		return 0
	var q := PhysicsRayQueryParameters3D.create(from, from + dir * reach)
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return 0
	return 1 if hit_at(hit.position as Vector3, maxf(r, settings.hit_radius) * 1.6) else 0


func _process(_dt: float) -> void:
	if _prewarm_due:
		_prewarm_due = false
		if arena.has_method("prewarm_view"):
			arena.prewarm_view("Wall Test")
	if not active or _hud == null:
		return
	var vox := 0
	var live := 0
	var all := 0
	var hits := 0
	for w in walls:
		vox += w.voxel_count()
		live += w.live_sections()
		all += w.section_count()
		hits += w.hit_count
	var method := str(ProjectSettings.get_setting("rendering/renderer/rendering_method", "?"))
	var warn := "" if method == "forward_plus" else "   (on %s: no SDFGI or fog -- the Windows build has them)" % method
	_hud.text = "WALL TEST   %d voxels   %d/%d sections live   %d hits   voxel %.3f m%s" % [
		vox, live, all, hits, settings.voxel_size, warn]


func _unhandled_input(e: InputEvent) -> void:
	if not active or not (e is InputEventKey and e.pressed and not e.echo):
		return
	if (e as InputEventKey).physical_keycode == KEY_R and not Input.is_physical_key_pressed(KEY_SHIFT):
		reset()
		get_viewport().set_input_as_handled()
