# Cinematic rendering update

Real-time changes: warmer directional light, violet-blue hemisphere fill, recalibrated ACES exposure, coordinated sky/PMREM palette and distance haze. Water gains crossing normal scales and a broader sunset highlight while retaining the existing displacement and buoyancy function. Facades retain their parallax rooms with less uniform occupancy, varied color temperature and less mirror-like roughness. Dock metal gains wet/corroded roughness variation; character texture materials are calibrated without changing mesh, rig or animation.

The existing timber dock geometry stays intact. This is not a replacement of it with the reference's metal platform. Existing glow sprites, contact shadows and material AO remain; no extra full-screen bloom, SSAO, ray tracing or volumetric pass is added.

## Render work, before and after (code-level, not measured FPS)

| Work | Previous High | Performance | Default | Max |
|---|---|---|---|---|
| Reflection scene | Full gameplay scene every fourth frame | Analytic sky | Cached city proxies | Cached city proxies |
| Reflection target | 512 × 288 planar | None updated | Two 128² cubemaps | Two 256² cubemaps |
| Reflection refresh | Continuous | None | After 300 m travel | After 300 m travel |
| Refresh budget | One full-scene render | Zero | One proxy face/frame for six frames | Same |
| Shadow map | 2048² | Contact fallback | 1536² | 2048² |
| Maximum pixel ratio | 1.6 | 1 | 1.6 | 2 |
| Cloud octaves | 4 | 2 | 3 | 4 |

The proxy scene has one instanced building draw (at most 2,048 boxes) and one sky draw. Its cubemap uses double buffering, so incomplete face updates never reach the water. Proxies approximate nearby building massing and window illumination, not exact facades, vehicles or moving characters. Water physics, collision data, city geometry and player controls are unchanged. H toggles the HUD; Escape still opens the menu.

## Validation and limitations

All existing automated regressions passed, plus tests for double-buffered reflection scheduling, no repeated reflection renders while stationary, quality scaling, renderer-state restoration, finite material geometry, and unchanged wave physics. Syntax and whitespace checks pass.

The cloud preview displays WEBGL 2 REQUIRED. Consequently shader compilation on a GPU, visual comparisons, FPS, 1% lows, GPU frame times and device-specific before/after measurements remain unverified. No 60 FPS or screenshot-match claim is made.

For hardware validation, open the game with ?debug and compare the same route from spawn, through dense Midtown, across the water and during combat for each preset. The diagnostics report preset, FPS, 1% low, p99 frame time, CPU submission, draw calls, triangles, resources and heap where available. GPU timing remains unavailable. Warm assets first; record at least 60 seconds per route. Check cube refreshes during fast travel and the H-key HUD toggle.

This codebase is a fixed-dusk, single-player flooded-city prototype. It has no live multiplayer, police pursuits, helicopter system or dynamic day/night/weather controller to validate; those systems were not invented or rebuilt for this rendering change.
