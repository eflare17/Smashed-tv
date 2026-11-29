class_name VoxelCorvette
extends SkCar
## The Corvette parked on the Esplanade: walk up to it and E gets you in (the owner, 29 Nov: a drivable car).
## Modelled on VoxelWreckingCrane -- can_enter / enter / leave / step, and the arena puts your weapon away while
## you're in it -- but it steers like a car and it is quick.
##
## It IS the SkCar that SkCrowd has always looked for on St Kilda's main node. That class has been a six-line
## stand-in since the map was copied across ("No car here"), while the crowd's own code sat there ready: give it a
## car with a speed and a velocity and it knocks people over, ragdolling them harder the faster you are going.
## VoxelStKilda.driving and .car are what it reads, so getting in sets both.
##
## The ground under St Kilda is flat (the roads lie at 0.14), so there is no suspension and no hills here: the car
## is a yaw, a place and a speed, steered the way a real one is -- the front wheels turn, and how fast it comes
## round depends on how fast it is going (VoxelCorvette._drive). Off the bitumen it bogs down. Into a wall at
## speed it takes the bricks out and keeps going; slower, it just stops with a crunch.
##
## The meshes come from tools/corvette.gd. The PC's are the model as it came (203,264 triangles); the browser and
## the phone get cut-down ones (43,383) and never download the others.

const DIR := "res://assets/models/corvette"

# ---- measured off the model by tools/corvette.gd. Left is +x, the nose is +z, and y=0 is the road.
const LONG := 4.63
const WIDE := 1.93                       # the body (2.14 over the mirrors)
const HIGH := 1.187
const WHEELBASE := 2.717
const AXLE := {
	"front_left": Vector3(0.8186, 0.3227, 1.3585),
	"front_right": Vector3(-0.8186, 0.3227, 1.3585),
	"rear_left": Vector3(0.8160, 0.3381, -1.3585),
	"rear_right": Vector3(-0.8160, 0.3390, -1.3594),
}
const WHEEL_R := {"front_left": 0.322, "front_right": 0.322, "rear_left": 0.338, "rear_right": 0.338}
const SEAT := Vector3(0.36, 1.02, -0.16) # your eyes in the driver's seat: behind the wheel (which the model
                                         # puts at 0.35, 0.70, 0.40) and under the roof, which is 1.19 up
const DOOR := Vector3(1.75, 0.05, 0.20)  # where you stand to get in, and where you are put down getting out

# ---- how it drives
const ENTER_R := 4.2                     # m from the driver's door you can get in from
const TOP := 25.0                        # m/s flat out (90 km/h; the slice is only 235 m by 276, so this is plenty)
const REV_TOP := 7.0                     # m/s backwards
const ACC := 9.5                         # m/s/s with your foot down
const BRAKE := 18.0                      # m/s/s on the brake
const ROLL := 1.5                        # m/s/s it loses coasting
const DRAG := 0.004                      # and this much a (m/s) squared: what sets the top speed
const HANDBRAKE := 26.0
const STEER_STILL := 0.55                # rad the front wheels turn at a standstill ...
const STEER_FAST := 0.11                 # ... and flat out, so it does not spin on the spot at speed
const STEER_RATE := 2.8                  # rad/s winding the wheel on
const STEER_BACK := 4.6                  # rad/s it comes back when you let go
const GRASS := 0.70                      # of its top speed off the bitumen, and it drags there
const GRASS_DRAG := 2.0
const OFF_ROAD := 1.2                    # m past the kerb before it counts as off the bitumen

# ---- hitting things
const NOSE := LONG * 0.5 - 0.1           # how far forward of the middle the nose is
const SMASH := 8.0                       # m/s: faster than this into a building and you go through the wall
const BITE := 1.5                        # m of wall a hit takes out, and a bit more the faster you are going
const BITE_FAST := 0.05
const BOUNCE := 0.25                     # of your speed you keep, backwards, off something you cannot break
const HIT_GAP := 0.12                    # s between blows at most

var sk: VoxelStKilda
var driving := false
var pos := Vector3.ZERO                  # the car on the road (its middle, between the axles)
var yaw := 0.0
var steer := 0.0                         # the front wheels, from straight ahead
var seat_view := false                   # V: from the driver's seat instead of behind
var smashes := 0                         # walls driven through (the tests, the HUD)
var cam: Camera3D

