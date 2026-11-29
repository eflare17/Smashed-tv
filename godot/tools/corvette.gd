extends SceneTree
## Makes the Corvette's meshes (assets/models/corvette/*.res) from the owner's model
## (src/corvette.glb, a 2020 C8 Stingray coupe; the owner's, for their own use). The model comes as 119 meshes,
## 50 materials and 263,683 triangles -- six times every triangle the arena draws -- so this turns it into
## something the game can carry, the same way tools/carousel_horse.gd does the Carousel's horse:
##
##   * the parts you can never see come off whole: the V8 and its bay (36,333 triangles, and it sits behind dark
##     glass), the suspension (13,404), the chassis part the model itself calls "Invisible [Unimportant] Black"
##     (2,192), and the seat and door stitching (2,502). Over 54,000 triangles for nothing.
##   * each of the four wheels is baked on its own, about its own middle, so the car can spin them and steer the
##     front pair. They are NOT one wheel used four times: a C8's rear wheels are wider than its fronts, and a
##     mirrored wheel shows you the back of its own spokes.
##   * everything else is merged into one vertex-coloured surface, painted by material name. The model leans on
##     textures the game doesn't use, so most of its albedos are a placeholder #e7e7e7 and no use as they come.
##   * the PC keeps all of that as it is. For the browser and the phone, the corners are welded coarsely -- across
##     the paint lines too, which is what the cutter keeps tripping over -- and Godot's LOD pass cuts it down.
##
## The model is authored Z-up and 5.25 m long; Godot's glTF reader turns it the right way up on the way in, and
## this scales it to a real C8's 4.63 m. It prints the wheelbase, track, wheel radius and seat it measures off the
## model, which is where VoxelCorvette's numbers come from: swap the model and re-run this to read the new ones.
##
##   godot --headless --path . -s tools/corvette.gd
##
## The full meshes are left out of the browser and Android exports (export_presets.cfg's exclude_filter, as
## assets/models/zombie/* already is), so a browser player never downloads them.

const SRC := "res://assets/models/corvette/src/corvette.glb"
const DIR := "res://assets/models/corvette"

const LOW_WELD := 0.008          # m: how coarsely the cheap one's corners are welded
const LOW_TRIS := 1              # the cheap one goes as small as the cutter will take it
## How roughly the cheap one's paint is read when welding. Every paint line is an edge the cutter will not cross,
## and the model has 50 of them, which is what stops it going further. Rounding the colours to a few steps lets
## the near-identical ones weld together while the ones that matter -- the red body against the dark glass --
## stay apart. Ignoring paint altogether welds the windscreen into the roof and the glass disappears.
const LOW_PAINT := 5.0

const LONG := 4.63               # m, a real C8 Stingray nose to tail (the model comes 5.249 long)

## Whole nodes that go: you cannot see any of it, and it is a fifth of the model.
const DROP_NODE := ["6_2L LT2 V8 Engine and Engine Bay", "Engine Bay Bolts", "SUSpension",
	"Interior Stitches", "Left Door Stitches", "Right Door Stitches"]
## ... and this one surface of the chassis, which the model itself calls unimportant and invisible.
const DROP_MAT := ["invisibleunimportantblack"]

## The four wheels, each baked on its own. The file each one goes to is its name lowercased with _ for the spaces.
const WHEELS := ["Front Left Wheel", "Front Right Wheel", "Rear Left Wheel", "Rear Right Wheel"]

## The nose, for working out which way the model faces.
const NOSE_NODE := ["Headlights Housing", "Headlights", "Day Lights"]

