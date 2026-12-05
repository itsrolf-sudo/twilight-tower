# Flying shuttle traffic

Replaces the former three-box hovercars; no old traffic meshes are instantiated.
Reference-led model: rounded white cabin shell, panoramic glazing, physical seats,
window pillars and handles, roof panel, underbody pods, cyan LEDs, red tails,
and directional amber indicators. Three length variants share geometry.

Forty-eight lanes in paired corridors are planned from occupied city sectors, using closed
Catmull-Rom curves and cached arc-length samples. Building bounds determine minimum
altitude, including rooftop clearance. Vertical bands reserve space between routes;
opposite directions use separate levels. Headway is fixed per lane. All vehicles
change lateral lanes gradually, and speed varies smoothly by 3 percent. Vertical
route undulation is small, not a landing or boarding simulation.

Performance / Default / Max: up to 288 / 864 / 1,440 active shuttles; 48-lane allocation yields 288 / 864 / 1,440. Full cabins capped at 12 / 28 / 48. Geometry is
11,136 / 1,152 / 480 triangles per LOD, instanced by material, no dynamic lights
or shadows. Camera frustum and distance culling; distant silhouettes retain LEDs.
Analytic movement runs each frame to avoid low-rate animation jitter. No physics
bodies, pathfinding jobs, new downloaded assets, or per-vehicle scene objects.

Nearby lower shuttles can contribute one/two underbody water reflections in Default/
Max using the existing four-source budget. Glass-building reflection probes remain
static; they do not capture moving shuttles. This is an optimized approximation,
not full-scene dynamic reflection or ray-traced lighting.

Tests cover real footprint clearance, vehicle spacing, arc-length motion, lane-cycle
continuity, finite geometry, culling and tier budgets. Browser lacks WebGL 2: shader
GPU compilation, reference likeness, transparent-glass sorting, LOD transitions,
and before/after FPS are not visually or empirically verified. No 60 FPS guarantee.

Density update: doubled tier budgets; lowered the base lane height by 12 metres where clearance permits while retaining
more than 20 metres of tested clearance over building tops on the source footprint dataset.
Near-detail caps and draw-call structure are unchanged. Performance not GPU-benchmarked.
Explicit bridge bounds also raise intersecting corridors above elevated spans, including
spans whose supporting building footprints do not intersect the lane.

Northern expansion: retain the fourteen original corridors and add ten occupied
northern sectors. Reserve separate altitudes only when corridor envelopes overlap,
so distant routes no longer push northern traffic unnecessarily high.
