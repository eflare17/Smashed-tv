class_name VoxelWallTest
extends Node3D
## The destructible-wall test room: two real Poly Haven brick walls, Poly Haven's Urban Alley sky, a low late
## afternoon sun, two alley lamps, and something to shoot them with.
##
##   godot --path godot --rendering-method forward_plus scenes/test/voxel_wall_test.tscn
##
## Forward+ matters: SDFGI and volumetric fog do not exist on the Compatibility renderer, which is what this
## project is set to because the game ships to the web. The scene says so on screen if it finds itself running
## on the wrong one, rather than quietly looking flat.
##
## Nothing here is baked. There are no lightmaps on purpose -- the walls get holes in them, and a lightmap cannot
## follow a hole. SDFGI works it out every frame, so light comes through what you have just knocked open.
##
## Controls: WASD and the mouse to move, left click shoots, right click punches (shorter reach, bigger bite),
## R puts the walls back, 1 and 2 switch between 5 cm and 2.5 cm voxels, F toggles the fog, G toggles SDFGI,
## Esc frees the mouse.

const SETTINGS := "res://assets/polyhaven/wall_test_settings.tres"
const WALL_A := "res://assets/polyhaven/modular_factory_facade/wall_a.res"
const WALL_B := "res://assets/polyhaven/modular_factory_facade/wall_b.res"
const DIR := "res://assets/polyhaven/modular_factory_facade"
const HDRI := "res://assets/polyhaven/hdri/urban_alley_01_2k.hdr"

const SPEED := 4.5
const RUN := 8.0
const MOUSE := 0.0022
const SHOOT_REACH := 60.0
const PUNCH_REACH := 2.4
const PUNCH_BITE := 1.7          # a punch takes a bigger, rougher bite than a bullet

var settings: VoxelWallSettings
var walls: Array[VoxelWall] = []
var cam: Camera3D
var player: CharacterBody3D
var env: WorldEnvironment
var sun: DirectionalLight3D
var hud: Label
var _yaw := 0.0
var _pitch := 0.0
var _fps := 0.0
var _last_hit_ms := 0.0


func _ready() -> void:
	settings = load(SETTINGS) if ResourceLoader.exists(SETTINGS) else VoxelWallSettings.new()
	_make_env()
	_make_lights()
	_make_ground()
	_make_walls()
	_make_player()
	_make_hud()
	Input.mouse_mode = Input.MOUSE_MODE_CAPTURED


# ---------------------------------------------------------------- the look of it

func _make_env() -> void:
	env = WorldEnvironment.new()
	var e := Environment.new()
	var sky := Sky.new()
	var pan := PanoramaSkyMaterial.new()
	if ResourceLoader.exists(HDRI):
		pan.panorama = load(HDRI)
	pan.energy_multiplier = settings.sky_energy
	sky.sky_material = pan
	e.background_mode = Environment.BG_SKY
	e.sky = sky
	# the sky lights the scene as well as showing behind it
	e.ambient_light_source = Environment.AMBIENT_SOURCE_SKY
	e.ambient_light_sky_contribution = 1.0
	e.reflected_light_source = Environment.REFLECTION_SOURCE_SKY
	# real-time GI: no lightmaps, because the walls get holes in them
	e.sdfgi_enabled = settings.sdfgi
	e.sdfgi_use_occlusion = true
	e.sdfgi_bounce_feedback = 0.5
	e.sdfgi_cascades = 4
	e.sdfgi_min_cell_size = 0.1          # tight, because this is one room and the detail is small
	e.ssao_enabled = settings.ssao
	e.ssao_radius = 0.6
	e.ssao_intensity = 2.2
	e.ssil_enabled = settings.ssil
	e.glow_enabled = settings.glow
	e.glow_intensity = 0.5
	e.glow_bloom = 0.12
	e.glow_hdr_threshold = 1.1
	e.volumetric_fog_enabled = settings.volumetric_fog
	e.volumetric_fog_density = settings.fog_density
	e.volumetric_fog_gi_inject = 1.0     # the fog picks up the GI, which is what makes the shafts read
	e.volumetric_fog_length = 70.0
	e.tonemap_mode = Environment.TONE_MAPPER_AGX
	e.tonemap_white = 6.0
	env.environment = e
	add_child(env)


