class_name VoxelWall
extends Node3D
## A wall that looks like an ordinary smooth model until something hits it, and only then turns to voxels -- and
## only the part that was hit (the owner, 6 Dec: "Walls display as the normal smooth mesh by default. Nothing is
## voxels until it's hit").
##
## How it is put together
## ----------------------
## The smooth mesh is cut into sections of about a metre at load (`_split`), each its own MeshInstance3D. Nothing
## else happens: the wall is just a mesh in a few pieces, and it costs what the mesh costs.
##
## `hit(world_pos, radius)` is the only way in. It finds the sections the sphere touches, and for each one that is
## still smooth it voxelises THAT SECTION ALONE (`_voxelise`) and hides its smooth piece. The rest of the wall is
## never touched and never knows. Then it clears the voxels inside the sphere and remeshes just those sections.
##
## Voxelising reads the wall's own albedo through the mesh's UVs, so the voxels come out the colour of the bricks
## that were there -- which is what makes the swap hard to notice. Voxels behind the face are darkened, so a fresh
## hole looks broken open rather than painted on.
##
## The Poly Haven wall panels are facade skins with no thickness, so a section is built by finding which cells of
## the wall plane the mesh covers and filling them back by `wall_thickness`. A panel with a window in it leaves
## the window empty, because no triangle covers those cells.
##
## Each section is one chunk, greedy-meshed (`_remesh`): runs of same-coloured faces are merged into single quads,
## and only the chunk that changed is rebuilt. There is no node per voxel anywhere.
##
## Made for multiplayer later, not wired to it now
## -----------------------------------------------
## A hit is one call with a position, a radius and the wall's id. Everything else -- which sections woke up, which
## voxels went, what the chunks now look like -- follows from those three numbers and the wall's own mesh, the
## same way on every machine. So the network layer will only ever send the hit, never voxel data. Nothing here
## reaches for the network, and `hit_count` / `hits` are kept so a test (or a future host) can replay them.

signal wall_hit(wall_id: int, at: Vector3, radius: float)     # (for the network layer later; nothing listens yet)

@export var settings: VoxelWallSettings
## The smooth wall. Keep its UVs: they are how the voxels get their colour.
@export var wall_mesh: Mesh
@export var albedo: Texture2D
@export var normal_map: Texture2D
@export var orm: Texture2D
## Which way is "through" the wall. The extracted panels face along z.
@export_enum("x", "y", "z") var depth_axis := 2
## Tells this wall apart from the next one when a hit goes over the network later.
@export var wall_id := 0

var hit_count := 0
var hits: Array[Dictionary] = []      # [{at, radius}] -- every hit, in order, so it can be replayed
var _sections := {}                   # Vector3i -> Section
var _img: Image                       # the albedo, readable, for sampling
var _smooth_mat: StandardMaterial3D
var _vox_mat: StandardMaterial3D
var _box := AABB()
var _built := false


## One piece of wall: smooth to start with, voxels once it has been hit.
class Section:
	var cell: Vector3i
	var box: AABB                      # in the wall's own space
	var smooth: MeshInstance3D         # the slice of the original mesh (freed when it turns to voxels)
	var body: StaticBody3D
	var shape: CollisionShape3D
	var mi: MeshInstance3D             # the voxels
	var dim := Vector3i.ZERO           # how many voxels across, up and through
	var solid := PackedByteArray()     # one byte a voxel: 0 empty, 1 there
	var col := PackedColorArray()      # what colour each one is
	var live := 0                      # how many are left
	var on := false                    # has it turned to voxels yet

	func at(x: int, y: int, z: int) -> int:
		return (z * dim.y + y) * dim.x + x

	func inside(x: int, y: int, z: int) -> bool:
		return x >= 0 and y >= 0 and z >= 0 and x < dim.x and y < dim.y and z < dim.z

	func filled(x: int, y: int, z: int) -> bool:
		return inside(x, y, z) and solid[at(x, y, z)] != 0


func _ready() -> void:
	build()


func build() -> void:
	if _built or wall_mesh == null:
		return
	if settings == null:
		settings = VoxelWallSettings.new()
	_built = true
	_box = wall_mesh.get_aabb()
	_make_materials()
	_split()


