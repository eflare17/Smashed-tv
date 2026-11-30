extends SceneTree
## How much can you ask of the car before it swaps ends? Not a pass-or-fail test -- a ruler, for tuning a
## vehicle's spec() by something other than opinion. (It is what found the real fault behind "it's a little too
## easy to spin out": the car was glued up to 85% of lock and backwards at 100%, because full lock at 50 km/h was
## asking the tyres for two and a half g when they had one and a quarter.)
##   godot --headless --path godot --fixed-fps 60 -s res://test/voxel/stkilda_handling_probe.gd
##
## How much can you ask of the car before it swaps ends? Each trial puts it on the road at a set
## speed, holds a steering angle with the throttle down, and reports the worst slide and whether it spun.
var arena: VoxelArena
var sk: VoxelStKilda
var c: VoxelCorvette
var t := 0.0
var step := 0
var trial := 0
var worst := 0.0
var spun := false
var at0 := Vector3.ZERO
var yaw0 := 0.0
var rows := []
# steering held, as a fraction of the lock available at that speed, with the throttle down
const TRIALS := [0.25, 0.40, 0.55, 0.70, 0.85, 1.00]
const SPEED := 9.0        # out of a slow corner, which is where you would boot it

func _initialize() -> void:
	arena = load("res://scripts/voxel/arena/voxel_arena.tscn").instantiate()
	root.add_child(arena)

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 2.5:
				return false
			sk = arena.stkilda
			sk.go()
			c = sk.corvette
			arena.player.global_position = c.door()
			c.enter()
			at0 = c.pos
			yaw0 = c.yaw
			step = 1
			t = 0.0
		1:
			# set it up: on the road, straight, at speed
			c.pos = at0
			c.yaw = yaw0
			c.vel = Basis(Vector3.UP, yaw0) * Vector3(0, 0, SPEED)
			c.yaw_rate = 0.0
			c.steer = 0.0
			c.rear_surf = SPEED
			c.throttle = 1.0
			worst = 0.0
			spun = false
			step = 2
			t = 0.0
		2:
			# hold the throttle and that much lock
			c.throttle = 1.0
			c.steer = TRIALS[trial] * c._steer_max()      # the lock the car itself allows at this speed
			var f := Basis(Vector3.UP, c.yaw) * Vector3(0, 0, 1)
			var ang := 0.0
			if c.vel.length() > 1.0:
				ang = absf(rad_to_deg(f.signed_angle_to(c.vel.normalized(), Vector3.UP)))
			worst = maxf(worst, ang)
			if ang > 90.0:
				spun = true
			if t < 3.5:
				return false
			rows.append("  lock %3d%% (%4.1f deg of steering)   worst slide %5.1f deg   %s" % [
				roundi(TRIALS[trial] * 100.0), rad_to_deg(c.steer), worst, "SPUN" if spun else "held"])
			trial += 1
			if trial >= TRIALS.size():
				step = 3
			else:
				step = 1
			t = 0.0
		3:
			print("\n=== turning at %.0f m/s, then the throttle flat to the floor for 3.5 s ===" % SPEED)
			for r in rows:
				print(r)
			quit(0)
	return false
