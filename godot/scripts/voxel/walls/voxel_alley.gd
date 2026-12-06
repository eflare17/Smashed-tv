class_name VoxelAlley
extends RefCounted
## Builds the alley: a street with buildings down both sides, out of Poly Haven's "Hidden Alley" collection
## (the owner, 6 Dec: "i thought yours would have the whole scene there tho" -- and then option 2, a slice of it
## rather than all thirty-nine models).
##
## What is here, and what is not
## -----------------------------
## The brick side is the destructible one: eight panels of the factory facade, each a VoxelWall, so a whole wall
## of a building can be shot away rather than one 3 m square floating on a plane. The far side is the urban
## apartments facade standing as a backdrop -- it is a 51 m, 270,000-triangle kit, and making it destructible too
## would be a lot of voxels for a view you mostly see from across the street.
##
## The props are ordinary imported models: street lamps, bins, an aircon unit, a fire escape, a chainlink fence
## across the far end, a hydrant, a tyre, a utility box. None of them break yet.
##
## Used by VoxelWallRoom (the phone's Wall Test) and by scenes/test/voxel_wall_test.tscn, so there is one alley
## and not two that drift apart.
##
## Everything is CC0 from Poly Haven -- see assets/polyhaven/CREDITS.md.

const FACTORY := "res://assets/polyhaven/modular_factory_facade"
const ALLEY := "res://assets/polyhaven/alley"

## The street runs along x. The brick side is at -z, the apartments at +z, and you start at the -x end looking
## down it, which is the way the sun comes.
const WIDE := 9.0                # m across, kerb to kerb
const BRICK_Z := -4.2
const FLATS_Z := 5.4
const PANEL := 3.0               # one factory wall panel
const COLS := 4                  # how many along ...
const ROWS := 2                  # ... and how many up
const X0 := -6.0                 # the first panel's middle
const START := Vector3(-11.0, 0.05, 0.6)     # where you arrive, looking down the street


## Puts the whole alley under `parent`, and gives back the walls that can be broken.
static func build(parent: Node3D, settings: VoxelWallSettings) -> Array[VoxelWall]:
	_ground(parent)
	var walls := _brick_side(parent, settings)
	_flats_side(parent)
	_props(parent)
	return walls


static func _ground(parent: Node3D) -> void:
	var mi := MeshInstance3D.new()
	mi.name = "Road"
	var pm := PlaneMesh.new()
	pm.size = Vector2(80, 80)
	mi.mesh = pm
	var m := StandardMaterial3D.new()
	m.albedo_color = Color("#2e2d2c")
	m.roughness = 0.93
	mi.material_override = m
	parent.add_child(mi)
	var body := StaticBody3D.new()
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(80, 0.4, 80)
	cs.shape = box
	cs.position = Vector3(0, -0.2, 0)
	body.add_child(cs)
	parent.add_child(body)
	# a kerb each side, so it reads as a street rather than a floor
	for z in [BRICK_Z + 1.5, FLATS_Z - 1.9]:
		var k := MeshInstance3D.new()
		var bm := BoxMesh.new()
		bm.size = Vector3(34.0, 0.14, 0.5)
		k.mesh = bm
		var km := StandardMaterial3D.new()
		km.albedo_color = Color("#56534e")
		km.roughness = 0.9
		k.material_override = km
		k.position = Vector3(0, 0.07, z)
		parent.add_child(k)


## The side you can shoot to pieces: the factory's plain brick panel, tiled into a building face.
static func _brick_side(parent: Node3D, settings: VoxelWallSettings) -> Array[VoxelWall]:
	var out: Array[VoxelWall] = []
	var mesh_a := "%s/wall_a.res" % FACTORY
	var mesh_b := "%s/wall_b.res" % FACTORY
	if not ResourceLoader.exists(mesh_a):
		return out
	var diff := _tex("%s/modular_factory_facade_brick_diff_2k.jpg" % FACTORY)
	var nor := _tex("%s/modular_factory_facade_brick_nor_gl_2k.jpg" % FACTORY)
	var arm := _tex("%s/modular_factory_facade_brick_arm_2k.jpg" % FACTORY)
	var id := 0
	for col in COLS:
		for row in ROWS:
			# a window panel here and there on the upper floor, so it is not a blank slab
			var use_b := row == 1 and col % 2 == 1 and ResourceLoader.exists(mesh_b)
			var w := VoxelWall.new()
			w.name = "Brick%d_%d" % [col, row]
			w.wall_id = id
			w.settings = settings
			w.wall_mesh = load(mesh_b if use_b else mesh_a)
			w.albedo = diff
			w.normal_map = nor
			w.orm = arm
			w.depth_axis = 2
			w.position = Vector3(X0 + col * PANEL, row * PANEL, BRICK_Z)
			parent.add_child(w)
			out.append(w)
			id += 1
	return out