func _make_materials() -> void:
	_smooth_mat = StandardMaterial3D.new()
	_smooth_mat.albedo_texture = albedo
	_smooth_mat.normal_enabled = normal_map != null
	_smooth_mat.normal_texture = normal_map
	if orm != null:
		_smooth_mat.ao_enabled = true
		_smooth_mat.ao_texture = orm
		_smooth_mat.ao_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_RED
		_smooth_mat.roughness_texture = orm
		_smooth_mat.roughness_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_GREEN
		_smooth_mat.metallic_texture = orm
		_smooth_mat.metallic_texture_channel = BaseMaterial3D.TEXTURE_CHANNEL_BLUE
	_smooth_mat.cull_mode = BaseMaterial3D.CULL_DISABLED      # the panels are single-sided sheets
	# the voxels carry their colour in the mesh, so one material does every chunk of every wall
	_vox_mat = StandardMaterial3D.new()
	_vox_mat.vertex_color_use_as_albedo = true
	_vox_mat.roughness = 0.92
	if albedo != null:
		_img = albedo.get_image()
		if _img != null:
			if _img.is_compressed():
				_img.decompress()
			_img.convert(Image.FORMAT_RGBA8)


## Cuts the smooth mesh into sections of about a metre, each its own MeshInstance3D, so one of them can be taken
## away later without touching the others. A triangle goes wholly to the section its middle is in -- they are
## millimetres across against a metre of section, so nothing visible straddles a join.
func _split() -> void:
	var s: float = settings.section_size
	var arrays := wall_mesh.surface_get_arrays(0)
	var pos: PackedVector3Array = arrays[Mesh.ARRAY_VERTEX]
	var nrm: PackedVector3Array = arrays[Mesh.ARRAY_NORMAL]
	var uv: PackedVector2Array = arrays[Mesh.ARRAY_TEX_UV]
	var idx: PackedInt32Array = arrays[Mesh.ARRAY_INDEX]
	if idx.is_empty():
		idx = PackedInt32Array()
		for i in pos.size():
			idx.append(i)
	var bucket := {}
	for t in range(0, idx.size() - 2, 3):
		var a := pos[idx[t]]
		var b := pos[idx[t + 1]]
		var c := pos[idx[t + 2]]
		var mid := (a + b + c) / 3.0
		var cell := _cell_of(mid, s)
		if not bucket.has(cell):
			bucket[cell] = PackedInt32Array()
		bucket[cell].append_array([idx[t], idx[t + 1], idx[t + 2]])
	for cell in bucket:
		var sec := Section.new()
		sec.cell = cell
		sec.box = AABB(Vector3(cell.x * s, cell.y * s, cell.z * s) + _box.position, Vector3(s, s, s))
		sec.smooth = MeshInstance3D.new()
		sec.smooth.name = "Smooth%d_%d_%d" % [cell.x, cell.y, cell.z]
		sec.smooth.mesh = _slice(pos, nrm, uv, bucket[cell])
		sec.smooth.material_override = _smooth_mat
		add_child(sec.smooth)
		sec.body = StaticBody3D.new()
		sec.body.name = "Body%d_%d_%d" % [cell.x, cell.y, cell.z]
		sec.shape = CollisionShape3D.new()
		sec.shape.shape = sec.smooth.mesh.create_trimesh_shape()
		sec.body.add_child(sec.shape)
		add_child(sec.body)
		_sections[cell] = sec


func _cell_of(local: Vector3, s: float) -> Vector3i:
	var p := local - _box.position
	return Vector3i(floori(p.x / s), floori(p.y / s), floori(p.z / s))


static func _slice(pos: PackedVector3Array, nrm: PackedVector3Array, uv: PackedVector2Array,
		idx: PackedInt32Array) -> ArrayMesh:
	var at := {}
	var p2 := PackedVector3Array()
	var n2 := PackedVector3Array()
	var u2 := PackedVector2Array()
	var i2 := PackedInt32Array()
	for v in idx:
		if not at.has(v):
			at[v] = p2.size()
			p2.append(pos[v])
			n2.append(nrm[v] if v < nrm.size() else Vector3.UP)
			u2.append(uv[v] if v < uv.size() else Vector2.ZERO)
		i2.append(at[v])
	var a := []
	a.resize(Mesh.ARRAY_MAX)
	a[Mesh.ARRAY_VERTEX] = p2
	a[Mesh.ARRAY_NORMAL] = n2
	a[Mesh.ARRAY_TEX_UV] = u2
	a[Mesh.ARRAY_INDEX] = i2
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, a)
	return m


