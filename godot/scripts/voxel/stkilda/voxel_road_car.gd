class_name VoxelRoadCar
extends SkCar
## A car you can drive round St Kilda, with tyres that can let go (the owner, 30 Nov: "it feels very fake ... I'd
## like it if it slid out kind of thing, if you accelerated too hard, and maybe left burnout marks").
##
## What was wrong before: the car's direction of travel was DEFINED as the way it pointed --
##
##     yaw += speed * tan(steer) / WHEELBASE * dt
##     move = forward * speed * dt
##
## -- so sliding was not merely hard, it was impossible. It was a train on a track you could bend.
##
## Now the car carries a velocity of its own, and the tyres are what connect the two. Each axle has a slip angle:
## the difference between the way that end is travelling and the way its tyres point. The tyres push back to close
## that gap, but only so hard. The important part is that each axle has ONE grip budget shared between going
## forwards and going sideways (the friction circle, _tyre below): spend it all on power and there is none left to
## hold the back in. That single rule is where the whole feel comes from --
##
##   * boot it out of a corner and the rears use their grip on drive, cannot hold the line, and step out;
##   * lift, and the grip comes back and it hooks up;
##   * ask for more steering than the speed allows and the FRONTS let go instead, and it pushes wide.
##
## The rear wheels also have a speed of their own (rear_surf), which is what makes a burnout a burnout: standing
## still with your foot down, the wheels spin, the tyres only bite as hard as they can, and the car barely moves.
## The same number lays the marks on the road and says how dark they are.
##
## Everything a particular car is -- weight, power, which wheels drive, how much grip, how fast it steers -- lives
## in spec() below, so another vehicle is a table of numbers and its meshes, not another copy of this. (The Ranger
## out of the PJs 4x4 game is next: four-wheel drive, heavy, high, pushes wide on tarmac, better off the bitumen.)
##
## It is still flat ground under St Kilda, so there are no hills and no real suspension; the lean under power and
## through corners is the body mesh tilted, not springs.

const G := 9.81
const STEP := 1.0 / 120.0        # s: the tyres are worked out at a fixed rate, whatever the frame rate is
const SLIP_FLOOR := 3.0          # m/s: slip angles are measured against at least this, or they blow up at a crawl
const STOPPED := 0.25            # m/s: slower than this and it is simply stopped


## What makes one car different from another. Overridden by each vehicle.
func spec() -> Dictionary:
	return {
		"mass": 1530.0,              # kg
		"length": 4.63,              # m, nose to tail
		"width": 1.93,
		"height": 1.19,
		"wheelbase": 2.717,
		"rear_bias": 0.60,           # of the weight over the back axle (a mid-engined C8 is tail-heavy)
		"cg_height": 0.45,           # m: how much weight moves about under power and braking
		"drive": "rear",             # "rear", "front" or "all"
		"power": 15500.0,            # N of drive at the wheels, flat out
		"brake": 21000.0,            # N
		"top": 28.0,                 # m/s the engine will pull to (100 km/h; the slice is only 235 m by 276)
		"reverse_top": 8.0,
		"grip": 1.30,                # tyre grip, as a fraction of the weight on it
		"grip_rear": 1.34,           # the back can be given its own (wider tyres)
		"stiff_front": 11.0,         # how hard a tyre pulls back per radian of slip, times the weight on it
		"stiff_rear": 12.5,
		"long_stiff": 16.0,          # the same for wheelspin, per unit of slip ratio
		"wheel_mass": 75.0,          # kg the driven wheels behave as when they spin up (how easily it lights up)
		"steer_still": 0.52,         # rad of lock at a standstill ...
		"steer_fast": 0.045,         # ... and never less than this, however fast it is going
		"steer_margin": 1.25,       # how far past the tyres full lock is allowed to ask: enough to slide on purpose
		"steer_rate": 3.0,           # rad/s winding it on, and off again
		"steer_back": 5.0,
		"roll": 0.055,               # rad it leans over at full cornering, and squats under power
		"squat": 0.030,
		"off_road": 0.55,            # of its grip off the bitumen (a sports car is hopeless there)
		"off_drag": 2.4,             # m/s/s it scrubs off out there
		"mark_slip": 0.22,
		"yaw_damp": 1.4,            # how hard it resists spinning: the difference between loose and uncatchable           # slip past which a tyre starts laying a mark
	}


