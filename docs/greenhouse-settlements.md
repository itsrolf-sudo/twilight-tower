Greenhouse settlements update

Preserves deterministic greenhouse locations by calculating the previous camp reservations without rendering the old camps. The live camp plan now searches exclusively beside those greenhouses, places one tent, one can and two chairs as one group, and skips roofs without complete safe clearance. Protects footprint margins, center traversal corridors, equipment, ammo and greenhouse door approaches. Chair/fire distance ~2.3m, tent/fire 4.2m.

City fixture: 2,228 existing greenhouse placements; 1,367 suitable complete settlements; 861 skipped. Actual game counts may differ due to landmark and bridge exclusions. No camps are created without a greenhouse. Visibility is gated by the associated greenhouse; fire uses only cans submitted to rendering.

Near greenhouse detail: gutters, downpipes, rain barrels, roof vents, clamps/fasteners, hanging containers and entry hardware. Cans gain inner shell thickness, chairs gain hinge fittings. Flame height reduced to 1.1m and starts within the can. Shared material/instance batches and two-light fire budget retained.

Tests: complete groups, adjacency, clearances, finite LOD geometry, doorway access, chair impact physics and GLSL reserved-name regression. No live WebGL2 visual/FPS verification available. No new glass destruction, true refraction, heat-distortion pass or multiplayer replication implemented. Procedural detail is not a verified photorealistic AAA asset.