## What each material is painted, by its name with the spaces, underscores and brackets taken out. The model's own
## albedo is only any use for the body (#fa0b01, Torch Red) and the rims; the rest is a flat #e7e7e7 placeholder.
const PAINT := {
	"bodycolor": "#d81416",                 # Torch Red, a shade off the model's so it reads under the game's light
	"black": "#15161a",
	"material": "#3b4046",                  # the rims (the model left this one unnamed)
	"plastic": "#1b1d21",
	"paintedblack": "#101215",
	"carbonfiber": "#1a1c22",
	"grille1": "#101216",
	"grille3": "#101216",
	"grille6": "#101216",
	"grille7": "#101216",
	"grill4speakers": "#191b1f",
	"misc": "#b4231f",                      # the rear brake calipers
	"misc2": "#b4231f",                     # ... and the front ones
	"brakedisc": "#8b9095",
	"tiresidewall": "#17171a",
	"tiretreads": "#121214",
	"chrome": "#c7ccd2",
	"chromeenginepipesusegrill5asbwtobumptonormal": "#b9bec4",
	"aluminium": "#c2c7cd",
	"interioraluminium": "#aeb4ba",
	"badges": "#c9ced4",
	"mirror": "#aeb6bf",
	"interior": "#2a2522",                  # the cabin: dark leather
	"seatsadjusttheleathertextureusingcolorramporusinghsv": "#3a302b",
	"carpet": "#221e1c",
	"interiortrim": "#33302e",
	"interiortrim2": "#33302e",
	"interiorbadge": "#c9ced4",
	"interiorbuttons": "#45474b",
	"interiordisplay": "#1b2a33",
	"gauges": "#1a1c20",
	"matsupergt209": "#d8403a",             # the speedo needle
	"lights": "#dfe6ec",
	"headlights": "#eef3f7",
	"daylights": "#eaf2f8",
	"taillights": "#c0151a",
	"brakelights": "#d4181d",
	"reverselights": "#f0f1ea",
	"leftindicator": "#e8a22a",
	"rightindicator": "#e8a22a",
	"windshield": "#2c333c",                # the game draws one opaque surface: glass as a dark pane
	"otherglassesthanwindshield": "#262c34",
	"darkengineviewglass": "#1d2127",
	"enginedecals": "#2b2d31",              # what little of it is on the doors and cabin, not the engine
	"enginecover": "#15161a",
	"licenseplate": "#e8e8e4",
	"licenseplatebackground": "#dededa",
	"licenseplatelights": "#f0f0ea",
	"bolt2interior": "#8d9095",
}

## name -> {"p", "n", "c", "i"}: "body", and one for each wheel.
var part := {}
var _unpainted := {}
var _nose_z := 0.0
var _nose_n := 0
var _seat := Vector3.ZERO
var _seat_n := 0


func _initialize() -> void:
	var root := _load()
	if root == null:
		quit(1)
		return
	# (The model is authored Z-up, but Godot's glTF reader writes that turn into the nodes' own transforms, so
	# there is nothing to turn here: its length comes out along z and up is +y.)
	var found := []
	_walk(root, Transform3D.IDENTITY, found)   # each mesh with its place, multiplied out on the way down
	var dropped := 0
	for e in found:
		var mi: MeshInstance3D = e[0]
		var xf: Transform3D = e[1]
		var node := String(mi.name)
		if _starts_any(node, DROP_NODE):
			dropped += _tris(mi)
			continue
		_add(mi, xf, _which(node))
	for k in part:
		_weld_part(k, 0.0015, 0.0)
	print("the parts you cannot see: %d triangles off. %s" % [dropped, _counts()])

	# Which way does it face, and how big is it?
	var box := _box(part["body"]["p"])
	var s := LONG / box.size.z
	var flip := _nose_z / float(maxi(_nose_n, 1)) < 0.0
	print("as it comes: %.3f long, %.3f wide, %.3f high; the nose is at %s" % [
		box.size.z, box.size.x, box.size.y, "-z, so it gets turned round" if flip else "+z"])
	_scale_flip(s, flip)

	# Stand it on the ground -- which is where the tyres are, not where the chassis stops -- centred across, with
	# z=0 half way between the axles.
	var mid := {}
	for w in WHEELS:
		mid[w] = _box(part[w]["p"])
	box = _box(part["body"]["p"])
	var f_z: float = mid["Front Left Wheel"].get_center().z
	var r_z: float = mid["Rear Left Wheel"].get_center().z
	var floor_y := box.position.y
	for w in WHEELS:
		floor_y = minf(floor_y, mid[w].position.y)
	var shift := Vector3(-box.get_center().x, -floor_y, -(f_z + r_z) * 0.5)
	_shift(shift)

	# Each wheel is baked about its own middle, so the car can spin it where it stands.
	var axle := {}
	for w in WHEELS:
		axle[w] = _centre(w)
	var whole := _box(part["body"]["p"])
	for w in WHEELS:
		whole = whole.merge(AABB(_box(part[w]["p"]).position + axle[w], _box(part[w]["p"]).size))
	print("")
	print("MEASURED off the model -- these are VoxelCorvette's numbers:")
	print("  length %.3f m   width %.3f m (mirrors included)   height %.3f m" % [
		whole.size.z, whole.size.x, whole.size.y])
	print("  wheelbase %.3f m" % [absf(axle["Front Left Wheel"].z - axle["Rear Left Wheel"].z)])
	for w in WHEELS:
		var b := _box(part[w]["p"])
		print("  %-18s at %v   radius %.3f m   %.3f m wide" % [w, axle[w], maxf(b.size.y, b.size.z) * 0.5, b.size.x])
	print("  the steering wheel's middle: %v (the driver's eyes sit back and up from it)" % [
		_place(_seat / float(maxi(_seat_n, 1)), s, flip) + shift])
	if not _unpainted.is_empty():
		print("  NOT PAINTED (left as the model had them): %s" % ", ".join(_unpainted.keys()))

	# Save each part: the PC's as it is, and a cut-down one for the browser and the phone.
	for k in part:
		_save(k)
	quit()