# ---- what the car is doing
var driving := false
var pos := Vector3.ZERO          # the middle of the car, between the axles, on the road
var yaw := 0.0
var vel := Vector3.ZERO          # where it is actually going, which is NOT where it points
var yaw_rate := 0.0              # rad/s
var steer := 0.0                 # the front wheels, from straight ahead
var rear_surf := 0.0             # m/s the driven tyres' surface is doing (above the road speed = wheelspin)
var throttle := 0.0              # 0..1, eased so a keyboard can feather it
var braking := 0.0
var hand := 0.0                  # the handbrake: it locks the back wheels, which is why it slides
var slip_long := 0.0             # how much the driven wheels are spinning (the burnout, the marks)
var slip_lat := 0.0              # how far sideways it is going (the drift)
var seat_view := false
var smashes := 0
var cam: Camera3D
var marks: Marks

var sk: VoxelStKilda
var _at := Vector3.ZERO
var _yaw0 := 0.0
var _body: MeshInstance3D
var _wheel := {}
var _spin := 0.0                 # how far the car has rolled (the free wheels)
var _spin_drive := 0.0           # ... and how far the driven ones have turned, which is more in a burnout
var _look := Vector2.ZERO
var _hit_t := 0.0
var _was_top := false
var _was_avatar := false
var _low := false
var _shell: StaticBody3D
var _owed := 0.0                 # time owed to the tyre steps
var _accel := Vector2.ZERO       # what the body leans by: (along, across) m/s/s
var _sp := {}                    # spec(), read once


## Where this car's meshes live, and what each wheel is called. Overridden.
func mesh_dir() -> String:
	return ""

func wheels() -> Dictionary:     # name -> [where it sits, its radius]
	return {}


func setup(s: VoxelStKilda, at: Vector3, yaw_: float) -> void:
	sk = s
	_sp = spec()
	_at = at
	_yaw0 = yaw_
	_build()
	park()


func _build() -> void:
	_low = cheap()
	var tail := "_low" if _low else ""
	_body = MeshInstance3D.new()
	_body.name = "Body"
	_body.mesh = load("%s/%s_body%s.res" % [mesh_dir(), mesh_name(), tail])
	_body.material_override = _mat()
	add_child(_body)
	for w in wheels():
		var mi := MeshInstance3D.new()
		mi.name = w
		mi.mesh = load("%s/%s_%s%s.res" % [mesh_dir(), mesh_name(), w, tail])
		mi.position = wheels()[w][0]
		mi.material_override = _mat()
		add_child(mi)
		_wheel[w] = mi
	cam = Camera3D.new()
	cam.name = "DriverCam"
	cam.top_level = true
	cam.near = VoxelStKilda.NEAR
	add_child(cam)
	marks = Marks.new()
	marks.name = "TyreMarks"
	marks.top_level = true       # (they are laid on the road and stay there, they do not ride with the car)
	add_child(marks)
	marks.setup()
	var sb := StaticBody3D.new()
	sb.name = "Shell"
	sb.collision_layer = SkData.LAYER_WORLD
	sb.collision_mask = 0
	var cs := CollisionShape3D.new()
	var box := BoxShape3D.new()
	box.size = Vector3(float(_sp.width), float(_sp.height), float(_sp.length))
	cs.shape = box
	cs.position = Vector3(0, float(_sp.height) * 0.5, 0)
	sb.add_child(cs)
	add_child(sb)
	_shell = sb


func mesh_name() -> String:
	return "car"


## The full meshes are left out of the browser and Android builds, so if they are not there this is one of those.
func cheap() -> bool:
	if not ResourceLoader.exists("%s/%s_body.res" % [mesh_dir(), mesh_name()]):
		return true
	var m := VoxelParkDirt.detail_m
	return m > 0.0 and m <= 110.0


static func _mat() -> StandardMaterial3D:
	var m := StandardMaterial3D.new()
	m.vertex_color_use_as_albedo = true
	m.roughness = 0.6
	return m