## The far side: the apartments kit, standing as a backdrop. Not destructible.
static func _flats_side(parent: Node3D) -> void:
	var n := _model("modular_urban_apartments_facade")
	if n == null:
		return
	n.name = "Flats"
	n.position = Vector3(2.0, 0.0, FLATS_Z)
	n.rotation.y = PI                 # (facing back across the street)
	parent.add_child(n)
	_collide(n)


static func _props(parent: Node3D) -> void:
	# [model, where, turned, and whether it needs collision]
	var list := [
		["street_lamp_01", Vector3(-7.5, 0, BRICK_Z + 1.9), 0.0],
		["street_lamp_01", Vector3(3.5, 0, BRICK_Z + 1.9), 0.0],
		["metal_trash_can", Vector3(-4.6, 0, BRICK_Z + 1.1), 0.6],
		["metal_trash_can", Vector3(1.4, 0, BRICK_Z + 1.0), -1.1],
		["utility_box_01", Vector3(-9.2, 0, BRICK_Z + 0.6), 0.0],
		["fire_hydrant", Vector3(-1.2, 0, BRICK_Z + 1.3), 0.0],
		["old_tyre", Vector3(0.4, 0, 1.2), 1.2],
		["exterior_aircon_unit", Vector3(-3.0, 2.4, BRICK_Z + 0.45), 0.0],
		["modular_fire_escape", Vector3(6.4, 0, FLATS_Z - 2.6), PI],
		["modular_chainlink_fence", Vector3(12.6, 0, 0.6), PI / 2.0],
	]
	for e in list:
		var n := _model(e[0])
		if n == null:
			continue
		n.position = e[1]
		n.rotation.y = e[2]
		parent.add_child(n)
		_collide(n)
	# the lamps actually light: a warm bulb at the top of each
	for at in [Vector3(-7.5, 3.5, BRICK_Z + 1.9), Vector3(3.5, 3.5, BRICK_Z + 1.9)]:
		var lamp := OmniLight3D.new()
		lamp.position = at
		lamp.light_color = Color(1.0, 0.63, 0.32)
		lamp.light_energy = 7.0
		lamp.omni_range = 12.0
		lamp.shadow_enabled = true
		parent.add_child(lamp)


static func _tex(path: String) -> Texture2D:
	return load(path) if ResourceLoader.exists(path) else null


## One Poly Haven model out of the alley folder, instanced.
static func _model(name: String) -> Node3D:
	var dir := "%s/%s" % [ALLEY, name]
	var da := DirAccess.open(dir)
	if da == null:
		return null
	for f in da.get_files():
		if f.ends_with(".gltf"):
			var ps = load("%s/%s" % [dir, f])
			if ps is PackedScene:
				var n = (ps as PackedScene).instantiate()
				n.name = name
				return n
	return null


## Gives an imported model collision, so you walk into it instead of through it. One trimesh body for the lot.
static func _collide(n: Node3D) -> void:
	var body := StaticBody3D.new()
	body.name = "Solid"
	n.add_child(body)
	for mi in _meshes(n, []):
		var shape := CollisionShape3D.new()
		shape.shape = (mi as MeshInstance3D).mesh.create_trimesh_shape()
		shape.transform = body.global_transform.affine_inverse() * (mi as MeshInstance3D).global_transform \
			if body.is_inside_tree() and mi.is_inside_tree() else (mi as MeshInstance3D).transform
		body.add_child(shape)


static func _meshes(n: Node, out: Array) -> Array:
	if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
		out.append(n)
	for c in n.get_children():
		_meshes(c, out)
	return out