## Which part a mesh belongs to: one of the four wheels, or the body.
static func _which(node: String) -> String:
	for w in WHEELS:
		if node.begins_with(w):
			return w
	return "body"


func _load() -> Node:
	var doc := GLTFDocument.new()
	var st := GLTFState.new()
	var err := doc.append_from_file(ProjectSettings.globalize_path(SRC), st)
	if err != OK:
		print("could not read %s: error %d" % [SRC, err])
		return null
	var root := doc.generate_scene(st)
	if root == null:
		print("%s held no scene" % SRC)
		return null
	root.transform = Transform3D.IDENTITY
	return root


## One mesh's triangles, moved by xf and coloured by its material's name, onto the part it belongs to.
func _add(mi: MeshInstance3D, xf: Transform3D, key: String) -> void:
	if not part.has(key):
		part[key] = {"p": PackedVector3Array(), "n": PackedVector3Array(),
			"c": PackedColorArray(), "i": PackedInt32Array()}
	var d: Dictionary = part[key]
	var m := mi.mesh
	var node := String(mi.name)
	var nb := xf.basis.inverse().transposed()        # normals don't move the way corners do
	for si in m.get_surface_count():
		var mat := mi.get_active_material(si)
		var mk := _mat_key(mat)
		if DROP_MAT.has(mk):
			continue
		var c := _paint(mk, mat)
		var a := m.surface_get_arrays(si)
		var sp: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var sn: PackedVector3Array = a[Mesh.ARRAY_NORMAL]
		var tri: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		if sp.is_empty():
			continue
		if tri.is_empty():
			tri = PackedInt32Array()
			for i in sp.size():
				tri.append(i)
		var base: int = d["p"].size()
		for i in sp.size():
			d["p"].append(xf * sp[i])
			d["n"].append((nb * (sn[i] if i < sn.size() else Vector3.UP)).normalized())
			d["c"].append(c)
		for v in tri:
			d["i"].append(base + v)
		# what we measure off the way it comes
		if node.begins_with("Steering Wheel") and not node.ends_with("Decals_0"):
			for i in sp.size():
				_seat += xf * sp[i]
				_seat_n += 1
		if _starts_any(node, NOSE_NODE):
			for i in sp.size():
				_nose_z += (xf * sp[i]).z
				_nose_n += 1


func _counts() -> String:
	var out := []
	for k in part:
		out.append("%s %d" % [k.to_lower().replace(" wheel", ""), part[k]["i"].size() / 3])
	return ", ".join(out) + " triangles"


func _scale_flip(s: float, flip: bool) -> void:
	for k in part:
		var d: Dictionary = part[k]
		for i in d["p"].size():
			d["p"][i] = _sf(d["p"][i], s, flip)
			d["n"][i] = _sf(d["n"][i], 1.0, flip)


func _shift(by: Vector3) -> void:
	for k in part:
		var d: Dictionary = part[k]
		for i in d["p"].size():
			d["p"][i] = d["p"][i] + by


## Takes a part's own middle off every corner, and gives back where that middle was.
func _centre(key: String) -> Vector3:
	var d: Dictionary = part[key]
	var c := _box(d["p"]).get_center()
	for i in d["p"].size():
		d["p"][i] = d["p"][i] - c
	return c


static func _sf(p: Vector3, s: float, flip: bool) -> Vector3:
	var q := p * s
	return Vector3(-q.x, q.y, -q.z) if flip else q


