# Playable water and rendering upgrade

This update modifies the existing playable renderer. It preserves Manhattan footprints, building replacements, collision/navigation data, imported characters, animation rigs, combat, fast travel, watercraft routes, audio, and the original asset library. It is not a replacement scene or a cinematic-only implementation.

## Architecture audit and resulting changes

| System | Before this update | Current implementation |
| --- | --- | --- |
| Water displacement | Three vertical sine bands | Six dispersive Gerstner bands with horizontal displacement, derivative normals, and an inverse surface query shared by buoyancy and wake rendering |
| Near water geometry | One radial mesh | Cached Performance / Default / AAA meshes; vertices concentrated near the camera, with distant wave detail faded out |
| Water material | Dark water, procedural ripples, planar reflection and solar highlights | Water IOR 1.333 Fresnel, roughness filtering, bank eddies/foam, optional depth-based refraction and RGB Beer–Lambert absorption; underwater attenuation and total internal reflection |
| Shore interaction | Wake stamps and entry ripples | Existing effects retained, plus a nearby cached facade/dock distance field for eddies and intersection foam; this field is not bathymetry or a fluid solver |
| City reflection | Current-view planar capture of simplified city, landmarks, boats and nearby docks | Same single capture, powered-window cells aligned to the city grid, controllable resolution, and measured adaptive resolution |
| Wet surfaces | Existing PBR textures and local reflection systems | Additional world-space waterline moisture, algae, roughness variation and subtle water-light modulation; player clothing wets while swimming and dries gradually |
| Post processing | Direct normal play; autofocus/DOF while aiming | Direct fallback retained; optional depth-water composite reuses the existing offscreen pipeline and adds spatial AA, conservative depth contact AO, selective highlights and bounded exposure adaptation |
| Profiling | Optional GPU diagnostics | Bounded asynchronous GPU measurements used for automatic effect gating, plus preset-specific active-gameplay frame reports |

The existing PMREM environment lighting, baked diffuse bounce, procedural sunset/clouds, soft stabilized sun shadow, contact shadows, shafts, fog, instancing, chunk LODs, imported model compression and asset streaming are reused.

## Render order and resource budget

The optional depth path renders the city **once**, with water, wakes and marine mist excluded. A fullscreen copy transfers that opaque color/depth into a separate target. Water then samples the first target while writing to the second; live wakes, spray, entry ripples and marine mist draw afterward in the same water pass. There is no texture feedback and no second full-city render for refraction. Existing optimized planar reflection capture remains separate.

Both HDR/depth targets are capped to 2,073,600 pixels each, including on high-DPI displays. This is approximately 47.5 MiB for two RGBA16F + 32-bit depth targets at the cap, excluding driver overhead and existing resources. Multisample attachments are disabled on this path. Targets are reused, resized through Three.js disposal, and explicitly disposed on teardown. The tiny autofocus and exposure histories are independent. Renderer state, source visibility, effect parentage and scene order are restored on success or failure.

The `Auto` mode requires floating-point render targets and asynchronous GPU timer support. It waits for at least four GPU samples and 180 qualifying gameplay frames with less than 10 ms measured combined scene/reflection/local-shadow GPU cost and frame intervals below 18.5 ms. It drops the extra pass on a large stall, GPU cost above 17 ms, or eight frames above the softer budget, then waits 12 seconds before reconsidering. Unsupported devices retain direct rendering. These are conservative controls, not a guarantee of 60 FPS.

| Preset | Near water segments (angular × radial) | Default reflection capture | Sun map | Depth/film pass |
| --- | --- | --- | --- | --- |
| Performance | 96 × 80 | 128², local silhouettes/objects and sky fallback | Existing 512² | Disabled |
| Default | 128 × 120 | 192² planar | Existing 2048² | Measured Auto |
| AAA / Ultra | 192 × 180 | 384² planar | Existing 4096² | Measured Auto |

Automatic reflection resolution changes at most once every six seconds, using measured capture cost and the preset ceiling. A stationary camera can reuse captures at 15 Hz; a moving or zooming camera gets the current projection. There is no stale-camera reprojection or temporal blending. Manual resolution overrides are available for profiling.

## Controls and local development