# ---------------------------------------------------------------- the one way in

## Something hit the wall here. This is the whole public surface: a place, how big a bite, and (through wall_id)
## which wall. Everything that follows is worked out from those, identically on any machine, which is what will
## let the network send only this later.
func hit(world_at: Vector3, radius := -1.0) -> int:
	if not _built:
		build()
	var r: float = settings.hit_radius if radius <= 0.0 else radius
	var local := to_local(world_at)
	hit_count += 1
	hits.append({"at": world_at, "radius": r})
	var touched := {}
	var s: float = settings.section_size
	var lo := _cell_of(local - Vector3.ONE * r, s)
	var hi := _cell_of(local + Vector3.ONE * r, s)
	for x in range(lo.x, hi.x + 1):
		for y in range(lo.y, hi.y + 1):
			for z in range(lo.z, hi.z + 1):
				var cell := Vector3i(x, y, z)
				if not _sections.has(cell):
					continue
				var sec: Section = _sections[cell]
				if not sec.box.grow(r).has_point(local):
					continue
				if not sec.on:
					_voxelise(sec)
				if _carve(sec, local, r) > 0:
					touched[cell] = true
	for cell in touched:
		_remesh(_sections[cell])
	if not touched.is_empty():
		_debris(world_at, r)
	wall_hit.emit(wall_id, world_at, r)
	return touched.size()


## Turns one section from a smooth mesh into voxels, coloured off the wall's own texture.
##
## The wall plane is whichever two axes are not `depth_axis`. Each triangle is walked over the cells of that plane
## it covers; a cell the mesh covers becomes a column of solid voxels going back `wall_thickness`, and takes the
## colour of the texture where that triangle sits. A cell no triangle covers -- a window -- stays empty.
func _voxelise(sec: Section) -> void:
	var vs: float = settings.voxel_size
	var s: float = settings.section_size
	var depth: float = settings.wall_thickness
	var ax := _plane_axes()
	var n_u := maxi(1, ceili(s / vs))
	var n_v := maxi(1, ceili(s / vs))
	var n_d := maxi(1, ceili(depth / vs))
	sec.dim = Vector3i(n_u, n_v, n_d)
	sec.solid = PackedByteArray()
	sec.solid.resize(n_u * n_v * n_d)
	sec.col = PackedColorArray()
	sec.col.resize(n_u * n_v * n_d)
	sec.live = 0
	# which plane cells the mesh covers, and the colour there
	var face := {}
	var m: ArrayMesh = sec.smooth.mesh
	if m != null and m.get_surface_count() > 0:
		var a := m.surface_get_arrays(0)
		var pos: PackedVector3Array = a[Mesh.ARRAY_VERTEX]
		var uv: PackedVector2Array = a[Mesh.ARRAY_TEX_UV]
		var idx: PackedInt32Array = a[Mesh.ARRAY_INDEX]
		for t in range(0, idx.size() - 2, 3):
			_paint(face, sec, ax, pos[idx[t]], pos[idx[t + 1]], pos[idx[t + 2]],
				uv[idx[t]] if idx[t] < uv.size() else Vector2.ZERO,
				uv[idx[t + 1]] if idx[t + 1] < uv.size() else Vector2.ZERO,
				uv[idx[t + 2]] if idx[t + 2] < uv.size() else Vector2.ZERO)
	var dark: float = settings.inside_darken
	for key in face:
		var c: Vector2i = key
		if c.x < 0 or c.y < 0 or c.x >= n_u or c.y >= n_v:
			continue
		var base: Color = face[key]
		for d in n_d:
			var i := sec.at(c.x, c.y, d)
			sec.solid[i] = 1
			# behind the face it is the inside of a brick wall, not more wall face
			sec.col[i] = base if d == 0 else base.darkened(dark * clampf(float(d) / maxf(float(n_d - 1), 1.0), 0.25, 1.0))
			sec.live += 1
	sec.on = true
	if sec.smooth:
		sec.smooth.queue_free()
		sec.smooth = null


