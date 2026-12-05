# Ordinary-building destruction update

The existing ordinary building generator now assigns stable light/moderate/severe/catastrophic damage profiles (35/40/20/5 targets). Landmark generation, landmark shaders, source footprints, height, roof levels, bridge attachments, sky and water simulation are unchanged.

## Implemented

- Angular broken-glass boundaries and branching fractures replace circular damage patterns in the ordinary-building shader. Recessed room shading remains behind missing panes. Near-window shards have thickness and varied attachment positions; bent frame pieces use the existing instance buckets.
- Height-dependent lower-floor damage, boarding and rare upper-floor occupancy remain. Added filtered aggregate grain, soot and runoff variation. No new texture downloads or lights.
- Convex, sufficiently large, non-bridge buildings receive actual recessed facade collapses. Ragged perimeter reveals, back walls, exposed concrete slabs and retained piers are closed surfaces rather than alpha-cut holes. Nearby reinforcement, debris, pipes and abandoned furnishings reuse existing instanced material buckets.
- Collision proxies are generated from the same changed geometry and spatially indexed. No original facade collision is left across the recessed openings. Rooftops and corner climbing strips remain intact.
- Fine detail uses existing quality-dependent chunk streaming and the shared 2,000/6,000-instance relief budget. Structural damage remains present in distant geometry, avoiding intact/damaged LOD switches.
- Reflection-only ruin geometry is prepared during city loading. Cached cubemap updates add at most one batched mesh, 96 nearby buildings and 24,000 triangles. Existing six-face scheduling and >300m refresh interval remain; no full-scene reflection pass.

## Validation and limits

CPU fixture: 5,768 cleaned footprints before landmark exclusions and bridge assignment. Distribution: 2,016 light, 2,265 moderate, 1,183 severe, 304 catastrophic. 1,057 sections safely support structural cavities. The simplified fixture has 147,886 original shell triangles versus 235,850 updated, with 57.4 MiB of visual vertex attributes. Actual neighborhood tiers and landmark exclusions alter those totals. These are geometry counts, **not a GPU benchmark**.

Validated finite attributes, roof/footprint preservation, cavity ray intersections, rooftop grounding, reflection limits, landmark materials/collision tests, traversal, raft arrival, and unchanged greenhouse/camp placement fixture (2,228 greenhouses; 1,367 camps).

The existing `lower-blackout` test had a stale shader identifier from the prior landmark shader-scope fix; its expectation now matches `landmarkRuinAperture`. No landmark shader was changed in this update.

Full WebGL visual review and before/after FPS measurements remain unavailable in this preview because WebGL2 cannot initialize. A supported GPU is required to assess visual fidelity, frame-time regression and all graphics tiers.

To preserve all existing roofs and gameplay routes, this implementation does **not** remove complete upper stories or collapse whole buildings. Catastrophic profiles receive wider, taller structural facade damage where safe; complex footprints and bridge anchors retain their structure. Glass uses bounded opaque/specular shard rendering plus room-depth shading, not layered refraction or simulated hanging fragments. No new networked destruction or real-time collapse simulation was added.
