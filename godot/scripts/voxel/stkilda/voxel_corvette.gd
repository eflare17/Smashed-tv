class_name VoxelCorvette
extends VoxelRoadCar
## The Corvette parked on the Esplanade: walk up to it and E gets you in (the owner, 29 Nov: a drivable car).
##
## All the driving lives in VoxelRoadCar. This is only what makes it a C8 Stingray rather than something else:
## rear-wheel drive, light, low, more power than grip off the line, and a rack that bites. It will light its back
## tyres up from a standstill, step out if you get on the power mid-corner, and leave black marks doing it.
##
## The numbers in spec() are a real car's where a real car's are known -- mass, wheelbase, the 40/60 weight over
## its axles, a mid-engined car's low centre of gravity -- and chosen for feel where they are not. The rest, the
## measurements the meshes were built to, came off the model itself (tools/corvette.gd prints them).
##
## The meshes: the PC gets the model as it came (203,264 triangles), the browser and the phone a cut-down one
## (43,383) which they alone download.

const DIR := "res://assets/models/corvette"

## Measured off the model by tools/corvette.gd. Left is +x, the nose is +z, y=0 is the road.
## name -> [where it sits, its radius]
const AXLE := {
	"front_left": [Vector3(0.8186, 0.3227, 1.3585), 0.322],
	"front_right": [Vector3(-0.8186, 0.3227, 1.3585), 0.322],
	"rear_left": [Vector3(0.8160, 0.3381, -1.3585), 0.338],
	"rear_right": [Vector3(-0.8160, 0.3390, -1.3594), 0.338],
}


func mesh_dir() -> String:
	return DIR

func mesh_name() -> String:
	return "corvette"

func wheels() -> Dictionary:
	return AXLE


func spec() -> Dictionary:
	return {
		"mass": 1530.0,              # kg, a C8 Stingray
		"length": 4.63,              # measured off the model, and a real one is 4.630
		"width": 1.93,
		"height": 1.19,
		"wheelbase": 2.717,          # measured; a real one is 2.722
		"rear_bias": 0.60,           # mid-engined: 40 front, 60 rear
		"cg_height": 0.42,           # low, so it does not heave about
		"drive": "rear",
		"power": 15800.0,            # N at the wheels: 0 to 100 in about 3 s, and more than the tyres want at rest
		"brake": 22000.0,
		"top": 28.0,                 # m/s (100 km/h). The slice is 235 m by 276, so there is nowhere to use more
		"reverse_top": 8.0,
		"grip": 1.26,                # sticky, but not so sticky it cannot be broken
		"grip_rear": 1.46,           # MORE at the back, as a real one has: wider tyres there. It runs wide
		                             # before it spins, and power still breaks the back loose because drive
		                             # comes out of the same budget
		"stiff_front": 11.5,         # it still turns in sharply ...
		"stiff_rear": 15.0,          # ... but the back digs in and follows instead of swinging
		"long_stiff": 14.0,
		"wheel_mass": 86.0,          # heavier than it was: the power arrives rather than detonating
		"steer_still": 0.52,
		"steer_fast": 0.045,         # the floor; the lock is worked out from the grip (VoxelRoadCar._steer_max)
		"steer_margin": 1.3,         # full lock asks a bit more than the tyres have, so you CAN break them loose
		"steer_rate": 3.2,           # quick hands
		"steer_back": 5.2,
		"yaw_damp": 1.9,             # it resists swapping ends; a slide is something you hold, not a spin
		"roll": 0.045,               # it stays flat
		"squat": 0.028,
		"off_road": 0.52,            # hopeless off the bitumen, as it should be
		"off_drag": 2.6,
		"mark_slip": 0.20,
	}


func seat_offset() -> Vector3:
	# your eyes in the driver's seat: behind the wheel (the model puts it at 0.35, 0.70, 0.40) and under the roof
	return Vector3(0.36, 1.02, -0.16)

func door_offset() -> Vector3:
	return Vector3(1.75, 0.05, 0.20)