static func _place(p: Vector3, s: float, flip: bool) -> Vector3:
	return _sf(p, s, flip)


func _weld_part(key: String, eps: float, paint_step: float) -> void:
	var d: Dictionary = part[key]
	var w := _weld(d["p"], d["n"], d["c"], d["i"], eps, paint_step)
	d["p"] = w[0]
	d["n"] = w[1]
	d["c"] = w[2]
	d["i"] = w[3]


## The file a part goes to.
static func _file(key: String, low: bool) -> String:
	var base := "body" if key == "body" else key.to_lower().replace(" wheel", "").replace(" ", "_")
	return "%s/corvette_%s%s.res" % [DIR, base, "_low" if low else ""]


func _save(key: String) -> void:
	var d: Dictionary = part[key]
	print("")
	print("%s: %d triangles" % [key, d["i"].size() / 3])
	_write(part[key], d["i"], _file(key, false))
	# The cutter will not go far while every paint line is an edge it must keep, so for the browser's copy weld
	# coarsely across those too, then cut as far as it will go.
	var w := _weld(d["p"], d["n"], d["c"], d["i"], LOW_WELD, LOW_PAINT)
	var low := {"p": w[0], "n": w[1], "c": w[2], "i": w[3]}
	print("  for the cheap one, welded at %d mm, paint rounded to %d steps: %d triangles" % [
		roundi(LOW_WELD * 1000.0), roundi(LOW_PAINT), low["i"].size() / 3])
	_write(low, _cut(low, LOW_TRIS), _file(key, true), true)


## Cuts a mesh toward tris, running Godot's LOD pass again on what it gives back until the count stops coming
## down, and keeping every level it offers -- whichever came out nearest what we asked for wins.
static func _cut(d: Dictionary, tris: int) -> PackedInt32Array:
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = d["p"]
	a[Mesh.ARRAY_NORMAL] = d["n"]
	a[Mesh.ARRAY_COLOR] = d["c"]
	var best: PackedInt32Array = d["i"]
	var cur: PackedInt32Array = d["i"]
	for _pass in 10:
		var im := ImporterMesh.new()
		var b := a.duplicate()
		b[Mesh.ARRAY_INDEX] = cur
		im.add_surface(Mesh.PRIMITIVE_TRIANGLES, b)
		im.generate_lods(25.0, 60.0, [])
		var low := cur
		for l in im.get_surface_lod_count(0):
			var li := im.get_surface_lod_indices(0, l)
			if li.is_empty():
				continue
			if absi(li.size() / 3 - tris) < absi(best.size() / 3 - tris):
				best = li
			if li.size() < low.size():
				low = li
		if low.size() >= cur.size():
			break                                   # (it will not go any smaller)
		cur = low
		if cur.size() / 3 <= tris:
			break
	return best


## Only the corners this cut still uses, so the file is no bigger than it has to be.
static func _write(d: Dictionary, i: PackedInt32Array, out: String, smooth := false) -> void:
	var p: PackedVector3Array = d["p"]
	var n: PackedVector3Array = d["n"]
	var c: PackedColorArray = d["c"]
	var at := PackedInt32Array()
	at.resize(p.size())
	at.fill(-1)
	var p2 := PackedVector3Array()
	var n2 := PackedVector3Array()
	var c2 := PackedColorArray()
	var i2 := PackedInt32Array()
	for v in i:
		if at[v] < 0:
			at[v] = p2.size()
			p2.append(p[v])
			n2.append(n[v])
			c2.append(c[v])
		i2.append(at[v])
	if smooth:
		# The coarse weld averaged normals across the paint lines, which leaves a sunburst smeared over the
		# roof. Take them again off the triangles that actually survived the cut.
		var acc := PackedVector3Array()
		acc.resize(p2.size())
		acc.fill(Vector3.ZERO)
		for t in range(0, i2.size() - 2, 3):
			var f := (p2[i2[t + 1]] - p2[i2[t]]).cross(p2[i2[t + 2]] - p2[i2[t]])
			for k in 3:
				acc[i2[t + k]] = acc[i2[t + k]] + f        # (unnormalised: bigger faces count for more)
		for v in acc.size():
			n2[v] = acc[v].normalized() if acc[v].length() > 0.0 else n2[v]
	var b := []
	b.resize(Mesh.ARRAY_MAX)
	b[Mesh.ARRAY_VERTEX] = p2
	b[Mesh.ARRAY_NORMAL] = n2
	b[Mesh.ARRAY_COLOR] = c2
	b[Mesh.ARRAY_INDEX] = i2
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, b)
	m.resource_name = "Corvette"
	var err := ResourceSaver.save(m, out, ResourceSaver.FLAG_COMPRESS)
	if err != OK:
		print("  could not save %s: error %d" % [out, err])
		return
	print("  saved %s: %d triangles, %d corners" % [out.get_file(), i2.size() / 3, p2.size()])