## Walks one triangle over the plane cells it covers, remembering the texture colour at each.
func _paint(face: Dictionary, sec: Section, ax: Array, a: Vector3, b: Vector3, c: Vector3,
		ua: Vector2, ub: Vector2, uc: Vector2) -> void:
	var vs: float = settings.voxel_size
	var u: int = ax[0]
	var v: int = ax[1]
	var o := sec.box.position
	var pa := Vector2(a[u] - o[u], a[v] - o[v])
	var pb := Vector2(b[u] - o[u], b[v] - o[v])
	var pc := Vector2(c[u] - o[u], c[v] - o[v])
	var lo := Vector2i(floori(minf(pa.x, minf(pb.x, pc.x)) / vs), floori(minf(pa.y, minf(pb.y, pc.y)) / vs))
	var hi := Vector2i(ceili(maxf(pa.x, maxf(pb.x, pc.x)) / vs), ceili(maxf(pa.y, maxf(pb.y, pc.y)) / vs))
	var area := (pb - pa).cross(pc - pa)
	for cx in range(lo.x, hi.x + 1):
		for cy in range(lo.y, hi.y + 1):
			var key := Vector2i(cx, cy)
			if face.has(key):
				continue
			var p := Vector2((cx + 0.5) * vs, (cy + 0.5) * vs)
			var w := _bary(pa, pb, pc, p, area)
			if w == Vector3.INF:
				continue
			var tex := ua * w.x + ub * w.y + uc * w.z
			face[key] = _sample(tex)


## Where p sits inside the triangle, as the three corner weights. INF if it is outside.
static func _bary(a: Vector2, b: Vector2, c: Vector2, p: Vector2, area: float) -> Vector3:
	if absf(area) < 1e-12:
		return Vector3.INF
	var w0 := (b - p).cross(c - p) / area
	var w1 := (c - p).cross(a - p) / area
	var w2 := 1.0 - w0 - w1
	const E := -0.0001
	if w0 < E or w1 < E or w2 < E:
		return Vector3.INF
	return Vector3(w0, w1, w2)


## The wall's own albedo at a UV. Grey if there is no texture to read.
func _sample(uv: Vector2) -> Color:
	if _img == null:
		return Color(0.55, 0.5, 0.47)
	var w := _img.get_width()
	var h := _img.get_height()
	var x := posmod(int(uv.x * w), w)
	var y := posmod(int((1.0 - uv.y) * h), h)
	return _img.get_pixel(x, y)


func _plane_axes() -> Array:
	match depth_axis:
		0: return [1, 2]
		1: return [0, 2]
		_: return [0, 1]


## Clears the voxels inside a sphere. Gives back how many went.
func _carve(sec: Section, local_at: Vector3, r: float) -> int:
	if not sec.on or sec.live <= 0:
		return 0
	var vs: float = settings.voxel_size
	var ax := _plane_axes()
	var u: int = ax[0]
	var v: int = ax[1]
	var d: int = depth_axis
	var o := sec.box.position
	var took := 0
	var rr := r * r
	for z in sec.dim.z:
		for y in sec.dim.y:
			for x in sec.dim.x:
				var i := sec.at(x, y, z)
				if sec.solid[i] == 0:
					continue
				var p := Vector3.ZERO
				p[u] = o[u] + (x + 0.5) * vs
				p[v] = o[v] + (y + 0.5) * vs
				p[d] = o[d] + (z + 0.5) * vs
				if p.distance_squared_to(local_at) <= rr:
					sec.solid[i] = 0
					sec.live -= 1
					took += 1
	return took


# ---------------------------------------------------------------- the chunk's mesh