var _at := Vector3.ZERO                  # where it is parked
var _yaw0 := 0.0
var _body: MeshInstance3D
var _wheel := {}
var _spin := 0.0                         # how far the wheels have turned
var _look := Vector2.ZERO                # where you were looking when you got in
var _hit_t := 0.0
var _was_top := false
var _was_avatar := false
var _low := false
var _shell: StaticBody3D


func setup(s: VoxelStKilda, at: Vector3, yaw_: float) -> void:
	sk = s
	name = "Corvette"
	_at = at
	_yaw0 = yaw_
	_build()
	park()


## The body and the four wheels. Each wheel is its own mesh about its own middle, so it can spin where it stands.
func _build() -> void:
	_low = _cheap()
	var tail := "_low" if _low else ""
	_body = MeshInstance3D.new()
	_body.name = "Body"
	_body.mesh = load("%s/corvette_body%s.res" % [DIR, tail])
	_body.material_override = _mat()
	add_child(_body)
	for w in AXLE:
		var mi := MeshInstance3D.new()
		mi.name = w
		mi.mesh = load("%s/corvette_%s%s.res" % [DIR, w, tail])
		mi.position = AXLE[w]
		mi.material_override = _mat()
		add_child(mi)
		_wheel[w] = mi
	# what you drive it from, and what stops you driving through the scenery
	cam = Camera3D.new()
	cam.name = "DriverCam"
	cam.top_level = true                       # (it is placed in the world, not carried by the car)
	cam.near = VoxelStKilda.NEAR
	add_child(cam)
	var sb := StaticBody3D.new()
	sb.name = "Shell"
	sb.collision_layer = SkData.LAYER_WORLD
	sb.collision_mask = 0
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(WIDE, HIGH, LONG)
	cs.shape = box
	cs.position = Vector3(0, HIGH * 0.5, 0)
	sb.add_child(cs)
	add_child(sb)
	_shell = sb


## The full meshes are left out of the browser and Android builds, so if they are not there this is one of those.
## The Scenery detail can ask for the cheap ones on a PC too, the way the Carousel's horses do.
func _cheap() -> bool:
	if not ResourceLoader.exists("%s/corvette_body.res" % DIR):
		return true
	var m := VoxelParkDirt.detail_m
	return m > 0.0 and m <= 110.0


static func _mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true        # (the paint is baked into the corners)
	m.roughness = 0.6
	return m


## Put the cheap meshes on, or the full ones, when the Scenery detail changes (VoxelStKilda.scenery).
func scenery() -> void:
	if _cheap() == _low:
		return
	_low = _cheap()
	var tail := "_low" if _low else ""
	_body.mesh = load("%s/corvette_body%s.res" % [DIR, tail])
	for w in _wheel:
		(_wheel[w] as MeshInstance3D).mesh = load("%s/corvette_%s%s.res" % [DIR, w, tail])


func place(at: Vector3, yaw_: float) -> void:
	_at = at
	_yaw0 = yaw_
	park()


## Back where it started, stopped and straight (a new visit).
func park() -> void:
	driving = false
	_snap()
	pos = _at
	yaw = _yaw0
	steer = 0.0
	speed = 0.0
	velocity = Vector3.ZERO
	smashes = 0
	_spin = 0.0
	_hit_t = 0.0
	_place()


