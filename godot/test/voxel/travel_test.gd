extends SceneTree
## The phone's Travel app, three things it got wrong (VoxelPhone.travel, VoxelStKilda.go_or_arrive, VoxelPhone.why_not).
##
## 1. Travelling between the Luna Park modes did not move you. go() returns at once when you are already in St Kilda
##    -- it has to, it is what remembers the arena spot home() puts you back on -- so picking Invasion, or Kill 1 2
##    come, or St Kilda itself from inside the park faded to black and left you standing exactly where you were. Once,
##    inside the Carousel, with the invasion starting around you. Now the mode change asks for the arrival instead of
##    the whole arrival-and-remember-the-arena, so you land on the forecourt the way you do coming from home -- and
##    the way home is still the arena spot you set out from, which is the thing the early return was protecting.
##
## 2. Only St Kilda warmed the picture up on arrival. prewarm_view exists because the browser and the phone compile a
##    shader the first time something is drawn with it, which is what "when I move the camera it lags" was; St Kilda
##    had it and Demolition and the gun range did not, so arriving at either one walked straight into that first
##    sight. Counted here through VoxelArena.prewarm_asked, which counts the asking whether or not this renderer
##    needs the warming -- headless and Forward+ do not, and the point is that the call is made.
##
## 3. The phone offered the Dig Site where there is no Dig Site. The web export has no mine_sim, so the browser game
##    has none, and picking it faded to black, ran stkilda.home() and only then said "PC version only" -- by which
##    time, if you had been in Luna Park, you were back in the arena for nothing. It is greyed out with a reason now,
##    and travel() turns it down without moving you. Checked with VoxelPhone.pretend_no_digsite, because a
##    GDExtension cannot be unloaded to make a PC look like the web.
##
##   godot --headless --fixed-fps 60 --path godot -s res://test/voxel/travel_test.gd -- --nosave
## Prints PASS / FAIL lines and "TRAVEL: X passed, Y failed". Owned by the voxel night-fixes session.

var arena: VoxelArena
var sk: VoxelStKilda
var phone: VoxelPhone
var step := 0
var t := 0.0
var passed := 0
var failed := 0

var arena_at := Vector3.ZERO     # where you were standing in the arena before any of this
var away := Vector3.ZERO         # where in the park you stood before picking another mode
var warm0 := 0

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

func _next(s: int) -> void:
	step = s
	t = 0.0

## How far you are from the spot you arrive at in the park, on the flat.
func _from_arrival() -> float:
	var s: Array = sk.arrive_spot()
	var a: Vector3 = s[0]
	var p: Vector3 = arena.player.global_position
	return Vector2(p.x - a.x, p.z - a.z).length()

func _done() -> bool:
	print("TRAVEL: %d passed, %d failed" % [passed, failed])
	quit(1 if failed > 0 else 0)
	return true