func scenery() -> void:
	if cheap() == _low:
		return
	_low = cheap()
	var tail := "_low" if _low else ""
	_body.mesh = load("%s/%s_body%s.res" % [mesh_dir(), mesh_name(), tail])
	for w in _wheel:
		(_wheel[w] as MeshInstance3D).mesh = load("%s/%s_%s%s.res" % [mesh_dir(), mesh_name(), w, tail])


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
	vel = Vector3.ZERO
	yaw_rate = 0.0
	rear_surf = 0.0
	throttle = 0.0
	braking = 0.0
	slip_long = 0.0
	slip_lat = 0.0
	speed = 0.0
	velocity = Vector3.ZERO
	smashes = 0
	_spin = 0.0
	_spin_drive = 0.0
	_hit_t = 0.0
	_owed = 0.0
	_accel = Vector2.ZERO
	if marks:
		marks.clear()
	_place(0.0)


## Puts the parked spot on the nearest street and on top of the ground. A car belongs on the road, and the
## forecourt counts as off the bitumen to the town, so parking it there would have it bogged from the first metre.
func _snap() -> void:
	if sk == null or sk.town == null:
		return
	var local := sk.to_local(_at)
	var at := Vector2(local.x, local.z)
	var gap := sk.town.road_gap(at)
	if gap > 0.0:
		var to_road := sk.town.toward_road(at)
		at += to_road * (gap + 2.4)
		var along := Vector2(-to_road.y, to_road.x)
		_yaw0 = atan2(along.x, along.y)
		local = Vector3(at.x, local.y, at.y)
	_at = sk.global_transform * local
	var top := _at + Vector3(0, 4.0, 0)
	var q := PhysicsRayQueryParameters3D.create(top, _at - Vector3(0, 2.0, 0), SkData.LAYER_WORLD)
	if _shell != null:
		q.exclude = [_shell.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	_at.y = (hit.position as Vector3).y if not hit.is_empty() else 0.15


func seat_at() -> Vector3:
	return pos + Basis(Vector3.UP, yaw) * seat_offset()

func seat_offset() -> Vector3:
	return Vector3(0.36, 1.02, -0.16)

func door() -> Vector3:
	return pos + Basis(Vector3.UP, yaw) * door_offset()

func door_offset() -> Vector3:
	return Vector3(1.75, 0.05, 0.20)

func enter_r() -> float:
	return 4.2

func can_enter() -> bool:
	return not driving and sk.arena.player.global_position.distance_to(door()) < enter_r()


func enter() -> void:
	if driving or not can_enter():
		return
	driving = true
	_look = Vector2(sk.arena.look_yaw, sk.arena.look_pitch)
	_was_top = sk.arena.top_down
	sk.arena.top_down = false
	sk.arena.player.velocity = Vector3.ZERO
	_was_avatar = sk.arena.avatar.visible
	sk.arena.avatar.visible = false
	_shell.collision_layer = 0
	sk.driving = true
	sk.car = self              # (what SkCrowd reads to knock people over)
	cam.current = true
	_camera()


func leave() -> void:
	if not driving:
		return
	driving = false
	throttle = 0.0
	braking = 0.0
	hand = 0.0
	vel = Vector3.ZERO          # (you got out and left it there; it does not roll off on its own)
	yaw_rate = 0.0
	rear_surf = 0.0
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
		throttle = 0.0
		braking = 0.0
		hand = 0.0
		steer = move_toward(steer, 0.0, float(_sp.steer_back) * dt)
	# the tyres at a fixed rate, whatever the frame is doing
	_owed = minf(_owed + dt, 0.25)
	while _owed >= STEP:
		_owed -= STEP
		_tyres(STEP)
	_place(dt)
	if driving:
		sk.arena.player.global_position = pos + Vector3(0, 0.05, 0)
		sk.arena.player.velocity = Vector3.ZERO
		_camera()


## A keyboard is on or off, which is brutal once the tyres can let go, so the pedals are eased in and out: you can
## feather the throttle by tapping it, and a stab of power does not snap the back round on the first frame.
func _controls(dt: float) -> void:
	var want_go := Input.is_physical_key_pressed(KEY_W)
	var want_stop := Input.is_physical_key_pressed(KEY_S)
	throttle = move_toward(throttle, 1.0 if want_go else 0.0, (3.2 if want_go else 5.0) * dt)
	braking = move_toward(braking, 1.0 if want_stop else 0.0, (6.0 if want_stop else 8.0) * dt)
	hand = 1.0 if Input.is_physical_key_pressed(KEY_SPACE) else 0.0
	var turn := (1.0 if Input.is_physical_key_pressed(KEY_A) else 0.0) - (1.0 if Input.is_physical_key_pressed(KEY_D) else 0.0)
	var most := _steer_max()
	if turn != 0.0:
		steer = clampf(steer + turn * float(_sp.steer_rate) * dt, -most, most)
	else:
		steer = move_toward(steer, 0.0, float(_sp.steer_back) * dt)
	steer = clampf(steer, -most, most)


## How far the front wheels will turn at the speed you are doing -- worked out from what the tyres can actually
## use, not picked out of the air.
##
## A car turning a corner of radius R at v pulls v*v/R sideways, and a wheelbase L steered by d turns a circle of
## R = L/tan(d). So the lock that asks for exactly as much grip as there is comes out as atan(L * a / v*v). Give
## a little more than that (steer_margin) and full lock will just break traction, which is what you want to be
## able to do on purpose -- but it can no longer ask for two and a half g at 50 km/h, which is what made this
## glued up to 85% of lock and then suddenly backwards at 100%.
##
## At a crawl it is the mechanical lock that stops you, the way it is in a real car park.
func _steer_max() -> float:
	var v := _fwd_speed()
	var mech: float = float(_sp.steer_still)
	if v < 2.5:
		return mech
	var a_max: float = float(_sp.grip) * G * float(_sp.get("steer_margin", 1.25))
	return clampf(atan(float(_sp.wheelbase) * a_max / (v * v)), float(_sp.steer_fast), mech)


func _fwd_speed() -> float:
	return absf(vel.dot(Basis(Vector3.UP, yaw) * Vector3(0, 0, 1)))


## One step of the tyres: the bicycle model. Each axle is asked how far sideways it is being dragged, pushes back
## in proportion, and is cut off at the grip it has -- a grip it shares with putting the power down.
func _tyres(h: float) -> void:
	var f := Basis(Vector3.UP, yaw) * Vector3(0, 0, 1)      # the nose
	var s := Basis(Vector3.UP, yaw) * Vector3(1, 0, 0)      # its left
	var vx := vel.dot(f)                                     # how fast it is going forwards ...
	var vy := vel.dot(s)                                     # ... and how fast sideways (the slide)
	var m: float = _sp.mass
	var L: float = _sp.wheelbase
	var a: float = L * float(_sp.rear_bias)                  # the middle of the car to the front axle
	var b: float = L - a                                     # ... and to the back one
	var izz := m * a * b                                     # how hard it is to swing it round
	var off := _off_road()
	var mu: float = float(_sp.grip) * (float(_sp.off_road) if off else 1.0)
	var mu_r: float = float(_sp.grip_rear) * (float(_sp.off_road) if off else 1.0)

	# weight on each axle, and how much of it moves about under power and braking
	var shift: float = m * _accel.x * float(_sp.cg_height) / L
	var load_f := maxf(m * G * (1.0 - float(_sp.rear_bias)) - shift, 200.0)
	var load_r := maxf(m * G * float(_sp.rear_bias) + shift, 200.0)

	# how far each end is being dragged sideways of where its tyres point
	var vmin := maxf(absf(vx), SLIP_FLOOR)
	var slip_f := atan((vy + yaw_rate * a) / vmin) - steer * signf(vx if absf(vx) > 0.1 else 1.0)
	var slip_r := atan((vy - yaw_rate * b) / vmin)
	var fy_f := -float(_sp.stiff_front) * slip_f * load_f
	var fy_r := -float(_sp.stiff_rear) * slip_r * load_r

	# the engine, and the driven wheels' own speed. Spin them faster than the road and the tyre can only bite so
	# hard: that is a burnout, and what is left over goes into spinning them faster still.
	var drive_all: bool = String(_sp.drive) == "all"
	var push := 0.0
	if throttle > 0.0 and vx < float(_sp.top):
		push = throttle * float(_sp.power)
	var sr := (rear_surf - vx) / maxf(absf(vx), SLIP_FLOOR)
	var fx_r := float(_sp.long_stiff) * sr * load_r
	var fx_f := 0.0
	if drive_all:
		fx_f = fx_r * 0.5          # (the front axle takes its share, and cannot spin up on its own here)
	# brakes and the engine braking of a lifted throttle
	var stop := braking * float(_sp.brake) + (1.0 if throttle <= 0.01 else 0.0) * 300.0
	if absf(vx) > STOPPED:
		fx_f -= stop * 0.6 * signf(vx)
		fx_r -= stop * 0.4 * signf(vx)
	# reverse: with no throttle and the brake held at a stop, back away
	if braking > 0.5 and vx < STOPPED and vx > -float(_sp.reverse_top):
		fx_r -= float(_sp.power) * 0.45 * braking

	# The handbrake locks the back wheels. A locked tyre scrubs hard along the road and has very little left to
	# hold the car sideways, which is the whole point of pulling it: the back comes round.
	if hand > 0.5:
		rear_surf = move_toward(rear_surf, 0.0, 140.0 * h)
		if absf(vx) > STOPPED:
			fx_r -= float(_sp.brake) * 0.95 * signf(vx)
		fy_r *= 0.40
		push = 0.0

	# the friction circle: each axle has ONE budget, and sideways and forwards both come out of it
	var cap_f := mu * load_f
	var cap_r := mu_r * load_r
	var ff := _tyre(fx_f, fy_f, cap_f)
	var fr := _tyre(fx_r, fy_r, cap_r)
	fx_f = ff.x
	fy_f = ff.y
	fx_r = fr.x
	fy_r = fr.y

	# whatever the engine asked for that the tyre could not take goes into spinning the wheels
	rear_surf += (push - maxf(fx_r, 0.0)) / float(_sp.wheel_mass) * h
	if throttle <= 0.01:
		rear_surf = move_toward(rear_surf, vx, 28.0 * h)     # (off the power they come back to the road)
	rear_surf = clampf(rear_surf, -float(_sp.reverse_top) - 4.0, float(_sp.top) * 1.9)
	if absf(vx) < STOPPED and throttle <= 0.01 and braking > 0.0:
		rear_surf = 0.0

	# drag: rolling, the air, and the grass if you have left the road
	var drag := -(0.42 * vx * absf(vx) + 18.0 * vx) - (float(_sp.off_drag) * m * signf(vx) if off and absf(vx) > STOPPED else 0.0)

	# ... and what all that does to the car
	var ax := (fx_f * cos(steer) + fx_r + drag) / m + vy * yaw_rate
	var ay := (fy_f * cos(steer) + fy_r) / m - vx * yaw_rate
	var ar := (a * fy_f * cos(steer) - b * fy_r) / izz - yaw_rate * float(_sp.get("yaw_damp", 1.4))
	vx += ax * h
	vy += ay * h
	yaw_rate += ar * h
	# a stopped car should stay stopped, not shuffle about on rounding
	if absf(vx) < STOPPED and absf(vy) < STOPPED and throttle <= 0.01:
		vx = 0.0
		vy = 0.0
		yaw_rate *= 0.5
	yaw_rate = clampf(yaw_rate, -3.2, 3.2)
	_accel = Vector2(ax, ay)
	slip_long = sr
	slip_lat = atan2(absf(vy), maxf(absf(vx), 0.5))

	# where that puts it
	yaw += yaw_rate * h
	var nf := Basis(Vector3.UP, yaw) * Vector3(0, 0, 1)
	var ns := Basis(Vector3.UP, yaw) * Vector3(1, 0, 0)
	vel = nf * vx + ns * vy
	var move := vel * h
	move = _bump(move, nf)
	pos += move
	speed = vx                                 # (SkCrowd reads these to knock people over)
	velocity = vel
	_spin += vx * h
	_spin_drive += rear_surf * h
	if marks:
		_lay()


## A tyre cannot push harder than its grip, and sideways and forwards come out of the same grip. Past the limit it
## is sliding, and what it can still give falls away -- which is the snap you feel when the back goes.
static func _tyre(fx: float, fy: float, cap: float) -> Vector2:
	var v := Vector2(fx, fy)
	var mag := v.length()
	if mag <= cap or mag < 0.001:
		return v
	return v * (cap / mag) * (0.96 if mag > cap * 2.0 else 1.0)


func _off_road() -> bool:
	if sk == null or sk.town == null:
		return false
	var at := sk.to_local(pos)
	return sk.town.road_gap(Vector2(at.x, at.z)) > 1.2


## Black marks on the road wherever a tyre is sliding -- spinning up under power, locked under brakes, or dragged
## sideways through a corner. Laid at each wheel, as dark as the slip is bad.
func _lay() -> void:
	var slip := maxf(absf(slip_long), slip_lat * 1.4)
	if slip < float(_sp.mark_slip) or _fwd_speed() < 0.3 and absf(slip_long) < 0.5:
		return
	var dark := clampf((slip - float(_sp.mark_slip)) / 0.9, 0.12, 0.62)
	var basis := Basis(Vector3.UP, yaw)
	for w in wheels():
		var rear := not String(w).begins_with("front")
		if not rear and absf(slip_long) > slip_lat * 1.4:
			continue                             # (wheelspin marks the driven wheels only)
		var at: Vector3 = pos + basis * Vector3(wheels()[w][0].x, 0.0, wheels()[w][0].z)
		# laid at the height St Kilda puts flat things on its ground. The car's own ray finds a collider at 0,
		# but the road is DRAWN at 0.14 and the malls at 0.16, so a mark at the car's own height is buried
		# under the tarmac -- which is exactly where the first ones went.
		marks.put(String(w), Vector3(at.x, SkContactShade.Y + 0.004, at.z), yaw, dark)


func _place(dt: float) -> void:
	global_transform = Transform3D(Basis(Vector3.UP, yaw), pos)
	# the body leans: over under cornering, nose-up under power and down on the brakes. There are no springs under
	# St Kilda -- the ground is flat -- so this is the mesh tilted, and it reads well enough.
	if _body:
		var roll := clampf(-_accel.y / 9.0, -1.0, 1.0) * float(_sp.roll)
		var pitch := clampf(-_accel.x / 9.0, -1.0, 1.0) * float(_sp.squat)
		_body.transform = Transform3D(Basis(Vector3(0, 0, 1), roll) * Basis(Vector3(1, 0, 0), pitch), Vector3.ZERO)
	for w in _wheel:
		var r: float = wheels()[w][1]
		var turn := steer if String(w).begins_with("front") else 0.0
		# the driven wheels turn at their own speed, so a burnout looks like one
		var rolled: float = (_spin if String(w).begins_with("front") else _spin_drive) / r
		var bb := Basis(Vector3.UP, turn) * Basis(Vector3.RIGHT, rolled)
		(_wheel[w] as MeshInstance3D).transform = Transform3D(bb, wheels()[w][0])


## What the car runs into. Fast enough and a building loses its bricks and you drive on through; otherwise it
## stops against it.
func _bump(move: Vector3, fwd: Vector3) -> Vector3:
	var reach := move.length() + 0.35
	if reach <= 0.0001:
		return move
	var way := move.normalized()
	var nose: float = float(_sp.length) * 0.5 - 0.1
	var from := pos + fwd * nose * signf(vel.dot(fwd) if absf(vel.dot(fwd)) > 0.01 else 1.0) + Vector3(0, 0.45, 0)
	var q := PhysicsRayQueryParameters3D.create(from, from + way * reach, SkData.LAYER_WORLD)
	q.exclude = [_shell.get_rid()]
	var hit := get_world_3d().direct_space_state.intersect_ray(q)
	if hit.is_empty():
		return move
	var v := vel.length()
	if v >= 8.0 and sk.breaks != null and _hit_t <= 0.0:
		var took := sk.breaks.strike(from, way, reach + 0.6, 1.5 + v * 0.05, v * 0.7)
		if took > 0:
			smashes += 1
			_hit_t = HIT_GAP
			vel *= 0.72
			rear_surf *= 0.72
			return move
	# something that will not break: stop against it
	vel = -vel * 0.22
	rear_surf = 0.0
	yaw_rate *= 0.3
	_hit_t = HIT_GAP
	var gap: float = maxf((hit.position as Vector3).distance_to(from) - 0.3, 0.0)
	return way * minf(reach, gap)

const HIT_GAP := 0.12


## Behind and above, or from the driver's seat (V). In a slide the chase camera keeps looking where the car is
## GOING rather than where its nose is pointing, which is how you can see out of a drift and hold it.
func _camera() -> void:
	var turn := wrapf(sk.arena.look_yaw - _look.x, -PI, PI)
	var tilt := clampf(sk.arena.look_pitch - _look.y, -1.0, 0.9)
	var fwd := Basis(Vector3.UP, yaw) * Vector3(0, 0, 1)
	if seat_view:
		cam.global_position = seat_at()
		cam.global_rotation = Vector3(tilt, yaw + turn + PI, 0)
		return
	var look := fwd
	if vel.length() > 4.0:
		look = fwd.lerp(vel.normalized(), 0.45).normalized()
	var you := pos + Vector3(0, 1.0, 0)
	var back := look.rotated(Vector3.UP, turn)
	cam.global_position = you - back * 7.0 + Vector3(0, 2.6 - tilt * 3.5, 0)
	cam.look_at(you + back * 3.0, Vector3.UP)


## The black marks the tyres leave. One MultiMesh of flat quads laid just over the road, used as a ring: once it is
## full the oldest mark is the next one written over, so a long session cannot grow without end. One draw call.
class Marks extends MultiMeshInstance3D:
	const MOST := 900
	const WIDE := 0.30               # m across, about a tyre
	var _i := 0
	var _n := 0
	var laid := 0                    # every mark ever put down (count() stops at MOST, being a ring)
	var _last := {}                  # the last spot each wheel marked, so the quads join up

	func setup() -> void:
		var mm := MultiMesh.new()
		mm.transform_format = MultiMesh.TRANSFORM_3D
		mm.use_colors = true
		var q := QuadMesh.new()
		q.size = Vector2(WIDE, 1.0)
		q.orientation = PlaneMesh.FACE_Y       # (flat on the road)
		mm.mesh = q
		mm.instance_count = MOST
		mm.visible_instance_count = 0
		multimesh = mm
		var m := StandardMaterial3D.new()
		m.vertex_color_use_as_albedo = true
		m.albedo_color = Color(1, 1, 1, 1)
		m.transparency = BaseMaterial3D.TRANSPARENCY_ALPHA
		m.shading_mode = BaseMaterial3D.SHADING_MODE_UNSHADED
		m.cull_mode = BaseMaterial3D.CULL_DISABLED
		m.render_priority = 1                  # (over the road, which is flat too)
		material_override = m
		cast_shadow = GeometryInstance3D.SHADOW_CASTING_SETTING_OFF

	func clear() -> void:
		_i = 0
		_n = 0
		laid = 0
		_last.clear()
		if multimesh:
			multimesh.visible_instance_count = 0

	## One patch of rubber, stretched from where this wheel marked last so the line is continuous.
	func put(key: String, at: Vector3, yaw: float, dark: float) -> void:
		if multimesh == null:
			return
		var prev: Vector3 = _last.get(key, at)
		var d := at - prev
		d.y = 0.0
		# Sitting still and spinning them up would otherwise stack hundreds of quads on one spot: a saturated
		# smudge, and the whole ring spent in three seconds. One patch is laid where it stands, and after that a
		# wheel only marks again once it has actually gone somewhere.
		if _last.has(key) and d.length() < 0.04:
			return
		var long := clampf(d.length() * 1.3, 0.18, 1.4)   # (a little longer than the gap, so they overlap into one
		                                                  #  line instead of a row of serrated tiles)
		var mid := at - d * 0.5
		var face := yaw if d.length() < 0.02 else atan2(d.x, d.z)
		var b := Basis(Vector3.UP, face).scaled(Vector3(1.0, 1.0, long))
		multimesh.set_instance_transform(_i, Transform3D(b, mid))
		multimesh.set_instance_color(_i, Color(0.05, 0.045, 0.05, dark))
		_i = (_i + 1) % MOST
		_n = mini(_n + 1, MOST)
		laid += 1
		multimesh.visible_instance_count = _n
		_last[key] = at

	## How many marks are down (the test).
	func count() -> int:
		return _n
