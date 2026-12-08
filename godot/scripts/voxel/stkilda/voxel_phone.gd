class_name VoxelPhone
extends Control
## The phone (the owner, 27 Oct: "a phone-style menu pops up and you fast travel"): P gets it out, bottom right.
## One app so far, Travel: Home (the arena), St Kilda (Luna Park, VoxelStKilda), a game there (Kill 1, 2 come:
## VoxelParkGame; Luna Park: Invasion: VoxelParkInvasion), the gun range (VoxelGunRange), the Dig Site or Demolition
## (a town block to flatten, VoxelDemolition). Pick one (a click, or its number) and
## the screen goes black a moment and you're there. P or Esc puts it away. Not while playing with a mate (yet).

const W := 270.0
const H := 650.0
const PLACES := [["home", "Home", "The arena"], ["stkilda", "St Kilda", "Luna Park"], ["kill12", "Kill 1, 2 come", "A game in Luna Park"],
	["range", "Gun range", "Try every weapon"], ["digsite", "Dig Site", "Dig, tunnel, drive machines"],
	["invasion", "Luna Park: Invasion", "Clear the rides"],
	["demolition", "Demolition", "Flatten the block"],
	["walls", "Wall Test", "Smash a brick wall"]]               # (last: the others keep their numbers)
const COOP_PLACES := ["home", "digsite"]   # (with a mate: these, the two of you together; the rest not yet)

var arena: VoxelArena
var stkilda: VoxelStKilda
var _open := false
var _buttons := {}                  # place id -> its Button
var _note: Label
var _clock: Label
var _black: ColorRect
var _black_label: Label
var _going := false

func setup(a: VoxelArena, sk: VoxelStKilda) -> void:
	arena = a
	stkilda = sk
	set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	mouse_filter = Control.MOUSE_FILTER_IGNORE
	var body := Panel.new()
	body.set_anchors_preset(Control.PRESET_BOTTOM_RIGHT)
	body.position = Vector2(-W - 40.0, -H - 70.0)
	body.size = Vector2(W, H)
	body.add_theme_stylebox_override("panel", _box(Color("#16161c"), 30, Color("#3a3a46"), 3))
	body.name = "Phone"
	add_child(body)
	var screen := Panel.new()
	screen.position = Vector2(12, 14)
	screen.size = Vector2(W - 24, H - 28)
	screen.add_theme_stylebox_override("panel", _box(Color("#22324f"), 22))
	body.add_child(screen)
	_clock = _label(screen, "", 14, Vector2(18, 10), Color(1, 1, 1, 0.85))
	var notch := Panel.new()
	notch.position = Vector2((W - 24) / 2.0 - 40.0, 8)
	notch.size = Vector2(80, 18)
	notch.add_theme_stylebox_override("panel", _box(Color("#16161c"), 9))
	screen.add_child(notch)
	_label(screen, "Travel", 30, Vector2(20, 46), Color.WHITE)
	_label(screen, "Where to?", 16, Vector2(22, 88), Color(0.8, 0.86, 1.0))
	var y := 124.0
	for i in PLACES.size():
		var p: Array = PLACES[i]
		var b := Button.new()
		b.position = Vector2(16, y)
		b.size = Vector2(W - 56, 64)
		b.focus_mode = Control.FOCUS_NONE
		b.add_theme_stylebox_override("normal", _box(Color("#f2f2f6"), 16))
		b.add_theme_stylebox_override("hover", _box(Color("#ffffff"), 16, Color("#ffd54a"), 3))
		b.add_theme_stylebox_override("pressed", _box(Color("#ffe58a"), 16))
		b.add_theme_stylebox_override("disabled", _box(Color("#8792a8"), 16))
		b.pressed.connect(travel.bind(String(p[0])))
		screen.add_child(b)
		var long := String(p[1]).length() > 14          # (a long name: smaller, to fit the button)
		_label(b, "%d  %s" % [i + 1, p[1]], 18 if long else 22, Vector2(16, 8 if long else 4), Color("#1a1c2c"))
		var sub := _label(b, String(p[2]), 15, Vector2(42, 36), Color("#4a4f63"))
		sub.name = "Sub"
		_buttons[p[0]] = b
		y += 70.0
	_note = _label(screen, "", 14, Vector2(18, H - 28 - 80), Color(1.0, 0.85, 0.4))
	_note.size = Vector2(W - 60, 40)
	_note.autowrap_mode = TextServer.AUTOWRAP_WORD
	_label(screen, "P or Esc: put it away", 13, Vector2(18, H - 28 - 30), Color(1, 1, 1, 0.6))
	body.visible = false
	# the trip: the screen goes black, then you're there
	_black = ColorRect.new()
	_black.color = Color.BLACK
	_black.set_anchors_and_offsets_preset(Control.PRESET_FULL_RECT)
	_black.mouse_filter = Control.MOUSE_FILTER_IGNORE
	_black.modulate.a = 0.0
	_black.visible = false
	add_child(_black)
	_black_label = Label.new()
	_black_label.set_anchors_and_offsets_preset(Control.PRESET_CENTER)
	_black_label.offset_left = -300
	_black_label.offset_right = 300
	_black_label.horizontal_alignment = HORIZONTAL_ALIGNMENT_CENTER
	_black_label.add_theme_font_size_override("font_size", 26)
	_black.add_child(_black_label)