## The 119 meshes are merged corner for corner, so every seam between them is a doubled-up row of corners, which
## the cutter treats as edges it must not touch. Welding those lets it carry on much further. Only corners whose
## faces point roughly the same way are merged: without that a thin part -- a wheel's spokes above all -- has its
## front and back welded into one sheet, and two opposite normals average to nothing to shade with.
static func _weld(p: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray,
		i: PackedInt32Array, eps: float, paint_step := 0.0) -> Array:
	var seen := {}
	var at := PackedInt32Array()
	at.resize(p.size())
	at.fill(-1)
	var p2 := PackedVector3Array()
	var n2 := PackedVector3Array()
	var c2 := PackedColorArray()
	for v in p.size():
		var q := p[v]
		var key := "%d,%d,%d,%s" % [roundi(q.x / eps), roundi(q.y / eps), roundi(q.z / eps), _paint_key(c[v], paint_step)]
		var here: Array = seen.get(key, [])
		var hit := -1
		for j in here:
			if n2[j].dot(n[v]) > 0.5:
				hit = j
				break
		if hit >= 0:
			at[v] = hit
			n2[hit] = (n2[hit] + n[v]).normalized()    # (the seam's two faces, averaged: it shades smooth)
		else:
			at[v] = p2.size()
			here.append(p2.size())
			seen[key] = here
			p2.append(q)
			n2.append(n[v])
			c2.append(c[v])
	var i2 := PackedInt32Array()
	for t in range(0, i.size() - 2, 3):
		var x := at[i[t]]
		var y := at[i[t + 1]]
		var z := at[i[t + 2]]
		if x == y or y == z or x == z:
			continue                                        # (collapsed to nothing by the weld)
		i2.append_array([x, y, z])
	return [p2, n2, c2, i2]


## A colour rounded to `step` steps a channel, for the weld's key. 0 keeps it exact.
static func _paint_key(c: Color, step: float) -> String:
	if step <= 0.0:
		return str(c.to_rgba32())
	return "%d_%d_%d" % [roundi(c.r * step), roundi(c.g * step), roundi(c.b * step)]


static func _mat_key(mat: Material) -> String:
	if mat == null:
		return ""
	var s := mat.resource_name.to_lower()
	for ch in [" ", "_", "[", "]", "-", "(", ")", "."]:
		s = s.replace(ch, "")
	return s


func _paint(key: String, mat: Material) -> Color:
	if PAINT.has(key):
		return Color(PAINT[key])
	if key != "":
		_unpainted[key] = true
	if mat is StandardMaterial3D:
		return (mat as StandardMaterial3D).albedo_color
	return Color(0.6, 0.6, 0.6)


static func _box(p: PackedVector3Array) -> AABB:
	if p.is_empty():
		return AABB()
	var b := AABB(p[0], Vector3.ZERO)
	for q in p:
		b = b.expand(q)
	return b


static func _starts_any(name: String, list) -> bool:
	for s in list:
		if name.begins_with(s):
			return true
	return false


static func _tris(mi: MeshInstance3D) -> int:
	var m := mi.mesh
	if m == null:
		return 0
	var n := 0
	for s in m.get_surface_count():
		var a := m.surface_get_arrays(s)
		var i: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		var v: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		n += (i.size() if i.size() > 0 else v.size()) / 3
	return n


## Every mesh in the model with the transform that puts it where it belongs, multiplied out on the way down.
## (Node3D.global_transform only answers for a node in a running tree, and this one never enters one.)
func _walk(n: Node, xf: Transform3D, out: Array) -> void:
	var here := xf
	if n is Node3D:
		here = xf * (n as Node3D).transform
	if n is MeshInstance3D and (n as MeshInstance3D).mesh != null:
		out.append([n as MeshInstance3D, here])
	for c in n.get_children():
		_walk(c, here, out)
