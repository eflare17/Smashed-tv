extends SceneTree
## You cannot walk through the Carousel (VoxelCarousel._solid).
##
## What was wrong: SkLunaRides built the Carousel as a building you only ever saw from outside, so the only collision
## it had was its piers and its black iron fence -- the ride inside had none at all. The voxel game takes the building
## away and keeps the fence with a gateway in the middle of each side, so the ride is something you walk right up to.
## Reproduced twice, and again here before the fix: from the ?carousel spot (11 m out, already inside the fence) you
## hold W and walk in through the platform's edge at ground level, through the middle column -- 0.18 m from its
## centre, the screen full of the mirrors' stripes -- and out the far side, stopped only by the fence behind it,
## 13.6 m out.
##
## Checked here, against the park as it is really built (dress() runs on every build, so this is ordinary play):
##   - the platform and the middle column are solid, by ray, at the heights and radii they are drawn at;
##   - the demolished building's piers are still gone -- the fix must not bring them back;
##   - the fence still has its collision (it was never the thing that was missing, and _open must not eat it);
##   - and the walk itself: hold W from the ?carousel spot and you stop at the platform's rim instead of ending up
##     inside the ride.
##
##   godot --headless --fixed-fps 60 --path godot -s res://test/voxel/stkilda_carousel_solid_test.gd -- --nosave
## Prints PASS / FAIL lines and "CAROUSEL SOLID: X passed, Y failed". Owned by the St Kilda session.

const C := preload("res://scripts/voxel/stkilda/voxel_carousel.gd")

var arena: VoxelArena
var sk: VoxelStKilda
var car: Node3D
var mid := Vector3.ZERO
var step := 0
var t := 0.0
var passed := 0
var failed := 0
var nearest := INF               # the nearest the middle you got while walking in

func _initialize() -> void:
	seed(20261129)
	arena = load("res://scripts/voxel/arena/voxel_arena.tscn").instantiate()
	root.add_child(arena)

func _check(ok: bool, what: String) -> void:
	print(("PASS " if ok else "FAIL ") + what)
	if ok:
		passed += 1
	else:
		failed += 1

## What a ray straight down from `up` m above a point `r` m out from the middle lands on: [the y it hit, the name of
## the node holding the shape] or [] for nothing.
func _down(r: float, up: float) -> Array:
	var from := mid + Vector3(r, up, 0)
	var q := PhysicsRayQueryParameters3D.create(from, from + Vector3(0, -up - 2.0, 0), SkData.LAYER_WORLD)
	var hit := arena.get_world_3d().direct_space_state.intersect_ray(q)
	return [] if hit.is_empty() else [hit.position.y, (hit.collider as Node).get_parent().name]

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 1.5:
				return false
			sk = arena.stkilda
			sk.go()
			step = 1
			t = 0.0
		1:
			if t < 1.0:
				return false
			car = sk.get_node_or_null("Carousel") as Node3D
			_check(car != null, "the park has a Carousel")
			if car == null:
				print("CAROUSEL SOLID: %d passed, %d failed" % [passed, failed])
				quit(1)
				return true
			mid = car.global_position
			# the platform: solid from the ground to its top, out to its rim, and nothing past it
			var on := _down(C.EDGE * 0.5, 6.0)
			_check(not on.is_empty() and is_equal_approx(on[0], C.FLOOR), "the platform is solid at its own top: hit y %s" % ("%.2f" % on[0] if not on.is_empty() else "nothing"))
			var rim := _down(C.EDGE - 0.1, 6.0)
			_check(not rim.is_empty() and is_equal_approx(rim[0], C.FLOOR), "solid right out to the rim (%.1f m out): hit y %s" % [C.EDGE - 0.1, "%.2f" % rim[0] if not rim.is_empty() else "nothing"])
			var off := _down(C.EDGE + 1.5, 6.0)
			_check(not off.is_empty() and off[0] < C.FLOOR * 0.5, "and the ground, not the platform, just past it (y %s)" % ("%.2f" % off[0] if not off.is_empty() else "nothing"))
			# the middle column: a ray across the ride at chest height on the platform stops at its face
			var from := mid + Vector3(-(C.EDGE + 4.0), C.FLOOR + 1.0, 0)
			var q := PhysicsRayQueryParameters3D.create(from, mid + Vector3(C.EDGE + 4.0, C.FLOOR + 1.0, 0), SkData.LAYER_WORLD)
			var across := arena.get_world_3d().direct_space_state.intersect_ray(q)
			var out := INF if across.is_empty() else Vector2(across.position.x - mid.x, across.position.z - mid.z).length()
			_check(not across.is_empty() and absf(out - C.MID) < 0.3, "the middle column is solid: a ray across the ride stops %s (it is %.1f m out)" % ["%.2f m out" % out if not across.is_empty() else "nowhere", C.MID])
			# the piers of the building that was demolished must still be gone, and the fence must still be there
			var piers := 0
			for c in car.get_children():
				if c is StaticBody3D:
					piers += 1
			_check(piers == 0, "the demolished building's piers are still gone (%d StaticBody3D directly under the Carousel)" % piers)
			var fence := 0
			for c in car.get_children():
				if c is Node3D and c.name != C.SOLID and not (c is StaticBody3D):
					for g in (c as Node).get_children():
						if g is StaticBody3D:
							fence += 1
			_check(fence >= 8, "the fence still has its collision (%d lengths of it)" % fence)
			step = 2
			t = 0.0
		2:
			# and the walk: from the ?carousel spot, hold W
			if t < 0.05:
				sk.stand_by_carousel()
				var e := InputEventKey.new()
				e.physical_keycode = KEY_W
				e.pressed = true
				Input.parse_input_event(e)
				return false
			var p: Vector3 = arena.player.global_position
			nearest = minf(nearest, Vector2(p.x - mid.x, p.z - mid.z).length())
			if t < 8.0:
				return false
			var e2 := InputEventKey.new()
			e2.physical_keycode = KEY_W
			e2.pressed = false
			Input.parse_input_event(e2)
			# the player's capsule is 0.35 m across, so stopping at the rim leaves them about EDGE + 0.35 out
			_check(nearest > C.EDGE, "holding W for 8 s stops you at the rim: nearest the middle %.2f m (the platform is %.1f m)" % [nearest, C.EDGE])
			_check(nearest > C.MID + 1.0, "you never end up inside the middle column (nearest %.2f m, it is %.1f m)" % [nearest, C.MID])
			print("CAROUSEL SOLID: %d passed, %d failed" % [passed, failed])
			quit(1 if failed > 0 else 0)
	return false