func is_open() -> bool:
	return _open or _going

## The tests' way to stand in for the web build on a PC: a GDExtension cannot be unloaded once it is loaded, so there
## is no other way to check that the Dig Site really is greyed out, and really cannot move you, where it does not
## exist. Nothing in the game sets it.
static var pretend_no_walls := false     # (the tests: a PC cannot be made to look like the web any other way)
static var pretend_no_digsite := false

## Why a place can't be gone to at all here, as a line short enough to sit under its name on the phone; "" if it can.
## A place with a reason is greyed out, and travel() turns it down as well.
##
## The Dig Site: it needs the mine_sim module, which the web export does not have, so there is no Dig Site in the
## browser game at all (dig_site.go() makes the same test). It was offered there all the same -- picking it faded to
## black, ran stkilda.home() and only then flashed "The Dig Site is in the PC version only", by which time, if you had
## been in Luna Park, you were standing back in the arena for nothing.
## Wall Test: the Hidden Alley models are 51 MB and are left out of the browser and Android builds (the apartments
## facade alone is 270,000 triangles), so there is no alley to travel to there. Offering it anyway would do exactly
## what the Dig Site used to: fade to black, take you out of wherever you were, and only then admit it.
func why_not(id: String) -> String:
	if id == "digsite" and (pretend_no_digsite or not ClassDB.class_exists("DigSiteGrid")):
		return "PC version only"
	if id == "walls" and (pretend_no_walls or not ResourceLoader.exists(VoxelWallRoom.WALL_A)):
		return "PC version only"
	return ""

func open() -> void:
	_open = true
	get_node("Phone").visible = true
	var here := "home"
	if stkilda.active:
		here = "kill12" if stkilda.game and stkilda.game.running else "stkilda"
		if stkilda.invasion and stkilda.invasion.running:
			here = "invasion"
	elif arena.gun_range.active:
		here = "range"
	elif arena.digsite and arena.digsite.active:
		here = "digsite"
	elif arena.demolition and arena.demolition.active:
		here = "demolition"
	var coop: bool = arena.net != null and arena.net.role != ""
	for id in _buttons:
		var b: Button = _buttons[id]
		var no := why_not(id)
		b.disabled = id == here or no != "" or (coop and not COOP_PLACES.has(id))
		var sub: Label = b.get_node("Sub")
		sub.text = "You're here" if id == here else (no if no != "" else String(PLACES.filter(func(pl: Array) -> bool: return pl[0] == id)[0][2]))
		if id == "kill12" and stkilda.game and stkilda.game.over:
			sub.text = "Play again (best %d kills)" % stkilda.game.best_kills
		if id == "invasion" and stkilda.invasion and stkilda.invasion.over:
			sub.text = "Play again (best %s)" % VoxelParkGame._clock(stkilda.invasion.best_time)
		if id == "demolition" and arena.demolition and arena.demolition.best_score > 0 and id != here:
			sub.text = "Flatten the block (best %d blocks)" % arena.demolition.best_score
	# (and not "and the Dig Site" where there is no Dig Site to go to: the browser game)
	_note.text = ("With a mate: Home" + ("" if why_not("digsite") != "" else " and the Dig Site") + " (you both go)." ) if coop else ""
	var t := Time.get_time_dict_from_system()
	_clock.text = "%d:%02d" % [t.hour, t.minute]
	VoxelTouch.grab(false)

func close() -> void:
	_open = false
	get_node("Phone").visible = false
	if not arena.top_down:
		VoxelTouch.grab(true)

func can_open() -> bool:
	return not (arena.inv_ui.is_open() or arena.lock_view.is_open() or arena.lying > 0 or arena.games.seated > 0
			or arena.games.held >= 0 or arena.mine.active or arena.down_t > 0.0
			or (arena.net_menu and arena.net_menu.is_open()) or (arena.settings_menu and arena.settings_menu.is_open())
			or (arena.guide and arena.guide.is_open()))

func _unhandled_input(e: InputEvent) -> void:
	if _going or not (e is InputEventKey and e.pressed and not e.echo):
		return
	var k := (e as InputEventKey).physical_keycode
	if _open:
		if k == KEY_P or k == KEY_ESCAPE:
			close()
		elif k >= KEY_1 and k < KEY_1 + PLACES.size():
			var id: String = PLACES[k - KEY_1][0]
			if not (_buttons[id] as Button).disabled:
				travel(id)
		get_viewport().set_input_as_handled()     # (the phone's out: the keys are its)
	elif k == KEY_P and can_open():
		open()
		get_viewport().set_input_as_handled()

