# Rendering and reliability audit

## Fixed
- Render-loop crash after Liberty banner shader compilation: the shared animation loop dereferenced missing `billboardTime`. Materials now update only time uniforms they actually expose. Regression test covers both banner and billboard shaders, empty uniforms and uncompiled materials.
- Duplicate per-frame updates for shared animated materials: use a Set.
- Original landmark geometry was retained after batching: release source geometries after merging.
- Added gradual resolution scaling after sustained frame pressure, keeping world detail, lighting and effects. Resolution decreases only every six seconds, with recovery headroom.
- Added `?debug=1` overlay and `window.gamePerformance.report()` with rolling FPS, slowest-1% FPS, p99 frame time, CPU submission time, all-pass draw/triangle counts, texture/geometry counts, available JS heap and resolution. GPU timing is explicitly unavailable, not substituted with CPU time.

## Audited constraints
- Static distribution approximately 42 MB; player 10,199,740 bytes and jet ski 10,894,370 bytes. Their Meshopt models each still contain about 500,000 triangles. Compression reduces download size, not rendered triangle count.
- Water reflection 512×288 every fourth frame; nearby decorative details and duplicate shadow updates excluded.
- 297 city sectors; detail created one sector at a time, hidden by range and disposed beyond range. A synchronous detail build can still cause a frame spike.
- Startup shader prewarming already enabled. New streamed materials may still compile later.
- Traversal uses substeps of at most 1/120 second; full-engine interpolation and broad-phase collision improvements remain future work.
- Single player only. There is no multiplayer server or synchronization overhead to benchmark.

## Validation and limits
All six automated suites pass: map, material clocks, parachute, reload, traversal and world. Import targets and model manifests passed integrity checks in the prior audit. The available browser reports WEBGL 2 REQUIRED; in-game rendering and GPU profiling cannot run here. No measured before/after FPS, cross-browser pass, or stable 60 FPS claim is made.

For hardware validation, use identical resolution/quality and 60-second routes after warm-up: dock, Times Square, jet ski travel, combat, rooftops and parachuting. Capture overlay metrics for each. Remaining high-priority work: GPU timer queries, model LOD, measured chunk-build scheduling, KTX2 encoding and full multiplayer infrastructure. The previously interrupted compression update is not in this release.
