extends SceneTree
## Pictures of the baked Corvette meshes (tools/corvette.gd's output), so the cut-down ones can be looked at
## against the full ones before any of it goes in the game: the PC's pair and the browser's pair, from the same
## three views. Nothing of the game is loaded -- just the meshes, a light and a camera.
##   xvfb-run -a godot --path godot --resolution 1600x900 --fixed-fps 30 -s res://tools/corvette_shots.gd -- --out=<dir>

const DIR := "res://assets/models/corvette"

## Where each wheel sits, measured off the model by tools/corvette.gd. Left is +x, the nose is +z.
const AXLE := {
	"front_left": Vector3(0.8186, 0.3227, 1.3585),
	"front_right": Vector3(-0.8186, 0.3227, 1.3585),
	"rear_left": Vector3(0.8160, 0.3381, -1.3585),
	"rear_right": Vector3(-0.8160, 0.3390, -1.3594),
}

## Each view: a name, where the camera stands, what it looks at, and how wide the lens is.
const VIEWS := [
	["three_quarter", Vector3(3.3, 1.5, 4.4), Vector3(0, 0.55, 0), 50.0],
	["front", Vector3(0.0, 1.0, 5.2), Vector3(0, 0.5, 0), 42.0],
	["close_wheel", Vector3(1.9, 0.55, 2.3), Vector3(-0.2, 0.35, 1.36), 40.0],
	["above", Vector3(0.1, 9.0, 0.2), Vector3(0, 0.5, 0), 50.0],
]

var out := ""
var cam: Camera3D
var _pc: Node3D
var _web: Node3D
var t := 0.0
var step := 0
var aimed := false
var shots := []        # [level, view index]


func _initialize() -> void:
	for x in OS.get_cmdline_user_args():
		if x.begins_with("--out="):
			out = x.trim_prefix("--out=")
	var world := Node3D.new()
	root.add_child(world)
	var env := WorldEnvironment.new()
	var e := Environment.new()
	e.background_mode = Environment.BG_COLOR
	e.background_color = Color("#8fa6c4")
	e.ambient_light_source = Environment.AMBIENT_SOURCE_COLOR
	e.ambient_light_color = Color("#b9c6d8")
	e.ambient_light_energy = 0.55
	env.environment = e
	world.add_child(env)
	var sun := DirectionalLight3D.new()
	sun.rotation = Vector3(deg_to_rad(-42.0), deg_to_rad(-38.0), 0.0)
	sun.light_energy = 1.2
	world.add_child(sun)
	# something to stand on, so the car is not floating in the sky
	var ground := MeshInstance3D.new()
	var pm := PlaneMesh.new()
	pm.size = Vector2(40, 40)
	ground.mesh = pm
	ground.material_override = _mat(Color("#3d4148"), false)
	world.add_child(ground)
	cam = Camera3D.new()
	world.add_child(cam)
	_pc = _build(false)
	world.add_child(_pc)
	_web = _build(true)
	world.add_child(_web)
	for lvl in ["pc", "web"]:
		for v in VIEWS.size():
			shots.append([lvl, v])
	print("the whole car: PC %d triangles, web %d" % [_count(false), _count(true)])


## The car, built the way VoxelCorvette will build it: the body and the four wheels, each its own mesh at its
## own measured place -- no mirroring, because a mirrored wheel shows the back of its own spokes.
func _build(low: bool) -> Node3D:
	var n := Node3D.new()
	var tail := "_low" if low else ""
	var body := MeshInstance3D.new()
	body.mesh = load("%s/corvette_body%s.res" % [DIR, tail])
	body.material_override = _mat(Color.WHITE, true)
	n.add_child(body)
	for w in AXLE:
		var mi := MeshInstance3D.new()
		mi.mesh = load("%s/corvette_%s%s.res" % [DIR, w, tail])
		mi.position = AXLE[w]
		mi.material_override = _mat(Color.WHITE, true)
		n.add_child(mi)
	return n


static func _mat(c: Color, vertex: bool) -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.albedo_color = c
	m.vertex_color_use_as_albedo = vertex
	m.roughness = 0.65
	return m


static func _count(low: bool) -> int:
	var tail := "_low" if low else ""
	var n := 0
	for f in ["body", "front_left", "front_right", "rear_left", "rear_right"]:
		var m: Mesh = load("%s/corvette_%s%s.res" % [DIR, f, tail])
		if m != null:
			n += m.surface_get_arrays(0)[Mesh.ARRAY_INDEX].size() / 3
	return n


func _process(dt: float) -> bool:
	t += dt
	if step >= shots.size():
		return true
	if t < 0.25:
		return false
	var e: Array = shots[step]
	var lvl: String = e[0]
	var v: Array = VIEWS[e[1]]
	# What the window holds is the frame drawn BEFORE this call, so aiming and saving in one go saves the shot
	# before it. Aim on one turn, save on the next.
	if not aimed:
		_pc.visible = lvl == "pc"
		_web.visible = lvl == "web"
		cam.position = v[1]
		cam.look_at(v[2])
		cam.fov = v[3]
		aimed = true
		t = 0.0
		return false
	# (no await here: awaiting inside _process makes it a coroutine and the loop stops after one shot)
	if out != "":
		root.get_texture().get_image().save_png("%s/corvette_%s_%s.png" % [out, lvl, v[0]])
		print("SHOT %s %s" % [lvl, v[0]])
	step += 1
	aimed = false
	t = 0.0
	return false
