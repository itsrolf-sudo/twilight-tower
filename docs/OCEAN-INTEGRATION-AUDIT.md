# Ocean integration audit — 13 November 2026

## Delivery status

This is the compatibility and measurement stage, **not completion of the requested AAA ocean replacement**. The supplied brief requires target-device GPU validation before accepting expensive effects. The preview browser could not create WebGL2 and displayed “WEBGL 2 REQUIRED”. No FPS, GPU budget, visual comparison, or M3 Max performance result is available. No FFT/SSR pipeline has been enabled or claimed as complete.

## Existing architecture

- `game.js` creates `THREE.WebGLRenderer`; the vendored game uses GLSL ShaderMaterial throughout. A WebGPU renderer substitution would affect unrelated materials and is not a safe drop-in dependency.
- `world.js` previously duplicated three analytic wave coefficients in JS and GLSL. Near ocean: RingGeometry with 128 angular and 120 radial segments, radius 450 m. Far ring: 128 × 10 segments, radius 20 km.
- The mesh follows the player; displacement is evaluated in world coordinates. Rendered height fades between 100 and 400 m from the camera. Physics does not fade. This distant render/physics mismatch remains documented; changing it needs visual validation and a proper distance-aware sampling policy.
- `city-reflection-probe.js` already renders a separate simplified scene with city footprints, landmark proxies, sky and police boats. It does **not** render the complete gameplay world twice. Capture sizes: 128/192/256; Performance disables the capture. Camera movement updates the capture each frame; stationary views reuse it for up to 1/15 s. Matrix and capture are updated together to avoid stale-view parallax.
- There is no reusable main-scene depth/color target or SSR pipeline. Adding SSR requires additional buffers and bandwidth; it is not free.
- The water fragment already has Fresnel, mip-filtered reflections, ripple normals, a distant haze term and finite neon-emitter reflections. The sun highlight is a power lobe, not GGX. Deep color is a fixed value, not depth-based Beer–Lambert absorption. Crest foam is instantaneous, not persistent Jacobian foam.
- `buoyancy.js` uses four hull samples and a damped suspension at 120 Hz substeps. The raft has its own wave sampling and moving-platform support. Swimmers, ammo, cargo, cones, police boats, ragdolls and splash particles depend on the exported `wave` signature.
- Existing pooled wakes, splash particles and swimming ripples remain intact.
- Camera controls normally prevent submersion. Underwater mode needs an explicit camera/waterline integration decision rather than an unrelated forced camera change.
- Existing diagnostics explicitly report single-player/no network backend; this stage does not add multiplayer.

## Implemented in this stage

1. `dist/ocean-waves.js`: one shared coefficient source; allocation-free height sampler; analytic normal and vertical-velocity sampler with reusable output; GLSL generated from the same coefficients. Existing wave heights, phases and speed are preserved.
2. `dist/world.js`: use that shared wave implementation instead of maintaining independent render coefficients. Existing mesh counts, material count, quality settings, water color and reflections are preserved.
3. `dist/gpu-timing.js`: debug-only asynchronous WebGL2 timer queries. Bounded queue of 12 queries; sparse sampling; no synchronous result waits; disjoint samples discarded; query disposal; nested queries prevented.
4. `dist/game.js`, `dist/city-reflection-probe.js`: separate near-ocean, far-ocean, reflection and main-scene timing scopes. Whole-scene and ocean-only captures alternate to avoid nested queries. Timing is inactive without `?debug`.
5. `dist/frame-monitor.js`: report timing support, GPU scope measurements/sample counts, and existing FPS/1% low/p99/draw/geometry metrics.
6. Tests and reproducible CPU sampler benchmark.

No new textures, render targets, render passes, geometry or runtime dependencies were added. Outside debug mode, no GPU timer extension is requested and no timer queries are created.

## Measurements and verification

| Measurement | Before | After | Scope |
|---|---:|---:|---|
| Median time, 200,000 height samples | 27.275 ms | 22.480 ms | Node CPU microbenchmark, 15 alternating runs after warm-up |
| Generated shader coefficient/CPU parity | Duplicated coefficients | Max error 2.274e-13 | JS arithmetic verification at 10,000 world positions/times; not GPU execution |
| Added production render passes | 0 | 0 | Source inspection |
| Actual FPS / 1% low / GPU frame time | Unavailable | Unavailable | Preview cannot create WebGL2 |

The CPU microbenchmark is **not an FPS improvement claim**. It excludes rendering, AI and the rest of gameplay. Run `node tests/ocean-benchmark.mjs` to reproduce on another machine.

Passed: exact legacy height compatibility; finite-difference checks of analytic normals; reusable sampling output; timer availability handling, pending-result behavior, bounded queue, disjoint rejection and disposal; water projection; moving-camera reflection cadence and renderer restoration; reflection warm-up/scheduling; complete raft journey and moving deck tests at 30/60/144 Hz. Syntax checks and diff checks passed. Browser shader compilation, visual QA and GPU timings are not verified.

## Remaining implementation gates

- Three-band JONSWAP/Tessendorf GPU FFT (128/256), displacement, normals and horizontal choppiness: not implemented. First validate float/half-float render-target support, framebuffer completeness and a prototype against this baseline. A WebGL2 ping-pong FFT may need dozens of fullscreen simulation passes; it must fit the measured budget before deployment.
- CPU/physics matching for spectral waves: retain the wave API, use deterministic shared coefficients or a lag-bounded asynchronous sampling solution; never block on GPU readback.
- Persistent Jacobian foam, obstacle masks/sheltering, underwater rendering, GGX/absorption/refraction and SSR: not implemented in this stage. Validate independently; keep existing effects until replacements pass.
- FFT preset resolution, temporal update frequency, resource lifetime and capability fallback must be verified on actual Apple Silicon plus lower-end hardware.
- No 60 FPS guarantee or “AAA-complete” claim is made.

## Target-device measurement procedure

Open the game with `?debug`, choose a graphics preset and record the current internal pixel ratio (the existing monitor can adapt it). Compare the same viewport, preset, pixel ratio and camera path. Warm up assets first; record the intro separately for loading stalls. Capture at least 60 seconds for the raft approach, jet-ski motion, rooftop view and rapid camera movement. `window.gamePerformance.report()` exposes FPS, 1% low, p99, CPU submission, GPU scope sample counts/times, draw calls and memory counts. Missing GPU extension support is reported as unavailable, never zero. Main-scene timing includes the ocean; do not add it to ocean timings. Reflection timing is separate. Timer means/maxima are session aggregates, so reload before a new comparison. A zero sample count is not a valid benchmark.

## Technical references

Reviewed repository descriptions and license listings: https://github.com/owenyuwono/poseidon and https://github.com/reed-soul/SeedOcean. Both list MIT licenses and describe WebGPU-first FFT implementations; SeedOcean also describes a WebGL2 fallback. No source from either project was copied or installed. Any future reuse should retain the exact source revision and license notice and audit its renderer/version compatibility.
