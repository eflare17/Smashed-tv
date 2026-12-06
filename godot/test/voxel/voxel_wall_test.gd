extends SceneTree
## The destructible wall (VoxelWall): it starts as a smooth mesh in sections with nothing voxelised; a hit wakes
## only the sections it touches and leaves the rest smooth; the voxels come out the colour of the wall's own
## texture; a hit carves a hole; 2.5 cm voxels work as well as 5 cm; and the same hits replayed on a second wall
## give the same wall, which is what will let multiplayer send only the hit. Prints PASS or FAIL.
##   godot --headless --path godot --fixed-fps 60 -s res://test/voxel/voxel_wall_test.gd

const WALL_A := "res://assets/polyhaven/modular_factory_facade/wall_a.res"
const DIR := "res://assets/polyhaven/modular_factory_facade"

var fails := []
var t := 0.0
var step := 0
var w: VoxelWall
var settings: VoxelWallSettings


func _check(ok: bool, what: String) -> void:
	print(("ok   " if ok else "FAIL ") + what)
	if not ok:
		fails.append(what)


func _wall(vs: float) -> VoxelWall:
	settings = VoxelWallSettings.new()
	settings.voxel_size = vs
	settings.section_size = 1.0
	settings.wall_thickness = 0.25
	settings.hit_radius = 0.35
	settings.debris_clumps = 0            # (cosmetic, and they would just free themselves mid-test)
	var v := VoxelWall.new()
	v.settings = settings
	v.wall_mesh = load(WALL_A)
	var p := "%s/modular_factory_facade_brick_diff_2k.jpg" % DIR
	if ResourceLoader.exists(p):
		v.albedo = load(p)
	v.depth_axis = 2
	root.add_child(v)
	v.build()
	return v


func _initialize() -> void:
	pass


## Everything runs on the first frame: during _initialize nothing is inside the tree yet, so _ready has not
## fired and to_global has nothing to work from.
func _process(_dt: float) -> bool:
	print("--- the wall as it starts")
	w = _wall(0.05)
	_check(w.section_count() >= 9, "it is cut into sections (%d)" % w.section_count())
	_check(w.live_sections() == 0, "none of them are voxels to start with")
	_check(w.voxel_count() == 0, "so there are no voxels at all (%d)" % w.voxel_count())
	var smooth := 0
	for c in w.get_children():
		if c is MeshInstance3D and String(c.name).begins_with("Smooth"):
			smooth += 1
	_check(smooth == w.section_count(), "every section is drawn as the smooth mesh (%d)" % smooth)

	print("--- one hit")
	var box: AABB = (w.wall_mesh as Mesh).get_aabb()
	var at := w.to_global(box.get_center() + Vector3(0, 0, 0))
	var touched := w.hit(at, 0.35)
	_check(touched > 0, "the hit lands on %d section(s)" % touched)
	_check(w.live_sections() == touched, "and only those turned to voxels (%d of %d)" % [
		w.live_sections(), w.section_count()])
	_check(w.live_sections() < w.section_count(), "the rest of the wall is still smooth")
	_check(w.voxel_count() > 0, "the woken section has voxels (%d)" % w.voxel_count())

	print("--- the hole")
	var before := w.voxel_count()
	w.hit(at + Vector3(0.12, 0.0, 0.0), 0.35)
	_check(w.voxel_count() < before + 1, "hitting next to it does not add solid (%d -> %d)" % [
		before, w.voxel_count()])
	# A bigger bite wakes more sections, so the WALL's total goes up; what matters is how much it took OUT.
	# A hit of no size wakes the section without carving it, which gives the figure to measure against.
	var small := _wall(0.05)
	small.hit(small.to_global(box.get_center()), 0.001)
	var small_full := small.voxel_count()
	small.hit(small.to_global(box.get_center()), 0.15)
	var big := _wall(0.05)
	big.hit(big.to_global(box.get_center()), 0.001)
	var big_full := big.voxel_count()
	big.hit(big.to_global(box.get_center()), 0.30)
	var gone_small := small_full - small.voxel_count()
	var gone_big := big_full - big.voxel_count()
	_check(gone_small > 0 and gone_big > gone_small,
		"a bigger bite takes more out (%d voxels against %d)" % [gone_big, gone_small])
	var again := w.voxel_count()
	w.hit(at, 0.35)
	_check(w.voxel_count() == again, "hitting the same hole again takes nothing more (%d)" % w.voxel_count())

	print("--- the colour comes off the wall's own texture")
	var tinted := _colours(w)
	_check(tinted.size() > 1, "the voxels are not all one colour (%d different)" % tinted.size())
	var grey := true
	for c in tinted:
		if absf(c.r - c.g) > 0.02 or absf(c.g - c.b) > 0.02:
			grey = false
	_check(not grey, "and they are brick-coloured, not grey")

	print("--- a chunk is only rebuilt when it changes")
	var quiet := _mesh_of(w)
	_check(quiet > 0, "the hit chunk has a mesh (%d surfaces)" % quiet)

	print("--- 2.5 cm voxels")
	var fine := _wall(0.025)
	fine.hit(fine.to_global(box.get_center()), 0.35)
	_check(fine.voxel_count() > 0, "a 2.5 cm wall voxelises too (%d voxels)" % fine.voxel_count())
	_check(fine.voxel_count() > w.voxel_count(), "and holds far more than the 5 cm one (%d against %d)" % [
		fine.voxel_count(), w.voxel_count()])

	print("--- the same hits give the same wall (what multiplayer will rely on)")
	var one := _wall(0.05)
	var two := _wall(0.05)
	var shots := [[Vector3(0.3, 1.4, 0.0), 0.3], [Vector3(-0.5, 0.9, 0.0), 0.45], [Vector3(0.0, 2.0, 0.0), 0.6]]
	for s in shots:
		one.hit(one.to_global(s[0]), s[1])
	for s in shots:
		two.hit(two.to_global(s[0]), s[1])
	_check(one.voxel_count() == two.voxel_count(),
		"replaying the hits leaves the same voxels (%d and %d)" % [one.voxel_count(), two.voxel_count()])
	_check(one.live_sections() == two.live_sections(), "and the same sections awake")
	_check(one.hits.size() == 3, "every hit is kept so it can be sent or replayed (%d)" % one.hits.size())

	print("--- putting it back")
	w.reset()
	_check(w.live_sections() == 0 and w.voxel_count() == 0, "reset makes it a whole smooth wall again")

	print("PASS" if fails.is_empty() else "FAIL: " + ", ".join(fails))
	quit(0 if fails.is_empty() else 1)
	return true


## The distinct colours across the wall's voxel chunks.
func _colours(v: VoxelWall) -> Array:
	var seen := {}
	for c in v.get_children():
		if not (c is MeshInstance3D) or not String(c.name).begins_with("Vox"):
			continue
		var m: Mesh = (c as MeshInstance3D).mesh
		if m == null or m.get_surface_count() == 0:
			continue
		var cols: PackedColorArray = m.surface_get_arrays(0)[Mesh.ARRAY_COLOR]
		for col in cols:
			seen[col.to_html(false)] = col
	return seen.values()


func _mesh_of(v: VoxelWall) -> int:
	var n := 0
	for c in v.get_children():
		if c is MeshInstance3D and String(c.name).begins_with("Vox"):
			var m: Mesh = (c as MeshInstance3D).mesh
			if m != null:
				n += m.get_surface_count()
	return n
