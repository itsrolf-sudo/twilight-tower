# Harbor arrival raft

The new local-player start is a twin-pontoon industrial raft near the previously
relocated Statue of Liberty. It travels at 1 m/s toward an offshore Battery Park
waypoint. The old Gram's Dock coordinate remains the extraction objective.
The statue has not been moved back to historical Liberty Island.

The procedural reference interpretation includes retention straps, deck tiles,
bolts, case lids/latches, equipment grille, mounting posts, rounded side rails
and cyan emissive trim. Three distance levels use 8,492 / 6,428 / 1,676 triangles
and five shared material batches. Surface wear is shader-based; no new external
textures or KTX2 assets are required. Existing pooled water effects provide
pontoon wake, bow foam and small spray. Existing audio provides a quiet motor.

Four water-height probes drive damped heave/pitch/roll. Grounded riders retain
their deck-local position across rigid transforms; locomotion then operates on
the moving deck plane. Jumping adds platform velocity to traversal velocity.
Equipment/rail proxies block the player. The open bow permits disembarking.
The route brakes at its endpoint or when its lookahead is obstructed; it does
not autonomously reroute around a newly parked boat. Boat collision checks also
include the raft. Pause freezes movement and restart restores the route start.

Tests cover the real building dataset's route clearance, stationary rider
stability, jump inheritance/landing, equipment and rails, walking off the bow,
reset, obstacle braking and geometry budgets at 30/60/144 simulation FPS.
Existing traversal and map tests pass. These are CPU tests, not GPU benchmarks.
The current browser lacks WebGL 2, so final visual alignment, audio and gameplay
FPS were not verified. The project is a local single-player prototype with no
authoritative multiplayer backend; this feature does not add network sync.
