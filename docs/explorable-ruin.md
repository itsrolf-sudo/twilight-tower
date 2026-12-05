# Abandoned Exchange

A new fictional ruin occupies a deterministically selected clear site near the arrival dock. Placement tests existing building bounds, mapped street corridors, docks and the entire arrival-raft approach. It does not replace a landmark, move streets or remove other buildings. The new site is marked on both maps.

The reference is interpreted as a 28 × 20 m tower with an attached 14 m-wide, four-storey wing. The tower contains 18 storeys at 3.6 m floor spacing plus the accessible roof. Ground floor is at 1.35 m in the flooded world, with a foundation extending below water and a concrete approach ramp. A broad stair landing gives access to each level; short two-flight stairs continuously connect every floor. Podium floors join the tower laterally.

Rendered geometry includes exposed steel columns and beams, concrete slabs with openings, actual empty window bays, fractured concrete wall holes, service stacks, damaged office partitions, desks, equipment, rubble, vegetation, bent rebar and 144 dangling cable runs. Existing aged-concrete color/normal/roughness/AO maps are reused, alongside shared steel/glass/fabric materials. Geometry is batched by material. Interior details are visible only near the player and nearby storeys; structural floors and facades remain visible at long distance. Close shadows scale by graphics preset. No additional light or reflection pass is introduced.

Collision uses a separate static triangle index. Stair tread visuals have continuous inclined collision surfaces. Grounded movement follows those inclines; low foot contacts are treated as stair contacts only for this building. Structural wall and ceiling collisions remain active. Shooting uses actual ruin geometry, so missing walls are not invisible bullet barriers. Existing camera collision uses the same static index. Other landmarks retain their prior collision policy.

This is a procedural architectural interpretation, not a photogrammetric or exact reconstruction of the supplied image. The reference has no dimensions; the model's floor count and real-world sizes are implementation choices. GPU visual inspection, material appearance and actual FPS have not been measured here. The 60 FPS target is not a verified guarantee.

Validation: deterministic city placement; finite geometry; actual movement up and down every stair/landing at 30/60/144 Hz; clear floor surfaces; waterline entry; corridor and podium traversal; roof jump/parachute; facade grab and camera obstruction. Existing jump-release, traversal and landmark-shell regressions are also checked.