## Rebuilds ONE chunk, greedy-meshed: every face of every voxel that has nothing next to it, with runs of the same
## colour merged into as few quads as they will go. Nothing else in the wall is rebuilt.
func _remesh(sec: Section) -> void:
	if sec.mi == null:
		sec.mi = MeshInstance3D.new()
		sec.mi.name = "Vox%d_%d_%d" % [sec.cell.x, sec.cell.y, sec.cell.z]
		sec.mi.material_override = _vox_mat
		add_child(sec.mi)
	if sec.live <= 0:
		sec.mi.mesh = null
		if sec.shape:
			sec.shape.disabled = true
		return
	var vs: float = settings.voxel_size
	var ax := _plane_axes()
	var axis := [0, 0, 0]
	axis[0] = ax[0]
	axis[1] = ax[1]
	axis[2] = depth_axis
	var o := sec.box.position
	var p := PackedVector3Array()
	var n := PackedVector3Array()
	var c := PackedColorArray()
	var idx := PackedInt32Array()
	# six directions; for each, sweep the slices and merge rectangles of the same colour
	for dir_i in 6:
		var a := dir_i / 2            # 0,1,2 -- which of the three grid axes we look along
		var back := dir_i % 2 == 1
		var a_u := (a + 1) % 3
		var a_v := (a + 2) % 3
		var dim := [sec.dim.x, sec.dim.y, sec.dim.z]
		for layer in dim[a]:
			var used := {}
			for vv in dim[a_v]:
				for uu in dim[a_u]:
					var key := Vector2i(uu, vv)
					if used.has(key):
						continue
					var cell := _xyz(a, layer, a_u, uu, a_v, vv)
					if not sec.filled(cell.x, cell.y, cell.z):
						continue
					var nb := cell
					nb[a] += -1 if back else 1
					if sec.filled(nb.x, nb.y, nb.z):
						continue                     # (buried: no face here)
					var colour := sec.col[sec.at(cell.x, cell.y, cell.z)]
					# how wide this run goes ...
					var w := 1
					while uu + w < dim[a_u] and not used.has(Vector2i(uu + w, vv)) \
							and _same(sec, a, layer, a_u, uu + w, a_v, vv, back, colour):
						w += 1
					# ... and how tall, as long as the whole row matches
					var hgt := 1
					while vv + hgt < dim[a_v]:
						var ok := true
						for k in w:
							if used.has(Vector2i(uu + k, vv + hgt)) \
									or not _same(sec, a, layer, a_u, uu + k, a_v, vv + hgt, back, colour):
								ok = false
								break
						if not ok:
							break
						hgt += 1
					for k in w:
						for j in hgt:
							used[Vector2i(uu + k, vv + j)] = true
					_quad(p, n, c, idx, o, vs, axis, a, layer, a_u, uu, w, a_v, vv, hgt, back, colour)
	if idx.is_empty():
		sec.mi.mesh = null
		return
	var arr := []
	arr.resize(Mesh.ARRAY_MAX)
	arr[Mesh.ARRAY_VERTEX] = p
	arr[Mesh.ARRAY_NORMAL] = n
	arr[Mesh.ARRAY_COLOR] = c
	arr[Mesh.ARRAY_INDEX] = idx
	var m := ArrayMesh.new()
	m.add_surface_from_arrays(Mesh.PRIMITIVE_TRIANGLES, arr)
	sec.mi.mesh = m
	if sec.shape:
		sec.shape.shape = m.create_trimesh_shape()
		sec.shape.disabled = false


static func _xyz(a: int, layer: int, a_u: int, uu: int, a_v: int, vv: int) -> Vector3i:
	var o := Vector3i.ZERO
	o[a] = layer
	o[a_u] = uu
	o[a_v] = vv
	return o


## Is the voxel at (uu, vv) in this layer there, uncovered on this side, and the same colour?
func _same(sec: Section, a: int, layer: int, a_u: int, uu: int, a_v: int, vv: int, back: bool, colour: Color) -> bool:
	var cell := _xyz(a, layer, a_u, uu, a_v, vv)
	if not sec.filled(cell.x, cell.y, cell.z):
		return false
	var nb := cell
	nb[a] += -1 if back else 1
	if sec.filled(nb.x, nb.y, nb.z):
		return false
	return sec.col[sec.at(cell.x, cell.y, cell.z)].is_equal_approx(colour)