func _make_lights() -> void:
	sun = DirectionalLight3D.new()
	sun.name = "Sun"
	sun.light_color = settings.sun_colour
	sun.light_energy = settings.sun_energy
	sun.shadow_enabled = true
	sun.directional_shadow_mode = DirectionalLight3D.SHADOW_PARALLEL_4_SPLITS
	sun.directional_shadow_max_distance = 60.0
	sun.light_angular_distance = 0.6     # a slightly soft edge, as a real sun has
	sun.rotation = Vector3(deg_to_rad(settings.sun_pitch_deg), deg_to_rad(settings.sun_yaw_deg), 0.0)
	match settings.shadow_quality:
		0: sun.shadow_blur = 2.0
		1: sun.shadow_blur = 1.0
		_: sun.shadow_blur = 0.6
	add_child(sun)
	# a couple of alley lamps, warm and low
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
	var floor_mi := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(40, 40)
	floor_mi.mesh = pm
	var m := StandardMaterial3D.new()
	m.albedo_color = Color("#3b3a38")
	m.roughness = 0.95
	floor_mi.material_override = m
	add_child(floor_mi)
	var body := StaticBody3D.new()
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(40, 0.4, 40)
	cs.shape = box
	cs.position = Vector3(0, -0.2, 0)
	body.add_child(cs)
	add_child(body)


func _make_walls() -> void:
	var tex := func(n: String) -> Texture2D:
		var p := "%s/modular_factory_facade_%s_2k.jpg" % [DIR, n]
		return load(p) if ResourceLoader.exists(p) else null
	var i := 0
	for spec in [[WALL_A, Vector3(-1.7, 0, 0), 0.0], [WALL_B, Vector3(1.7, 0, 0), 0.0]]:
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
		w.rotation.y = spec[2]
		add_child(w)
		walls.append(w)
		i += 1


func _make_player() -> void:
	player = CharacterBody3D.new()
	player.name = "Player"
	var cs := CollisionShape3D.new()
	var cap := CapsuleShape3D.new()
	cap.radius = 0.35
	cap.height = 1.7
	cs.shape = cap
	cs.position = Vector3(0, 0.85, 0)
	player.add_child(cs)
	player.position = Vector3(0, 0.1, 6.0)
	add_child(player)
	cam = Camera3D.new()
	cam.position = Vector3(0, 1.6, 0)
	cam.current = true
	cam.far = 200.0
	player.add_child(cam)


func _make_hud() -> void:
	var layer := CanvasLayer.new()
	add_child(layer)
	hud = Label.new()
	hud.position = Vector2(14, 10)
	hud.add_theme_font_size_override("font_size", 16)
	hud.add_theme_color_override("font_color", Color(1, 1, 1))
	hud.add_theme_color_override("font_outline_color", Color(0, 0, 0))
	hud.add_theme_constant_override("outline_size", 5)
	layer.add_child(hud)


# ---------------------------------------------------------------- playing with it

func _unhandled_input(e: InputEvent) -> void:
	if e is InputEventMouseMotion and Input.mouse_mode == Input.MOUSE_MODE_CAPTURED:
		var mm := e as InputEventMouseMotion
		_yaw -= mm.relative.x * MOUSE
		_pitch = clampf(_pitch - mm.relative.y * MOUSE, -1.5, 1.5)
		return
	if e is InputEventMouseButton and e.pressed:
		var mb := e as InputEventMouseButton
		if Input.mouse_mode != Input.MOUSE_MODE_CAPTURED:
			Input.mouse_mode = Input.MOUSE_MODE_CAPTURED
			return
		if mb.button_index == MOUSE_BUTTON_LEFT:
			_strike(SHOOT_REACH, 1.0)
		elif mb.button_index == MOUSE_BUTTON_RIGHT:
			_strike(PUNCH_REACH, PUNCH_BITE)
		return
	if e is InputEventKey and e.pressed and not e.echo:
		match (e as InputEventKey).physical_keycode:
			KEY_ESCAPE:
				Input.mouse_mode = Input.MOUSE_MODE_VISIBLE
			KEY_R:
				for w in walls:
					w.reset()
			KEY_1:
				_set_voxel(0.05)
			KEY_2:
				_set_voxel(0.025)
			KEY_F:
				var e2 := env.environment
				e2.volumetric_fog_enabled = not e2.volumetric_fog_enabled
			KEY_G:
				var e3 := env.environment
				e3.sdfgi_enabled = not e3.sdfgi_enabled


