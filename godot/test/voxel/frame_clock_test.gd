extends SceneTree
## The frame-time readout tells the truth (VoxelArena._real_dt). ?stats prints "worst frame" and "p99", and every
## performance claim about this game rests on them -- so this test makes a frame genuinely slow and checks that the
## readout says so.
##
## What was wrong: those numbers were taken from _process's own dt. project.godot sets physics_ticks_per_second=120
## and max_physics_steps_per_frame=12, so Godot never hands _process a delta over 0.1 s, and under --fixed-fps it
## hands over exactly 1/60 whatever really happened. Measured on the old code: 254 "worst frame" lines across five
## sessions, every one between 101 and 108 ms, some of them printed beside a line saying 1000 ms a frame from
## Engine.get_frames_per_second(). A clamped clock cannot report a stutter; it reports its own cap. The same dt was
## accumulated into _stat_t, so the "once a second" lines came once a second of game time -- four of them once
## covered 92 real seconds.
##
## So: one frame is held up for STALL_MS by hand, and then
##   - the worst frame must be at least that long (it was 1/60 s, or the 0.1 s cap, before);
##   - the frames the p99 is taken over must hold it too;
##   - the one-second stat tick must have taken it on board, so the lines really are a second apart;
##   - and the GAME's own clock must NOT have moved by it: _t, the physics and everything simulated stay on
##     _process's dt on purpose. Measuring honestly is not the same as changing the game's timing, and this test
##     fails if the fix did the second thing.
##
##   godot --headless --fixed-fps 60 --path godot -s res://test/voxel/frame_clock_test.gd -- --nosave
## Prints PASS / FAIL lines and "FRAME CLOCK: X passed, Y failed". Owned by the voxel phone-performance session.

const STALL_MS := 250
const CAP := 0.1                 # what max_physics_steps_per_frame / physics_ticks_per_second allow dt to reach

var arena: VoxelArena
var step := 0
var t := 0.0
var passed := 0
var failed := 0

var game_t := 0.0                # arena._t as this script last saw it
var game_step := 0.0             # the most the game's own clock moved in any one frame of the window
var real_t0 := 0
var stat_t0 := 0.0
var worst := 0.0                 # the biggest "worst frame" seen since the stall (it is cleared once a second)
var dts_worst := 0.0             # the biggest frame in _dts, the list the p99 is taken over
var stat_grew := 0.0             # how much the one-second tick took on over the stall frame
var watched := 0                 # frames watched since the stall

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

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 1.5:
				return false
			# ?stats, which is what prints the two numbers, turned on here rather than on the command line so this
			# test needs no display and no window
			arena._opts["stats"] = "1"
			arena.frozen = true                # (no waves while this runs: the stall should be the only slow frame)
			step = 1
			t = 0.0
		1:
			if t < 0.2:
				return false
			# a clean window: nothing from the start-up in it
			arena._worst_dt = 0.0
			arena._dts.clear()
			arena._stat_t = 0.0
			game_t = arena._t
			real_t0 = Time.get_ticks_usec()
			stat_t0 = arena._stat_t
			step = 2
			t = 0.0
		2:
			# the slow frame. Nothing is pretended: the process really does sit here for STALL_MS, so the next frame
			# boundary the arena sees really is that far away.
			OS.delay_msec(STALL_MS)
			step = 3
			t = 0.0
		3:
			# the frames after the stall. It lands on one of them -- whether the arena's _process ran before or after
			# this script's in the stalled iteration -- and _worst_dt is cleared once a second, so watch a few frames
			# rather than read one. The game's own clock is watched the same way, a frame at a time.
			worst = maxf(worst, arena._worst_dt)
			for d in arena._dts:
				dts_worst = maxf(dts_worst, d)
			stat_grew = maxf(stat_grew, arena._stat_t - stat_t0)
			game_step = maxf(game_step, arena._t - game_t)
			game_t = arena._t
			watched += 1
			if watched < 6:
				return false
			var stall := float(STALL_MS) / 1000.0
			var real := float(Time.get_ticks_usec() - real_t0) / 1000000.0
			_check(worst >= stall * 0.9, "the worst frame is the frame that was really slow: %.1f ms (the stall was %d ms)" % [worst * 1000.0, STALL_MS])
			_check(worst > CAP * 1.5, "it is not the %.0f ms cap that max_physics_steps_per_frame puts on dt (%.1f ms)" % [CAP * 1000.0, worst * 1000.0])
			_check(dts_worst >= stall * 0.9, "the frames the p99 is taken over hold it too: worst of them %.1f ms" % (dts_worst * 1000.0))
			_check(stat_grew >= stall * 0.9, "the one-a-second tick counts real seconds: it took on %.0f ms over the stall" % (stat_grew * 1000.0))
			_check(real >= stall * 0.9, "the stall really happened: %.2f s of real time" % real)
			# and the game itself is untouched: the longest the game's own clock moved in any one frame of this window
			# is still inside the cap -- under --fixed-fps it is the 1/60 s this runs at, and in a real session the
			# 0.1 s cap -- nowhere near the frame that really took a quarter of a second. That is the whole point:
			# the measurement was fixed, the game's timing was not.
			_check(game_step <= CAP + 0.02, "the game's own clock is still inside the cap: its longest frame was %.0f ms (the cap is %.0f ms)" % [game_step * 1000.0, CAP * 1000.0])
			_check(worst >= game_step * 2.0, "so the readout is no longer the clamp: %.0f ms measured against the game's %.0f ms" % [worst * 1000.0, game_step * 1000.0])
			print("FRAME CLOCK: %d passed, %d failed" % [passed, failed])
			quit(1 if failed > 0 else 0)
	return false
