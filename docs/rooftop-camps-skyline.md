# Rooftop camps and harbor skyline

## Camps

Deterministic camps select 78% of eligible procedural roofs after checking edge aprons, cross-roof walking lanes, full-height roof equipment, delayed fallback props, and rooftop ammo. Landmark roofs and bridge-anchor buildings are excluded rather than risk obstructing their bespoke access geometry. Unsupported sites are rejected. City-footprint fixture: 5,797 eligible roofs, 4,525 selected, 10,101 props before landmark/bridge exclusions applied by the real game. This fixture is not a claim that every runtime roof has been visually inspected.

Shared near/coarse meshes provide corrugated open steel bins with rims/handles and charred contents, domed tents with parted entrances/poles/guys, and folding-frame fabric chairs. Instanced material shaders add grain, soot/rust variation and small fabric motion. Caps are 72/128/192 visible props for Performance/Default/Max. LOD hysteresis is 80–110 m; chairs fade out by 180 m, other props by 260/480 m. No prop shadow maps are added.

Up to 10/28/48 fires use crossed shader flames, three billboard smoke puffs and six sparks each. Two non-shadowing nearby point-light slots provide flickering warm illumination (disabled intensity in Performance). Tipped or submerged bins stop emitting flames. All particles are fixed-capacity and recycled mathematically. Smoke is an approximation; no fluid simulation or scene-refraction heat distortion pass was added.

Interaction is integrated into player collision and existing projectile hit ordering. Lightweight box-body physics uses directional linear/angular impulses, gravity, contact restitution, friction, object separation and sleep, with 1/120 s substeps and 24 active-body cap. Larger tent impacts progressively collapse the supporting shape; vertex displacement provides wind/impact cloth motion. States remain in memory through streaming and player resets. This is simplified proxy physics, not a full rigid-body engine or full cloth solver, and is not persisted after a browser reload. Collider circles are conservative; physical geometry is not per-triangle.

## Harbor skyline and traffic

WTC remains at its existing geographic coordinates, roughly 1.8 km from arrival spawn. Landmark geometry bounds are computed explicitly; retained landmark hierarchies update their LODs before rendering. No building is moved, rescaled or exempted from normal physical occlusion. CPU checks confirm the WTC crown is in the initial camera frame, the medium LOD is active and the 541.3 m mast remains within its bounds. Raw footprint ray checks show clear lines toward the 417 m crown and 500 m mast from spawn.

Traffic selects southern corridors as well as northern routes while retaining 48 lanes and the existing per-tier vehicle caps. Range increases to 4.5/6.5/8.5 km. Beyond 2.3 km body meshes are replaced by one pooled, depth-tested navigation-light point draw; meshes fade from 1.95–2.3 km and lights blend in from .5–.9 km. Distant points track the same continuous poses and use a small pixel footprint to avoid subpixel disappearance. No per-shuttle lights or physics are added. Tests see persistent traffic in the spawn frustum throughout two simulated minutes in all presets.

## Verification limits

Tests cover deterministic placement, equipment/ammo/path clearance, model finiteness, directional tipping and settling across render timesteps, tent collapse, projectile integration, rendering capacities, skyline frustum/bounds, patrol/raft behavior, and existing shuttle route/spacing checks. JavaScript syntax and diff checks pass. Preview WebGL2 is unavailable, so actual shader execution, photorealistic visual acceptance, sound quality and GPU FPS/no-regression benchmarks remain unverified. This update targets 60 FPS through bounded work; it does not certify 60 FPS or AAA photorealism. The existing local single-player implementation has no authoritative multiplayer synchronization to extend.
