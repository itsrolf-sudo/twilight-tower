# Jump/contact release

Grounded Space always starts a jump. Holding W + Space no longer retries wall grabs every 120 ms while airborne. Intentional F grabs, a fresh W + Space press while airborne/swimming, and the existing one-second W wall-climb gesture remain available. A climb with no remaining wall contact transitions to falling rather than freezing in place.

Raft rails and equipment now allow movement toward the nearest exit from an existing shallow overlap, while rejecting deeper penetration. Ordinary footprint collisions and detailed landmark collision meshes similarly permit outward separation from the capsule margin. Solid-wall entry remains blocked.

Regression checks cover held-jump wall contact, disappearing ledges, both side exits from the cruising/bobbing raft at 30/60/144 simulation rates, shallow-overlap separation, solid-wall blocking, building climbing/mantling, raft riding/jump momentum, arrival dock landing and swimming. Browser GPU visual playback and actual FPS were not verified.