Open **Pause → Rendering controls** to change wave amplitude, wind direction, roughness, absorption, foam, sunlight, atmospheric density, exposure and reflection size. `Depth water & film pass` offers Auto, On, and Off. Performance mode always bypasses it. Values are clamped, shared CPU/GPU wave uniforms update together, and Reset restores the defaults. Settings last for the current page session.

`Download performance report` exports the last measured gameplay preset, recent frame statistics, 1% low, p99 time, CPU submission time, GPU timings when supported, draw/triangle counts, resource counts and settings. Paused frames are excluded; switching quality clears prior preset samples. Reports are local JSON downloads. Add `?debug=1` to show the live diagnostic overlay.

Serve the existing static output without a compilation step:

```sh
python3 -m http.server 8080 --directory dist
```

Open `http://localhost:8080`. All new modules use the vendored Three.js version; no new runtime dependency, remote API, credential, or asset download is introduced. Production packaging uses the same `dist/` files and `.openai/hosting.json`.

## Validation evidence

- Node tests pass for Gerstner inversion, derivative normals, bounded settings, shared uniforms, material-hook preservation, wet/dry/pause behavior, shore-field generation, hydrodynamic drag, and GPU budget gating.
- The analytic CPU forward/inverse surface checks across amplitude and wind settings measured maximum height error **1.88 × 10⁻⁷ m** and normal error **2.78 × 10⁻⁷**. These test the analytic functions, not GPU float precision or triangle interpolation.
- Render-path tests verify one city draw, no render-target feedback, the HDR pixel cap, current water LOD, foam ordering, and state restoration after an injected rendering failure.
- Existing tests pass for raft motion/camera, swimming, fast travel, fishing-boat route/buoyancy/pause, local-dock and harbor reflections, moving reflection projection, reflection scheduling, and the LES historic building pair.
- Thirteen exported GLSL vertex/fragment pairs compile and link with offline Mesa OpenGL. This covers water, shared waves, wakes, mist, post-processing, wet materials and reflection-window hooks. It is not a browser WebGL compatibility or visual test.
- CPU sampler microbenchmark: 200,000 queries, median of 15 warmed runs on this container: legacy three-sine sampler **24.21 ms**; new inverse Gerstner height query **237.93 ms**, or about **1.19 μs/query**. The new query is more expensive. This is not a frame-rate benchmark; no CPU or GPU FPS improvement is claimed.

Useful regression commands:

```sh
node tests/gerstner-ocean.test.mjs
node tests/ocean-foundation.test.mjs
node tests/render-settings-materials.test.mjs
node tests/depth-water-pass.test.mjs
node tests/lens-focus.test.mjs
node tests/fishing-boat.test.mjs
node tests/arrival-raft.test.mjs
node tests/raft-camera.test.mjs
node tests/swimming.test.mjs
node tests/fast-travel.test.mjs
node tests/reflection-cadence.test.mjs
node tests/reflection-scheduling.test.mjs
node tests/ocean-benchmark.mjs
```

## Explicit limits and remaining visual validation

There is no usable browser renderer in this managed execution environment. Identical-camera before/after gameplay screenshots, per-preset device FPS/GPU measurements, live camera-turn/underwater artifact checks and an extended-session memory soak **have not been performed**. No claim of photograph-level fidelity, verified 60 FPS or a complete AAA renderer is made.

This update does not add SSR, cascaded shadow maps, TAA/motion blur, a full GI/fluid solver, new skin/hair assets, or a KTX2/Basis asset migration. Existing stabilized sun/contact shadows, planar/environment reflections and compressed WebP/Meshopt assets remain. Adding another large shadow or screen-space pipeline by default without actual device profiling would conflict with the requested frame budget. The depth AO and spatial AA are bounded approximations, not full SSAO/SMAA/TAA implementations. Distant reflection proxies remain simplified.

The repository is a single-player game and has no multiplayer server to validate. Network play has neither been removed nor newly implemented.

For device verification, use each preset at the same resolution and camera position at the LES spawn, then test walking, rooftop traversal, boat/jet-ski turns, swimming/water entry, rapid look changes and distant Manhattan views. Export a report after at least 30 seconds in each preset and compare both Auto and forced depth modes. Check the resource counts after repeated fast travel and quality changes before treating a target-device performance result as verified.
