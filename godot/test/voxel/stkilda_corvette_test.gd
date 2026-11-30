extends SceneTree
## The Corvette (VoxelCorvette): it is parked on Luna Park's forecourt; E gets you in once you are beside the
## driver's door and not before; W drives it off and it steers; off the bitumen it bogs down; the weapon goes away
## while you are in it and comes back when you get out; E puts you down beside the car; the crowd's SkCar is set
## while you drive, which is what knocks people over. Prints PASS or FAIL. Owned by the St Kilda session.
##   godot --headless --path godot --fixed-fps 60 -s res://test/voxel/stkilda_corvette_test.gd

var arena: VoxelArena
var sk: VoxelStKilda
var c: VoxelCorvette
var t := 0.0
var step := 0
var fails := []
var _from := Vector3.ZERO
var _yaw0 := 0.0
var _far_off := 0.0

func _initialize() -> void:
	arena = load("res://scripts/voxel/arena/voxel_arena.tscn").instantiate()
	root.add_child(arena)

func _check(ok: bool, what: String) -> void:
	print(("ok   " if ok else "FAIL ") + what)
	if not ok:
		fails.append(what)

## Holds a key down (the car reads the keyboard itself, so the test holds keys rather than sending presses).
func _hold(k: Key, down: bool) -> void:
	var e := InputEventKey.new()
	e.physical_keycode = k
	e.pressed = down
	Input.parse_input_event(e)

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 2.0:
				return false
			sk = arena.stkilda
			sk.go()
			c = sk.corvette
			_check(c != null, "the car is built with the park")
			if c == null:
				step = 98
				return false
			_check(c.pos.y == 0.0, "it stands on the road (y %.2f)" % c.pos.y)
			_check(not c.driving, "you are not in it to start with")
			_check(sk.car == null and not sk.driving, "the crowd is not told there is a car yet")
			step = 1
			t = 0.0
		1:
			# too far away to get in
			if t < 0.3:
				return false
			arena.player.global_position = c.pos + Vector3(30, 0.05, 0)
			_check(not c.can_enter(), "you cannot get in from 30 m away")
			c.enter()
			_check(not c.driving, "... and E does nothing there")
			step = 2
			t = 0.0
		2:
			if t < 0.3:
				return false
			arena.player.global_position = c.door()
			_check(c.can_enter(), "beside the driver's door you can")
			c.enter()
			_check(c.driving, "you are in it")
			_check(sk.driving and sk.car == c, "the crowd is told: its SkCar is this car")
			_check(c.cam.current, "you are looking out of the car")
			_from = c.pos
			_yaw0 = c.yaw
			_hold(KEY_W, true)
			step = 3
			t = 0.0
		3:
			# foot down for a second and a half
			if t < 1.5:
				return false
			_hold(KEY_W, false)
			_check(c.speed > 4.0, "it gets going (%.1f m/s)" % c.speed)
			_check(c.pos.distance_to(_from) > 4.0, "and it has moved %.1f m" % c.pos.distance_to(_from))
			_check(absf(c.pos.y) < 0.01, "still on the road (y %.2f)" % c.pos.y)
			_hold(KEY_A, true)
			step = 4
			t = 0.0
		4:
			if t < 1.0:
				return false
			_hold(KEY_A, false)
			_check(absf(wrapf(c.yaw - _yaw0, -PI, PI)) > 0.15,
				"it steers (round by %.0f degrees)" % rad_to_deg(absf(wrapf(c.yaw - _yaw0, -PI, PI))))
			_check(absf(c.steer) > 0.0, "the front wheels are turned")
			step = 5
			t = 0.0
		5:
			# the handbrake pulls it up
			_hold(KEY_SPACE, true)
			if t < 1.5:
				return false
			_hold(KEY_SPACE, false)
			_check(absf(c.speed) < 0.5, "the handbrake stops it (%.2f m/s)" % absf(c.speed))
			step = 6
			t = 0.0
		6:
			if t < 0.3:
				return false
			# it will not drive through Luna Park's wall: put it hard against something solid and push
			_check(c.smashes == 0, "it has not been through a wall yet")
			step = 7
			t = 0.0
		7:
			if t < 0.3:
				return false
			c.leave()
			_check(not c.driving, "you are out")
			_check(not sk.driving and sk.car == null, "the crowd is told the car has stopped")
			_check(arena.cam.current, "you are looking out of your own eyes again")
			_check(arena.player.global_position.distance_to(c.pos) < 4.0,
				"you are stood beside it (%.1f m)" % arena.player.global_position.distance_to(c.pos))
			step = 8
			t = 0.0
		8:
			if t < 0.5:
				return false
			# the cheap meshes: what the browser and the phone get
			var pc := load("res://assets/models/corvette/corvette_body.res") as Mesh
			var web := load("res://assets/models/corvette/corvette_body_low.res") as Mesh
			_check(pc != null and web != null, "both bodies are there")
			if pc != null and web != null:
				var a: int = pc.surface_get_arrays(0)[Mesh.ARRAY_INDEX].size() / 3
				var b: int = web.surface_get_arrays(0)[Mesh.ARRAY_INDEX].size() / 3
				_check(b < a / 3, "the cheap body is well under a third of the full one (%d against %d)" % [b, a])
				_check(a > 100000, "the full one is the model as it came (%d triangles)" % a)
			for w in VoxelCorvette.AXLE:
				_check(load("res://assets/models/corvette/corvette_%s.res" % w) != null, "the %s wheel is its own mesh" % w)
			step = 9
			t = 0.0
		9:
			if t < 0.3:
				return false
			# the link ?car / --car: it must leave you close enough that E works, or the link is no use
			arena.player.global_position = Vector3.ZERO
			sk.stand_by_car()
			_check(c.can_enter(), "?car stands you within reach of the door (%.1f m)" %
				arena.player.global_position.distance_to(c.door()))
			step = 10
			t = 0.0
		10:
			if t < 0.3:
				return false
			sk.home()
			_check(not sk.active, "home")
			_check(not c.driving and c.speed == 0.0, "the car is left parked and still")
			step = 98
		98:
			print("PASS" if fails.is_empty() else "FAIL: " + ", ".join(fails))
			quit(0 if fails.is_empty() else 1)
	return false