func _process(dt: float) -> bool:
	t += dt
	match step:
		0:
			if t < 1.5:
				return false
			sk = arena.stkilda
			phone = arena.phone
			arena.frozen = true
			arena_at = arena.player.global_position
			_next(1)

		# ---------------------------------------------------------------- 1. between the park's modes
		1:
			sk.go()                     # (arriving from home: the way that always worked)
			_next(2)
		2:
			if t < 1.0:
				return false
			_check(sk.active and _from_arrival() < 1.0, "arriving from home puts you on the forecourt (%.1f m from it)" % _from_arrival())
			sk.stand_by_carousel()      # (stood right away from the arrival spot: by the Carousel, as ?carousel does)
			away = arena.player.global_position
			_check(_from_arrival() > 10.0, "then stood somewhere else in the park, %.0f m away" % _from_arrival())
			phone.travel("invasion")
			_next(3)
		3:
			if phone.is_open() or t < 0.2:
				return false
			_check(_from_arrival() < 1.0, "picking Invasion from inside the park puts you back at the arrival spot (%.1f m from it)" % _from_arrival())
			_check(arena.player.global_position.distance_to(away) > 10.0, "so you are no longer where you were standing")
			_check(sk.active and sk.invasion != null and sk.invasion.running, "and the invasion is on")
			sk.stand_by_carousel()
			phone.travel("kill12")
			_next(4)
		4:
			if phone.is_open() or t < 0.2:
				return false
			_check(_from_arrival() < 1.0, "and so does picking Kill 1, 2 come (%.1f m from it)" % _from_arrival())
			_check(sk.game != null and sk.game.running, "with that game on")
			sk.stand_by_carousel()
			phone.travel("stkilda")
			_next(5)
		5:
			if phone.is_open() or t < 0.2:
				return false
			_check(_from_arrival() < 1.0, "and so does picking St Kilda itself (%.1f m from it)" % _from_arrival())
			_check(not (sk.game and sk.game.running) and not (sk.invasion and sk.invasion.running), "with both games off again")
			# the thing the early return in go() was protecting: the way home is still the arena, not the park
			phone.travel("home")
			_next(6)
		6:
			if phone.is_open() or t < 0.2:
				return false
			_check(not sk.active, "Home takes you out of the park")
			_check(arena.player.global_position.distance_to(arena_at) < 1.0, "and back to the arena spot you set out from, %.1f m off (not to wherever you were in the park)" % arena.player.global_position.distance_to(arena_at))
			_next(10)

		# ---------------------------------------------------------------- 2. warming the picture up on arrival
		10:
			warm0 = arena.prewarm_asked
			phone.travel("demolition")
			_next(11)
		11:
			if phone.is_open() or t < 0.3:
				return false
			_check(arena.demolition != null and arena.demolition.active, "the phone takes you to Demolition")
			_check(arena.prewarm_asked > warm0, "and arriving there warms the picture up (asked %d time%s)" % [arena.prewarm_asked - warm0, "" if arena.prewarm_asked - warm0 == 1 else "s"])
			warm0 = arena.prewarm_asked
			phone.travel("range")
			_next(12)
		12:
			if phone.is_open() or t < 0.3:
				return false
			_check(arena.gun_range != null and arena.gun_range.active, "the phone takes you to the gun range")
			_check(arena.prewarm_asked > warm0, "and arriving there warms the picture up too (asked %d time%s)" % [arena.prewarm_asked - warm0, "" if arena.prewarm_asked - warm0 == 1 else "s"])
			warm0 = arena.prewarm_asked
			phone.travel("stkilda")
			_next(13)
		13:
			if phone.is_open() or t < 0.3:
				return false
			_check(arena.prewarm_asked > warm0, "and St Kilda still does, which is where this came from")
			_next(20)

		# ---------------------------------------------------------------- 3. the Dig Site where there is none
		20:
			# you are in Luna Park: this is exactly the case that used to dump you back in the arena
			_check(sk.active, "in Luna Park, with the Dig Site pretended away")
			VoxelPhone.pretend_no_digsite = true
			phone.open()
			var b: Button = phone._buttons["digsite"]
			_check(b.disabled, "the phone greys the Dig Site out")
			_check((b.get_node("Sub") as Label).text == "PC version only", "and says why: \"%s\"" % (b.get_node("Sub") as Label).text)
			_check(phone.why_not("digsite") == "PC version only" and phone.why_not("home") == "" and phone.why_not("range") == "", "nothing else is greyed out for a reason it hasn't got")
			away = arena.player.global_position
			phone.travel("digsite")
			_next(21)
		21:
			if t < 1.5:
				return false
			_check(sk.active, "picking it anyway leaves you in Luna Park")
			_check(arena.player.global_position.distance_to(away) < 0.5, "and exactly where you stood, %.2f m off" % arena.player.global_position.distance_to(away))
			_check(arena.digsite == null or not arena.digsite.active, "and not at a Dig Site that isn't there")
			VoxelPhone.pretend_no_digsite = false
			phone.open()
			var b2: Button = phone._buttons["digsite"]
			_check(not b2.disabled, "where there IS a Dig Site it is offered as before")
			_check((b2.get_node("Sub") as Label).text != "PC version only", "with its own description back: \"%s\"" % (b2.get_node("Sub") as Label).text)
			phone.close()
			return _done()
	return false
