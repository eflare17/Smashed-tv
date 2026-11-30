extends SceneTree
## Pictures of the Corvette in St Kilda (VoxelCorvette): parked where you find it, the wheels on the road and not
## sunk into it, the view from behind while you drive, and the view from the driver's seat. The driving itself is
## checked in stkilda_corvette_test.gd; this is for the look of it. Owned by the St Kilda session.
##   xvfb-run -a godot --path godot --resolution 1600x900 --fixed-fps 30 -s res://test/voxel/stkilda_corvette_shots.gd -- --out=<dir>

var arena: VoxelArena
var sk: VoxelStKilda
var c: VoxelCorvette
var t := 0.0
var step := 0
var out := ""
var aimed := false

func _initialize() -> void:
	for x in OS.get_cmdline_user_args():
		if x.begins_with("--out="):
			out = x.trim_prefix("--out=")
	arena = load("res://scripts/voxel/arena/voxel_arena.tscn").instantiate()
	root.add_child(arena)

## Points the car's own camera at a spot from `from` (both world). The car's camera is used rather than your own
## because it is top_level and nothing else moves it while the car is parked, so what is aimed is what is drawn.
func _look_from(at: Vector3, from: Vector3) -> void:
	c.cam.current = true
	c.cam.global_position = from
	c.cam.look_at(at, Vector3.UP)

## Aim on one turn, save on the next: what the window holds is the frame drawn before this call.
func _shot(name: String) -> bool:
	if not aimed:
		aimed = true
		t = 0.0
		return false
	if out != "":
		root.get_texture().get_image().save_png("%s/corvette_%s.png" % [out, name])
		print("SHOT ", name)
	aimed = false
	t = 0.0
	return true

func _hold(k: Key, down: bool) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = k
	e.pressed = down
	Input.parse_input_event(e)

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 2.5:
				return false
			sk = arena.stkilda
			sk.go()
			c = sk.corvette
			print("the car is parked at %v, yaw %.2f" % [c.pos, c.yaw])
			print("  node global %v, visible %s (sk visible %s), body mesh %s, parent %s" % [
				c.global_position, c.visible, sk.visible, c._body.mesh != null, c.get_parent().name])
			print("  sk global origin %v" % [sk.global_transform.origin])
			print("  where you arrive: %v;  the car is %.1f m from there" % [
				arena.player.global_position, arena.player.global_position.distance_to(c.pos)])
			step = 1
			t = 0.0
		1:
			# what you see from where you arrive, turned round to face it: the car is on the Esplanade behind
			# you, not on the forecourt, which is the first thing anyone asks
			if t < 1.0 and not aimed:
				return false
			var stood: Vector3 = arena.player.global_position + Vector3(0, 1.7, 0)
			_look_from(c.pos + Vector3(0, 0.7, 0), stood)
			if _shot("from_where_you_arrive"):
				step = 11
			return false
		11:
			# how you come upon it: from the side and a bit above, close enough to see the tyres on the road
			if t < 1.0 and not aimed:
				return false
			var side := Basis(Vector3.UP, c.yaw) * Vector3(1, 0, 0)
			_look_from(c.pos + Vector3(0, 0.6, 0), c.pos + side * 6.5 + Vector3(0, 2.0, -3.0))
			if _shot("parked"):
				step = 2
		2:
			# close on the front wheel: is it standing on the road or sunk into it?
			var fwd := Basis(Vector3.UP, c.yaw) * Vector3(0, 0, 1)
			var side2 := Basis(Vector3.UP, c.yaw) * Vector3(1, 0, 0)
			var wheel := c.pos + fwd * 1.36 + side2 * 0.82 + Vector3(0, 0.32, 0)
			_look_from(wheel, wheel + side2 * 2.2 + Vector3(0, 0.5, 0.8))
			if _shot("wheel_on_road"):
				step = 3
				arena.player.global_position = c.door()
		3:
			if t < 0.5:
				return false
			c.enter()
			print("in it: %s" % c.driving)
			_hold(KEY_W, true)
			step = 4
			t = 0.0
		4:
			if t < 2.2:
				return false
			_hold(KEY_W, false)
			print("driving at %.1f m/s" % c.speed)
			step = 5
			t = 0.0
		5:
			_hold(KEY_W, true)
			if t < 0.4 and not aimed:
				return false
			if _shot("driving_chase"):
				step = 6
				c.seat_view = true
		6:
			if t < 0.4 and not aimed:
				return false
			if _shot("driving_seat"):
				_hold(KEY_W, false)
				step = 7
		7:
			# a burnout: sat still with the foot down, then let it hook up and go
			_hold(KEY_W, false)
			c.seat_view = false
			c.vel = Vector3.ZERO
			c.rear_surf = 0.0
			c.yaw_rate = 0.0
			c.marks.clear()
			step = 8
			t = 0.0
		8:
			_hold(KEY_W, true)
			_hold(KEY_SPACE, t < 2.6)       # (held on the brake so it sits there and smokes the tyres)
			if t < 4.6:
				return false
			_hold(KEY_W, false)
			_hold(KEY_SPACE, false)
			print("burnout: %d marks laid, slip %.1f, away at %.1f m/s" % [c.marks.laid, c.slip_long, c.speed])
			step = 9
			t = 0.0
		9:
			# look back down the road at what it left
			if t < 1.2 and not aimed:
				return false
			var back := Basis(Vector3.UP, c.yaw) * Vector3(0, 0, -1)
			_look_from(c.pos + back * 7.0, c.pos + back * 1.0 + Vector3(0, 5.5, 0))
			if _shot("burnout_marks"):
				step = 10
		10:
			print("DONE")
			quit(0)
	return false
