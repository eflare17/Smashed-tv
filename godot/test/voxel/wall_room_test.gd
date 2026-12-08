extends SceneTree
## "Wall Test" on the phone (VoxelWallRoom): it is in the phone's list, travelling there puts you in front of the
## walls, a shot through the arena's own weapon path takes a bite out of one, a swing does too, and the phone's
## Home puts you back where you were with the arena's own sky. Prints PASS or FAIL.
##   godot --headless --path godot --fixed-fps 60 -s res://test/voxel/wall_room_test.gd

var arena: VoxelArena
var room: VoxelWallRoom
var t := 0.0
var step := 0
var fails := []
var _was := Vector3.ZERO

func _initialize() -> void:
	arena = load("res://scripts/voxel/arena/voxel_arena.tscn").instantiate()
	root.add_child(arena)

func _check(ok: bool, what: String) -> void:
	print(("ok   " if ok else "FAIL ") + what)
	if not ok:
		fails.append(what)

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 2.5:
				return false
			room = arena.wall_room
			_check(room != null, "the arena builds the room")
			var ids := []
			for p in VoxelPhone.PLACES:
				ids.append(p[0])
			_check(ids.has("walls"), "the phone lists it (%s)" % ", ".join(ids))
			_check(not room.active, "you are not in it to start with")
			_was = arena.player.global_position
			step = 1
			t = 0.0
		1:
			if t < 0.3:
				return false
			room.go()
			_check(room.active, "travelling there turns it on")
			_check(room.walls.size() == VoxelAlley.COLS * VoxelAlley.ROWS,
				"the brick side is built out of %d panels you can break" % room.walls.size())
			_check(arena.player.global_position.distance_to(VoxelWallRoom.AT) < 30.0,
				"and it stands you at the end of the street")
			var vox := 0
			for w in room.walls:
				vox += w.voxel_count()
			_check(vox == 0, "nothing is voxels yet (%d)" % vox)
			step = 2
			t = 0.0
		2:
			if t < 0.5:
				return false
			# a shot, the way the arena's own gun path reports one
			var w0: VoxelWall = room.walls[0]
			var face: Vector3 = w0.to_global((w0.wall_mesh as Mesh).get_aabb().get_center())
			var took: bool = room.world_shot(face, Vector3(0, 0, -1))
			_check(took, "a shot on the wall lands")
			_check(w0.voxel_count() > 0, "and that bit turned to voxels (%d)" % w0.voxel_count())
			_check(w0.live_sections() < w0.section_count(),
				"while the rest stayed smooth (%d of %d live)" % [w0.live_sections(), w0.section_count()])
			_check(not room.world_shot(VoxelWallRoom.AT + Vector3(0, 40, 0), Vector3.DOWN),
				"a shot into the sky hits no wall")
			step = 3
			t = 0.0
		3:
			if t < 0.3:
				return false
			# a swing, the way VoxelMelee.wall_strike reports one
			var w1: VoxelWall = room.walls[3]
			var at: Vector3 = w1.to_global((w1.wall_mesh as Mesh).get_aabb().get_center())
			var from := at + Vector3(0, 0, 1.4)
			var n: int = room.melee_strike(from, Vector3(0, 0, -1), 2.4, 0.35)
			_check(n > 0, "a swing on the other wall lands")
			_check(w1.voxel_count() > 0, "and takes a bite (%d voxels)" % w1.voxel_count())
			step = 4
			t = 0.0
		4:
			if t < 0.3:
				return false
			# On the browser and the phone the alley's 51 MB of models are not shipped, so the entry must be
			# greyed out and refuse to move you -- not fade to black and strand you in an empty room.
			_check(arena.phone.why_not("walls") == "", "on a PC it is offered")
			VoxelPhone.pretend_no_walls = true
			_check(arena.phone.why_not("walls") == "PC version only",
				"where its models are not shipped it says so (%s)" % arena.phone.why_not("walls"))
			var where := arena.player.global_position
			arena.phone.travel("walls")
			_check(arena.player.global_position.is_equal_approx(where), "and picking it moves you nowhere")
			VoxelPhone.pretend_no_walls = false
			step = 5
			t = 0.0
		5:
			if t < 0.3:
				return false
			room.home()
			_check(not room.active, "the phone's Home turns it off")
			_check(arena.player.global_position.distance_to(_was) < 1.0, "and puts you back where you were")
			print("PASS" if fails.is_empty() else "FAIL: " + ", ".join(fails))
			quit(0 if fails.is_empty() else 1)
	return false