## Puts the parked spot on the nearest street and on top of the ground. A car belongs on the road, and the
## forecourt counts as off the bitumen to the town, so parking it there would have it bogged from the first metre.
## The ground under the slice is flat but not at nought -- the roads lie at 0.14 and the malls at 0.16 -- so the
## height is taken by looking straight down rather than guessed.
func _snap() -> void:
	if sk == null or sk.town == null:
		return
	var local := sk.to_local(_at)
	var at := Vector2(local.x, local.z)
	var gap := sk.town.road_gap(at)
	if gap > 0.0:
		var to_road := sk.town.toward_road(at)
		at += to_road * (gap + 2.4)                # (2.4 m in from the kerb: parked, not in the gutter)
		var along := Vector2(-to_road.y, to_road.x)    # the street runs across the way we just stepped
		_yaw0 = atan2(along.x, along.y)
		local = Vector3(at.x, local.y, at.y)
	_at = sk.global_transform * local
	var top := _at + Vector3(0, 4.0, 0)
	var q := PhysicsRayQueryParameters3D.create(top, _at - Vector3(0, 2.0, 0), SkData.LAYER_WORLD)
	if _shell != null:
		q.exclude = [_shell.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	_at.y = (hit.position as Vector3).y if not hit.is_empty() else 0.15


## Where your eyes are in the driver's seat (world).
func seat_at() -> Vector3:
	return pos + Basis(Vector3.UP, yaw) * SEAT


## Where you stand to get in, and where you are put down getting out (world).
func door() -> Vector3:
	return pos + Basis(Vector3.UP, yaw) * DOOR


func can_enter() -> bool:
	return not driving and sk.arena.player.global_position.distance_to(door()) < ENTER_R


func enter() -> void:
	if driving or not can_enter():
		return
	driving = true
	_look = Vector2(sk.arena.look_yaw, sk.arena.look_pitch)
	_was_top = sk.arena.top_down
	sk.arena.top_down = false
	sk.arena.player.velocity = Vector3.ZERO
	_was_avatar = sk.arena.avatar.visible
	sk.arena.avatar.visible = false             # (you are in the car, not stood in it)
	_shell.collision_layer = 0                  # (you are the car now: it must not block itself or you)
	# what SkCrowd reads to knock people over
	sk.driving = true
	sk.car = self
	cam.current = true
	_camera()


func leave() -> void:
	if not driving:
		return
	driving = false
	speed = 0.0
	velocity = Vector3.ZERO
	sk.driving = false
	sk.car = null
	_shell.collision_layer = SkData.LAYER_WORLD
	sk.arena.avatar.visible = _was_avatar
	sk.arena.top_down = _was_top
	sk.arena.cam.current = true
	sk.arena.player.global_position = door()
	sk.arena.player.velocity = Vector3.ZERO
	sk.arena.player.reset_physics_interpolation()


# ---------------------------------------------------------------- every frame

func step(dt: float) -> void:
	dt = minf(dt, 0.1)
	_hit_t = maxf(0.0, _hit_t - dt)
	if driving:
		_controls(dt)
	else:
		# left running: it rolls to a stop on its own
		steer = move_toward(steer, 0.0, STEER_BACK * dt)
		speed = move_toward(speed, 0.0, ROLL * dt)
	_drive(dt)
	_place(dt)
	if driving:
		# you go where the car goes, so the crowd, the enemies and the park all know where you are
		sk.arena.player.global_position = pos + Vector3(0, 0.05, 0)
		sk.arena.player.velocity = Vector3.ZERO
		_camera()


func _controls(dt: float) -> void:
	var push := (1.0 if Input.is_physical_key_pressed(KEY_W) else 0.0) - (1.0 if Input.is_physical_key_pressed(KEY_S) else 0.0)
	var top := TOP * (GRASS if _off_road() else 1.0)
	if push > 0.0 and speed < top:
		speed += ACC * dt if speed >= 0.0 else BRAKE * dt         # (forward, or braking out of reverse)
	elif push < 0.0:
		speed -= BRAKE * dt if speed > 0.0 else ACC * dt          # (the brake, then away backwards)
	if Input.is_physical_key_pressed(KEY_SPACE):
		speed = move_toward(speed, 0.0, HANDBRAKE * dt)
	var turn := (1.0 if Input.is_physical_key_pressed(KEY_A) else 0.0) - (1.0 if Input.is_physical_key_pressed(KEY_D) else 0.0)
	var most := _steer_max()
	if turn != 0.0:
		steer = clampf(steer + turn * STEER_RATE * dt, -most, most)
	else:
		steer = move_toward(steer, 0.0, STEER_BACK * dt)
	steer = clampf(steer, -most, most)


## How far the front wheels will turn at the speed you are doing. Full lock at a standstill would have it spinning
## on the spot at 90 km/h, so it winds off as the speed comes up -- which is what a real rack does through its
## castor, and what makes it drivable with a keyboard.
func _steer_max() -> float:
	return lerpf(STEER_STILL, STEER_FAST, clampf(absf(speed) / TOP, 0.0, 1.0))


func _drive(dt: float) -> void:
	# what the engine does not hold up: rolling, the air, and the grass if you have left the road
	var off := _off_road()
	speed = clampf(speed, -REV_TOP, TOP)
	var slow := ROLL + DRAG * speed * speed + (GRASS_DRAG if off else 0.0)
	speed = move_toward(speed, 0.0, slow * dt)
	if absf(speed) < 0.001:
		speed = 0.0
		velocity = Vector3.ZERO
		return
	# A car turns about its back axle: the front wheels point somewhere and the body swings round to follow. How
	# fast it comes round is the speed divided by the turning circle, which is the wheelbase over the steer angle.
	if absf(steer) > 0.0001:
		yaw += speed * tan(steer) / WHEELBASE * dt
	var fwd := Basis(Vector3.UP, yaw) * Vector3(0, 0, 1)           # (the nose is +z)
	var move := fwd * speed * dt
	move = _bump(move, fwd)
	pos += move
	velocity = move / dt if dt > 0.0 else Vector3.ZERO


## Is the car off the bitumen? (The town knows where its own roads are.)
func _off_road() -> bool:
	if sk == null or sk.town == null:
		return false
	var at := sk.to_local(pos)
	return sk.town.road_gap(Vector2(at.x, at.z)) > OFF_ROAD


## What the car runs into. Fast enough and a building loses its bricks and you drive on through; otherwise you
## stop dead. Gives back the move it is actually allowed.
func _bump(move: Vector3, fwd: Vector3) -> Vector3:
	var reach := move.length() + 0.35
	if reach <= 0.0:
		return move
	var way := fwd * signf(speed)
	var from := pos + fwd * NOSE * signf(speed) + Vector3(0, 0.45, 0)
	var q := PhysicsRayQueryParameters3D.create(from, from + way * reach, SkData.LAYER_WORLD)
	q.exclude = [_shell.get_rid()]              # (parked-and-rolling: it is still on the world layer)
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return move
	if absf(speed) >= SMASH and sk.breaks != null and _hit_t <= 0.0:
		# through the wall: the bricks go flying the way you were going
		var took := sk.breaks.strike(from, way, reach + 0.6, BITE + absf(speed) * BITE_FAST, absf(speed) * 0.7)
		if took > 0:
			smashes += 1
			_hit_t = HIT_GAP
			speed *= 0.72                       # (it costs you, but you keep going)
			return move
	# something that will not break, or you were too slow: stop against it
	speed = -speed * BOUNCE
	_hit_t = HIT_GAP
	var gap: float = maxf((hit.position as Vector3).distance_to(from) - 0.3, 0.0)
	return way * minf(reach, gap)


func _place(dt := 0.0) -> void:
	global_transform = Transform3D(Basis(Vector3.UP, yaw), pos)
	_spin += speed * dt                        # (how far it has rolled: each wheel divides by its own radius)
	for w in _wheel:
		var r: float = WHEEL_R[w]
		var turn := steer if w.begins_with("front") else 0.0
		var b := Basis(Vector3.UP, turn) * Basis(Vector3.RIGHT, _spin / r)
		(_wheel[w] as MeshInstance3D).transform = Transform3D(b, AXLE[w])


## Behind and above, or from the driver's seat (V). The mouse swings it round you, the way the coaster's does.
func _camera() -> void:
	var turn := wrapf(sk.arena.look_yaw - _look.x, -PI, PI)
	var tilt := clampf(sk.arena.look_pitch - _look.y, -1.0, 0.9)
	var fwd := Basis(Vector3.UP, yaw) * Vector3(0, 0, 1)
	if seat_view:
		# a camera looks down its own -z, and the car's nose is +z, so it is turned half a turn from the car's
		# own yaw -- without that you sit in the seat looking at the back of the engine cover.
		cam.global_position = seat_at()
		cam.global_rotation = Vector3(tilt, yaw + turn + PI, 0)
		return
	var you := pos + Vector3(0, 1.0, 0)
	var back := fwd.rotated(Vector3.UP, turn)
	cam.global_position = you - back * 7.0 + Vector3(0, 2.6 - tilt * 3.5, 0)
	cam.look_at(you + back * 3.0, Vector3.UP)
