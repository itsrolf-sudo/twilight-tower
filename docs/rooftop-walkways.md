# Rooftop construction network

The arrival dock now connects directly to a clear rooftop with one steep wooden ramp and a short level roof lip. The old switchback scaffold path is removed. Its endpoints use the existing dock and roof geometry, so its angle depends on the actual city dimensions rather than changing buildings to fit the drawing.

Decks have weathered procedural grain, individual uneven board edges, exposed fasteners, steel stringers and safety rails. Materials are shared and geometry is merged by material. Rooftop planning makes three passes through neighboring buildings, with up to five connections per roof, rejecting obstructed spans and unsafe intersections. Existing rooftop equipment, farms, camps and ammo remain in place. Full city connectivity is not guaranteed where clear spans cannot be placed without disturbing the existing world.

Floor and rail collision use a 60 m spatial index. Grounded movement follows the ramp height continuously and adjusts horizontal speed for the incline; jumping releases slope attachment. This surface interface is reusable by navigators, but this prototype does not have a pedestrian navigation mesh to verify AI traversal against.

Placement yields during loading. Detailed meshes are built two sections per frame with 48/96/160 active-section limits for Performance/Default/Max and a 600 m activation radius; each section has near/far LODs. Discarded geometry is disposed. Distant construction walkways are omitted. These are performance controls, not a measured 60 FPS guarantee.

Validation uses the cleaned city fixture with rooftop equipment, farming/camp reservations and ammo. Bidirectional capsule sweeps at 0.1 m and 0.25 m increments reject inaccessible routes. Runtime coverage is exposed at scene.userData.walkwayCoverage. The arrival route is tested walking and sprinting uphill and downhill at 30/60/144 Hz. GPU visual playback, actual FPS and multiplayer verification remain unavailable.

Validated fixture result: 5,486 of 6,097 eligible roofs connected, with 17,042 retained segments. The direct arrival ramp reaches the nearest clear 35.8 m rooftop. Full bidirectional capsule sweeps and walking/sprinting ascent/descent at 30/60/144 Hz passed, along with jump-release, climbing, raft, dock and all 14 landmark collision regressions. These fixed-step tests are not rendered FPS benchmarks.
