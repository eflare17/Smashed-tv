extends SceneTree
## Pulls one or two brick wall pieces out of Poly Haven's "modular_factory_facade" (CC0) and saves them as game
## meshes for the destructible-wall test (scenes/test/voxel_wall_test.tscn).
##
## The kit is 192 meshes and 50 MB of textures; this test wants a wall, not a factory. Only the pieces whose every
## surface is the brick material are considered, the biggest flat slabs win, and each is saved on its own, centred
## on itself and standing on y=0 so it can be dropped into a scene.
##
## UVs are kept, and that is the point of this file: VoxelWall samples the brick albedo through them so that a
## section which turns to voxels is coloured like the wall it replaced, rather than a flat grey.
##
##   godot --headless --path godot -s tools/factory_wall.gd
##
## The glTF and its .bin live in assets/polyhaven/modular_factory_facade/src/, which has a .gdignore: Godot never
## imports them (the kit's other textures are not downloaded, so importing it would only throw errors), and they
## stay out of every export. The three brick textures beside them ARE imported, and are what the smooth wall uses.

const SRC := "res://assets/polyhaven/modular_factory_facade/src/modular_factory_facade_2k.gltf"
const OUT := "res://assets/polyhaven/modular_factory_facade"
const BRICK := "modular_factory_facade_brick"
## Picked by name, not by a score. The kit's plain walls are flat panels -- facade skins meant to be assembled
## against something -- so "the biggest flat slab" just finds a 3 x 3 x 0.00 m sheet. wall_a is that plain brick
## panel, which is the wall we want to look at; VoxelWall gives it thickness of its own when it turns to voxels.
## wall_b has a window and real depth, so there is something for light to come through besides the hole you make.
const PICK := ["wall_standard_standard_01", "wall_door_window_small_01"]


func _initialize() -> void:
	var doc := GLTFDocument.new()
	var st := GLTFState.new()
	if doc.append_from_file(ProjectSettings.globalize_path(SRC), st) != OK:
		print("could not read ", SRC)
		quit(1)
		return
	var root := doc.generate_scene(st)
	if root == null:
		print("no scene in ", SRC)
		quit(1)
		return
	root.transform = Transform3D.IDENTITY
	var found := []
	_walk(root, Transform3D.IDENTITY, found)
	# only pieces that are brick all the way through
	var brick := []
	for e in found:
		var mi: MeshInstance3D = e[0]
		var all := mi.mesh.get_surface_count() > 0
		for s in mi.mesh.get_surface_count():
			var mat := mi.get_active_material(s)
			if mat == null or not String(mat.resource_name).begins_with(BRICK):
				all = false
		if not all:
			continue
		var tris := _tris(mi)
		var box: AABB = (e[1] as Transform3D) * mi.mesh.get_aabb()
		brick.append({"mi": mi, "xf": e[1], "tris": tris, "box": box})
	# the biggest flat slabs: a lot of face, not much depth
	print("brick-only pieces: %d" % brick.size())
	var names := ["a", "b"]
	for i in PICK.size():
		var hit := {}
		for b in brick:
			if String(b.mi.name) == PICK[i]:
				hit = b
		if hit.is_empty():
			print("  %s is not in the kit" % PICK[i])
			continue
		_save(hit, "%s/wall_%s.res" % [OUT, names[i]])
	quit()


func _save(e: Dictionary, out: String) -> void:
	var mi: MeshInstance3D = e.mi
	var xf: Transform3D = e.xf
	var nb := xf.basis.inverse().transposed()
	var pos := PackedVector3Array()
	var nrm := PackedVector3Array()
	var uv := PackedVector2Array()
	var idx := PackedInt32Array()
	for s in mi.mesh.get_surface_count():
		var a := mi.mesh.surface_get_arrays(s)
		var sp: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var sn: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
		var su: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		var si: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		if sp.is_empty():
			continue
		if si.is_empty():
			si = PackedInt32Array()
			for i in sp.size():
				si.append(i)
		var base := pos.size()
		for i in sp.size():
			pos.append(xf * sp[i])
			nrm.append((nb * (sn[i] if i < sn.size() else Vector3.UP)).normalized())
			uv.append(su[i] if i < su.size() else Vector2.ZERO)
		for v in si:
			idx.append(base + v)
	# centred across and front-to-back, standing on y = 0
	var box := AABB(pos[0], Vector3.ZERO)
	for p in pos:
		box = box.expand(p)
	var shift := Vector3(-box.get_center().x, -box.position.y, -box.get_center().z)
	for i in pos.size():
		pos[i] = pos[i] + shift
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = pos
	arr[Mesh.ARRAY_NORMAL] = nrm
	arr[Mesh.ARRAY_TEX_UV] = uv
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	m.resource_name = "FactoryBrickWall"
	if ResourceSaver.save(m, out, ResourceSaver.FLAG_COMPRESS) != OK:
		print("  could not save ", out)
		return
	print("  saved %s: %d triangles, %.2f x %.2f x %.2f m (from %s)" % [
		out.get_file(), idx.size() / 3, box.size.x, box.size.y, box.size.z, mi.name])


static func _tris(mi: MeshInstance3D) -> int:
	var n := 0
	for s in mi.mesh.get_surface_count():
		var a := mi.mesh.surface_get_arrays(s)
		var i: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		n += (i.size() if i.size() > 0 else v.size()) / 3
	return n


func _walk(n: Node, xf: Transform3D, out: Array) -> void:
	var here := xf
	if n is Node3D:
		here = xf * (n as Node3D).transform
	if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
		out.append([n as MeshInstance3D, here])
	for c in n.get_children():
		_walk(c, here, out)