## Go: black, there, back from black.
func travel(id: String) -> void:
	if _going:
		return
	var no := why_not(id)
	if no != "":
		# Greyed out on the phone, so a click or a number key never gets here: this is for a caller of its own, and
		# the point of it is that NOTHING moves. The old path went home from Luna Park first and said so afterwards.
		arena.say("%s: %s" % [String(PLACES.filter(func(pl: Array) -> bool: return pl[0] == id)[0][1]), no], 2.5)
		close()
		return
	if COOP_PLACES.has(id) and arena.digsite and arena.digsite._linked():
		close()
		arena.digsite.travel(id == "digsite")     # (with a mate: the host takes you both)
		return
	_going = true
	close()
	_black_label.text = {"stkilda": "Off to St Kilda ...", "kill12": "Kill 1, 2 come: Luna Park ...", "invasion": "Luna Park: Invasion ...", "range": "To the gun range ...", "digsite": "Off to the Dig Site ...", "demolition": "Demolition: down the street ...", "walls": "Wall Test: the brick walls ..."}.get(id, "Heading home ...")
	if id in ["stkilda", "kill12", "invasion"] and not stkilda.built:
		_black_label.text = "Loading Luna Park ..."        # (built the first time you go: a few seconds, longer on a phone)
		print("VoxelPhone: building St Kilda (Luna Park)")
	_black.visible = true
	var tw := create_tween()
	tw.tween_property(_black, "modulate:a", 1.0, 0.35)
	await tw.finished
	await get_tree().process_frame               # (the black drawn before the build stalls a frame)
	await get_tree().process_frame
	if id != "range":
		arena.gun_range.home()                 # (off the range first: back where you were in the arena)
	if arena.digsite and id != "digsite":
		arena.digsite.home()
	if arena.demolition and id != "demolition":
		arena.demolition.home()
	if arena.wall_room and id != "walls":
		arena.wall_room.home()
	match id:
		# the park's three modes. go_or_arrive(), not go(): go() does nothing at all when you are already in St
		# Kilda, so picking another mode from inside the park used to fade to black and leave you exactly where you
		# stood (once, inside the Carousel, with the invasion starting around you). Standing you at the arrival spot
		# also has to happen before the mode starts, because the invasion keeps its enemies 12 m clear of you.
		"stkilda":
			if stkilda.active:
				stkilda.game.stop()
				stkilda.invasion.stop()
			stkilda.go_or_arrive()
		"kill12":
			stkilda.go_or_arrive()
			stkilda.invasion.stop()
			stkilda.game.start()
		"invasion":
			stkilda.go_or_arrive()
			stkilda.invasion.start()
		"range":
			stkilda.home()
			arena.gun_range.go()
		"digsite":
			stkilda.home()
			arena.digsite.go()
		"walls":
			arena.wall_room.go()
		"demolition":
			stkilda.home()
			arena.demolition.go()
		_:
			stkilda.home()
	await get_tree().create_timer(0.25).timeout
	tw = create_tween()
	tw.tween_property(_black, "modulate:a", 0.0, 0.45)
	await tw.finished
	_black.visible = false
	_going = false

## Black, do(), back from black (the Dig Site's travel, together in co-op)
func arrive(do: Callable, label: String) -> void:
	if _going:
		return
	_going = true
	if _open:
		close()
	_black_label.text = label
	_black.visible = true
	var tw := create_tween()
	tw.tween_property(_black, "modulate:a", 1.0, 0.35)
	await tw.finished
	await get_tree().process_frame
	await get_tree().process_frame
	arena.gun_range.home()
	if arena.demolition:
		arena.demolition.home()
	stkilda.home()
	do.call()
	await get_tree().create_timer(0.25).timeout
	tw = create_tween()
	tw.tween_property(_black, "modulate:a", 0.0, 0.45)
	await tw.finished
	_black.visible = false
	_going = false

static func _box(c: Color, r: int, border := Color.TRANSPARENT, bw := 0) -> StyleBoxFlat:
	var s := StyleBoxFlat.new()
	s.bg_color = c
	s.set_corner_radius_all(r)
	if bw > 0:
		s.border_color = border
		s.set_border_width_all(bw)
	return s

static func _label(parent: Control, text: String, size: int, at: Vector2, c: Color) -> Label:
	var l := Label.new()
	l.text = text
	l.position = at
	l.add_theme_font_size_override("font_size", size)
	l.add_theme_color_override("font_color", c)
	l.mouse_filter = Control.MOUSE_FILTER_IGNORE
	parent.add_child(l)
	return l