func _set_voxel(v: float) -> void:
	settings.voxel_size = v
	for w in walls:
		w.reset()


## A shot or a punch: look where the camera looks, and tell whatever wall is there. This is the only place the
## test scene touches the wall -- one call, a place and a radius, which is the shape a network message will take.
func _strike(reach: float, bite: float) -> void:
	var from := cam.global_position
	var to := from - cam.global_transform.basis.z * reach
	var q := PhysicsRayQueryParameters3D.create(from, to)
	q.collide_with_areas = false
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return
	var w := _wall_of(hit.get("collider"))
	if w == null:
		return
	var t0 := Time.get_ticks_usec()
	w.hit(hit.position as Vector3, settings.hit_radius * bite)
	_last_hit_ms = (Time.get_ticks_usec() - t0) / 1000.0


## Which wall a collider belongs to (the section bodies are the wall's own children).
func _wall_of(collider: Object) -> VoxelWall:
	var n := collider as Node
	while n != null:
		if n is VoxelWall:
			return n as VoxelWall
		n = n.get_parent()
	return null


func _physics_process(dt: float) -> void:
	player.rotation.y = _yaw
	cam.rotation.x = _pitch
	var dir := Vector3.ZERO
	var b := Basis(Vector3.UP, _yaw)
	if Input.is_physical_key_pressed(KEY_W):
		dir -= b.z
	if Input.is_physical_key_pressed(KEY_S):
		dir += b.z
	if Input.is_physical_key_pressed(KEY_A):
		dir -= b.x
	if Input.is_physical_key_pressed(KEY_D):
		dir += b.x
	var spd := RUN if Input.is_physical_key_pressed(KEY_SHIFT) else SPEED
	dir = dir.normalized() * spd
	player.velocity.x = dir.x
	player.velocity.z = dir.z
	if player.is_on_floor():
		player.velocity.y = 5.0 if Input.is_physical_key_pressed(KEY_SPACE) else 0.0
	else:
		player.velocity.y -= 16.0 * dt
	player.move_and_slide()


func _process(dt: float) -> void:
	_fps = lerpf(_fps, 1.0 / maxf(dt, 0.0001), 0.08)
	var vox := 0
	var secs := 0
	var all := 0
	var hits := 0
	for w in walls:
		vox += w.voxel_count()
		secs += w.live_sections()
		all += w.section_count()
		hits += w.hit_count
	var method := str(ProjectSettings.get_setting("rendering/renderer/rendering_method", "?"))
	var warn := ""
	if not str(RenderingServer.get_video_adapter_name()).is_empty() and method != "forward_plus":
		warn = "\n!! running on %s: SDFGI and volumetric fog need Forward+\n   run with --rendering-method forward_plus" % method
	hud.text = "%.0f fps   %d voxels   %d/%d sections live   %d hits   last hit %.1f ms\nvoxel %.3f m   section %.2f m   thickness %.2f m   bite %.2f m\nLMB shoot   RMB punch   R reset   1 = 5cm   2 = 2.5cm   F fog   G sdfgi   Esc mouse%s" % [
		_fps, vox, secs, all, hits, _last_hit_ms,
		settings.voxel_size, settings.section_size, settings.wall_thickness, settings.hit_radius, warn]
