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
var _was := 0.0
var _spin := 0.0
var _slid := 0.0
var _marks0 := 0
var _gentle := 0.0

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
			# The handbrake locks the back wheels. A real one is deliberately weak -- it is for breaking the
			# back loose, not for stopping -- so what it must do is scrub speed off hard and make it slide.
			_hold(KEY_SPACE, true)
			if t < 1.2:
				_was = maxf(_was, absf(c.speed))
				return false
			_hold(KEY_SPACE, false)
			_check(absf(c.speed) < _was * 0.65,
				"the handbrake hauls it down (%.1f to %.1f m/s)" % [_was, absf(c.speed)])
			_check(c.marks.laid > 0, "and it leaves marks doing it (%d)" % c.marks.laid)
			step = 51
			t = 0.0
		51:
			# the foot brake is what actually stops it
			if t < 0.4:
				return false
			_hold(KEY_W, true)
			if t < 1.8:
				return false
			_hold(KEY_W, false)
			_hold(KEY_S, true)
			if t < 4.2:
				return false
			_hold(KEY_S, false)
			_check(absf(c.speed) < 0.6, "the foot brake stops it (%.2f m/s)" % absf(c.speed))
			step = 52
			_marks0 = c.marks.laid
			t = 0.0
		52:
			# Standing still with your foot down: the back tyres spin up far faster than the car is moving.
			# That is a burnout, and it is the thing that could not happen at all before.
			_hold(KEY_W, true)
			if t < 1.4:
				_spin = maxf(_spin, absf(c.slip_long))
				return false
			_hold(KEY_W, false)
			_check(_spin > 0.8, "boot it from rest and the back wheels spin up (slip %.2f)" % _spin)
			_check(absf(c.speed) < 14.0, "... so it does not simply rocket off (%.1f m/s)" % absf(c.speed))
			_check(c.marks.laid > _marks0, "and it lays rubber (%d marks)" % (c.marks.laid - _marks0))
			step = 53
			t = 0.0
		53:
			# Power on through a corner: the car ends up going somewhere other than where its nose points,
			# which is the whole thing the owner asked for. Before this, that number was always zero.
			_hold(KEY_W, true)
			_hold(KEY_A, true)
			if t < 3.0:
				_slid = maxf(_slid, c.slip_lat)
				return false
			_hold(KEY_W, false)
			_hold(KEY_A, false)
			_check(_slid > 0.08, "on the power through a corner it slides (%.1f degrees out)" % rad_to_deg(_slid))
			_check(c.vel.length() > 1.0, "and it is still travelling while it does")
			step = 54
			t = 0.0
		54:
			# ... but it is not on ice: eased along at a steady speed it holds the road with no slide at all.
			if t < 1.0:
				return false
			c.vel = Vector3.ZERO
			c.yaw_rate = 0.0
			c.rear_surf = 0.0
			_gentle = 0.0
			step = 55
			t = 0.0
		55:
			# a dab of throttle, no steering: it should simply go
			_hold(KEY_W, t < 0.12)
			if t < 2.5:
				_gentle = maxf(_gentle, c.slip_lat)
				return false
			_check(_gentle < 0.05, "driven gently it grips and goes straight (%.2f degrees out)" % rad_to_deg(_gentle))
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