## One merged face, w by h voxels across, as two triangles.
static func _quad(p: PackedVector3Array, n: PackedVector3Array, c: PackedColorArray, idx: PackedInt32Array,
		o: Vector3, vs: float, axis: Array, a: int, layer: int, a_u: int, uu: int, w: int,
		a_v: int, vv: int, h: int, back: bool, colour: Color) -> void:
	var wa: int = axis[a]
	var wu: int = axis[a_u]
	var wv: int = axis[a_v]
	var d := float(layer + (0 if back else 1)) * vs
	var corner := func(du: int, dv: int) -> Vector3:
		var q := Vector3.ZERO
		q[wa] = o[wa] + d
		q[wu] = o[wu] + (uu + du) * vs
		q[wv] = o[wv] + (vv + dv) * vs
		return q
	var nv := Vector3.ZERO
	nv[wa] = -1.0 if back else 1.0
	var base := p.size()
	var q0: Vector3 = corner.call(0, 0)
	var q1: Vector3 = corner.call(w, 0)
	var q2: Vector3 = corner.call(w, h)
	var q3: Vector3 = corner.call(0, h)
	for q in [q0, q1, q2, q3]:
		p.append(q)
		n.append(nv)
		c.append(colour)
	if back:
		idx.append_array([base, base + 2, base + 1, base, base + 3, base + 2])
	else:
		idx.append_array([base, base + 1, base + 2, base, base + 2, base + 3])


# ---------------------------------------------------------------- odds and ends

## A few clumps of rubble thrown out of the hit. Cosmetic, and deliberately not one body per voxel: six little
## meshes that fly, fall and are gone in a few seconds.
func _debris(world_at: Vector3, r: float) -> void:
	var n: int = settings.debris_clumps
	if n <= 0:
		return
	for i in n:
		var d := Debris.new()
		d.life = settings.debris_life
		d.vel = Vector3(randf_range(-1.0, 1.0), randf_range(0.3, 1.2), randf_range(-1.0, 1.0)).normalized() \
			* settings.debris_speed * randf_range(0.5, 1.2)
		var box := BoxMesh.new()
		var k: float = settings.voxel_size * randf_range(1.5, 3.5)
		box.size = Vector3(k, k, k)
		d.mesh = box
		# its own material: the chunks' one reads vertex colours, and a BoxMesh has none, so rubble came out
		# white instead of brick
		var dm := StandardMaterial3D.new()
		dm.albedo_color = _sample(Vector2(randf(), randf())) if _img != null else Color(0.5, 0.45, 0.42)
		dm.roughness = 0.95
		d.material_override = dm
		d.position = to_local(world_at) + Vector3(randf_range(-r, r), randf_range(-r, r), randf_range(-r, r)) * 0.5
		add_child(d)


## One clump of rubble: it flies, it falls, it goes away. No physics body.
class Debris extends MeshInstance3D:
	var vel := Vector3.ZERO
	var life := 4.0
	var _t := 0.0
	var _spin := Vector3(randf_range(-6.0, 6.0), randf_range(-6.0, 6.0), randf_range(-6.0, 6.0))

	func _process(dt: float) -> void:
		_t += dt
		if _t >= life:
			queue_free()
			return
		vel.y -= 9.8 * dt
		position += vel * dt
		rotation += _spin * dt
		if _t > life - 1.0:
			transparency = clampf(_t - (life - 1.0), 0.0, 0.95)   # (it fades out rather than vanishing)


## How many voxels this wall is carrying right now (the HUD).
func voxel_count() -> int:
	var n := 0
	for cell in _sections:
		n += (_sections[cell] as Section).live
	return n


## How many of its sections have woken up.
func live_sections() -> int:
	var n := 0
	for cell in _sections:
		if (_sections[cell] as Section).on:
			n += 1
	return n


func section_count() -> int:
	return _sections.size()


## Back to a whole smooth wall (the test scene's R).
func reset() -> void:
	for cell in _sections:
		var sec: Section = _sections[cell]
		if sec.smooth:
			sec.smooth.queue_free()
		if sec.mi:
			sec.mi.queue_free()
		if sec.body:
			sec.body.queue_free()
	_sections.clear()
	hits.clear()
	hit_count = 0
	_built = false
	build()
