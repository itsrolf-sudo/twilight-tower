# Twilight Tower II: The Croton Run
Playable Three.js single-player vertical slice. Serve `dist/` with any static HTTP server.

For the current water/rendering changes, quality controls, measured validation and limitations, see [the playable rendering upgrade](docs/water-rendering-upgrade.md). The chronological implementation notes below include earlier states that later updates supersede.

## Run locally

Requires Python 3 and a modern browser with WebGL 2 and hardware acceleration.

```sh
git clone https://github.com/itsrolf-sudo/twilight-tower.git
cd twilight-tower
python3 -m http.server 3000 --directory dist
```

Open http://localhost:3000. Do not open index.html directly from disk. The production output is already in `dist/`: deploy that directory to any static HTTP host. There is no dependency installation or compilation step for running the game; Three.js and runtime libraries are bundled in `dist/vendor/`. Asset preparation scripts are optional development tools and may need their own Python or Node packages.

Run individual regression checks with Node.js 22 or newer, for example `node tests/les-paint-shops.test.mjs`. Some historical tests describe superseded implementations; they are retained for reference and are not a verified all-green suite. This game is single-player; it does not include a multiplayer server.

Exported from source revision `bb1b068f7681e7e7b3cf7a6ccd855e35705145ab`. Hosting-specific metadata and Git credentials are excluded. Assets are included as ordinary Git files (largest file approximately 23 MiB); Git LFS is not required to clone or run this snapshot.

## Controls
WASD walk/swim or steer/throttle; Shift sprint/boost; mouse look; click fire; R reload; E interact (board, leave, collect, extract); M map; Escape pause. Desktop mouse and keyboard required.

## Mission
Board either watercraft near the starting dock. Retrieve three canisters along the central canal (gold map markers), fight or evade drones, return to the green extraction marker, and press E. Death resets the run. Completed-run credits are saved in browser localStorage.

## Implementation
- `world.js`: procedural architecture, landmarks inspired by faction references, docks, characters, vehicles, shared wave function and water shader.
- `game.js`: fixed bounded frame updates, movement/collision, sampled watercraft motion, drone AI, shooting, mission, UI, reflection pass and audio.
- `style.css`, `index.html`: interface.

## Current limitations
This is an early single-player prototype, not the complete master brief. No dedicated multiplayer server, server-authoritative persistence, Rapier, geographic datasets, imported photorealistic models, full tower capture, full narrative or advanced animation. The district is compressed and fictional; it is not an accurate reconstruction of Manhattan. Physics use simplified buoyancy-following, acceleration and collision logic rather than rigid-body hydrodynamics. Reflections are approximate and can show artifacts. GPU frame rates depend on hardware. Low graphics disables reflections and shadows.

## Assets
Three.js 0.170.0 (MIT), vendored from jsDelivr; license in dist/vendor/LICENSE. User-provided concept image is used on the title screen. All in-world geometry, materials, texture generation and synthesized sounds are procedural. Orbitron Medium and ExtraBold are bundled locally under SIL Open Font License (dist/fonts/OFL-Orbitron.txt). UI typography and neon palette follow the user’s WRECKHOUR reference; body data uses system monospace.

## Imported player and jet ski update
User-supplied Player-character.glb (six meshes, 52-joint rig, HumanWalking and HumanDying clips) and jetski.glb replace the procedural player and both starter watercraft. Original material maps, skin weights, geometry, and animation data are preserved byte-for-byte across manifest-ordered binary chunks, reassembled before GLTFLoader parses them. Assets total approximately 74 MB, with download progress and retry handling before gameplay.

Player animation blends a held walking pose with the authored walk cycle, removes horizontal hip root motion, and uses HumanDying on defeat. Riding uses two-bone IK for knees, feet, elbows and hands, hip alignment to the saddle, and the boat's pitch and roll. The upload has no dedicated idle, swim, seated or run clips; idle/swim hold a pose and sprint adjusts walking playback rate.

Watercraft effects use bounded instance/particle pools for expanding foam and ballistic spray. Synthesized Web Audio engine harmonics and water noise follow speed and mute/pause state; these are not recorded engine samples. The minimap uses a detailed cached rooftop atlas from actual game footprints with live position markers and a circular compass frame.

## Lossless model optimization
Player: 43,807,540 → 16,705,080 bytes. Jet ski: 30,159,976 → 16,463,432 bytes. Meshopt compression uses no quantization transform or lossy filters. Exact-vertex welding, deduplication and GPU-oriented index reordering preserve triangle geometry and attributes. WebP texture encoding is lossless at original resolution; decoded pixel hashes verified. Both models retain 500,000 triangles each; GPU frame-rate gains are not measured. Bundled Meshopt decoder is MIT licensed. Background WebP quality 90 preserves 1679×937 resolution and reduces 3,407,420 → 361,832 bytes. This update supersedes the earlier byte-for-byte source-GLB storage description.

## Camera and dismount controls
Camera follows at 3.1m on foot and 5m on the jet ski, with short-angle steering follow, mouse orbit/recenter, building avoidance, and water clearance. W/S move forward/back; A/D turn on foot and steer on water; mouse adjusts look; Space jumps; E dismounts with a short ballistic hop. Moving in water plays the supplied walk cycle. Jump pose is procedural because no swim/jump animation clips were supplied.

## Model compression and city/control update
- Player download: 16,705,080 → 10,199,740 bytes; jet ski: 16,463,432 → 10,894,370 bytes. Content-hashed, gzip-packed Meshopt GLBs; models download concurrently.
- Preserve every triangle and exact texture payload. Vertex quantization is **near-lossless**, not mathematically lossless. Measured maximum world-space error over five walking samples: player 0.04763 mm; jet ski 0.04206 mm. Original 52-bone rig and animation clips retained. Combined vertex attributes fall from 48,156,624 to 29,608,656 bytes. No claim of measured FPS improvement.
- City shells use cleaned NYC footprint edges, construction-era/neighborhood facade profiles, nondegenerate roof UVs, one shared window grid and aligned physical trim. Shared sky lighting supplies glass/metal reflections. Landmarks and faction props are original approximations, not scans or exact architectural reconstructions.
- C toggles cursor aiming. Right mouse gives precision aiming in mouse-look mode and rotates the view in cursor mode. Sensitivity is configurable. Shift runs on docks and moves faster through water. Two-handed firing pose, recoil and muzzle flash are procedural overlays on the supplied walking rig.
- Bullet impacts resolve the nearest city wall/roof, existing dock, drone or wave surface. Water impacts use pooled droplets and fading wave-aligned rings.
- Four faction towers, map profiles, waypoints, dock props, uniform/weapon displays, pilotable faction boats, decorative patrol drones and ambient signatures are included. The faction stat bonuses, hacking/production systems, raids and multiplayer are **not implemented**; dossier copy labels the bonuses accordingly.
- Validation: Three.js asset parsing, rig/IK, geometry error, map bounds, facade grids, neighborhood selection, ray/wave intersections, faction scene construction and JavaScript syntax checked. Cloud preview reports WebGL 2 unavailable, so final GPU rendering, aiming feel and FPS are not verified here.

## Environment and traversal update

- F grabs/releases a nearby structural wall. W/S climb, A/D traverse; approaching a supported roof edge while climbing up triggers a mantle. Space jumps, Shift runs, Ctrl crouches. P deploys during descent with at least 8m ground clearance and room for the canopy. Low-clearance deployment is rejected. Hard falls can cause damage.
- Ordinary roofs use the actual footprint/roof datum. Landmark structural faces are captured from the model for collision, roof support and camera clearance. Wall-climbing and parachuting are procedural prototypes, not authored motion-capture systems. Decorative pipes/fire escapes do not yet have independent traversal paths. Network traversal is absent.
- Touch devices get direction, jump, climb, chute, crouch, run, use and fire controls plus drag-to-look. Usability on devices needs QA.
- Environment templates are instanced by chunk with three detail levels, deterministic placement, wave sampling, rooftop equipment keep-out proxies and conservative large water-obstacle collision. Minor floating clutter remains decorative.
- Drone navigation lights are brighter with double-flash red beacons; no per-drone shadow lights. Blood effects use 256 pooled droplets and 24 pooled spray cards.
- Water city reflections are reduced. Reflection target is 512×288 (formerly 768×512), refreshed every fourth frame (formerly every second). Near city detail and decorative environment props are omitted from that pass; shadow maps are reused. Low quality still disables planar reflections. Stable 60 FPS has not been measured.
- Street signage uses cached NYC CSCL geometry. `scripts/import-streets.py` imports data, `node scripts/validate-streets.mjs` validates placement and builds the debug report. `street-debug.html` visualizes source segments, intersections, accepted/submerged signs and rejected placements. 2,080 junctions accepted, 207 rejected; Broadway/West 23 topology unresolved. City-wide completion is not claimed. Overpass approximates Clearview; heights/mount types are inferred.
- Read IMPLEMENTATION_AUDIT.md or implementation-audit.html for the master-prompt audit. **This remains single-player.** A separately deployed authoritative backend and actual integration are required for multiplayer; no multiplayer acceptance test has passed.

Run `node tests/traversal.test.mjs`, `node tests/world.test.mjs`, `node tests/reload.test.mjs` for simulation/geometry regression checks. They do not replace browser playtesting.

Expanded map now occupies 96vw × 94vh. Scroll zooms around the pointer; drag pans; double-click restores the whole-world fit. Real CSCL street labels appear as zoom increases, with label collision suppression. The canvas renders at device resolution (capped 2×). `node tests/map-controls.test.mjs` verifies cursor anchoring, street-label formatting and rectangular fit.
Dock timber uses shared grain/knot/checking texture and bump detail, per-plank variation, seeded UV offsets and height-based wetness/algae tint; pile grain follows the vertical axis. Dock positions and walking surfaces are unchanged.

## Wall-grab and neon correction
F now searches multiple reachable surface directions/heights instead of relying only on the camera's center ray. W + Space supports approach/jump grabbing, including catching a wall during ascent; release cooldown prevents immediate reattachment. Climbing controls remain visible while attached. Regression tests include off-axis/back-facing grabs, airborne approach and cooldown; an additional actual-city sample exercised 1,090 reachable facades without a stalled vertical climb. GPU playtesting remains unavailable here.
GRAM'S DOCK now uses merged curved glass tube geometry, teal GRAM'S and pink DOCK lettering, capped tube ends, ceramic supports, a restrained matching halo and an exposed supply cable.
Climbing speed is now 2.1 m/s normally and 3.1 m/s with Shift, with smoothed acceleration. Mantling takes 0.78s. Distance-driven alternating limb cycles counter body travel during the planted part of each grip, lift away during reaching, and add restrained torso weight transfer. The faster motion still needs visual playtesting.

### Parachute flight refinement
Ram-air canopy flight now uses gradual bank and turn-rate response, inertial forward glide, gentle wind drift, increased sink in turns, and a short-lived braking flare. A/D bank, W increases glide speed, S brakes/flares, and mouse look stays independent of flight heading. Inflation progressively applies drag; damped body swing and asymmetric hand pulls follow steering forces. The canopy has upper/lower airfoil surfaces, shader-following cell seams, and animated suspension lines. No cloth solver or per-frame reflection pass is added.
Validation: `node tests/parachute.test.mjs` checks bank recovery, camera independence, finite flare, 30/60/144 FPS integration, finite canopy geometry and collapse. Existing traversal tests and actual imported character-rig checks pass. GPU visual inspection and a measured 60 FPS benchmark remain unavailable in the current preview environment.

### Reference dusk treatment
Matched the supplied visual direction with violet cloud shadows, a restrained rose horizon, cooler ambient fill, softer warm directional light, more varied lit amber windows and stronger existing dock lamps. Wet dock patches alter PBR roughness and albedo without extra geometry or render passes. Water retains reduced reflection strength, resolution and update cadence. This is a lighting/material upgrade, not a claim of matching photographic asset detail; GPU visual comparison and FPS measurement remain unverified.

### Contact-hardening sunlight shadows

Default uses a 2048² sun shadow map; Max uses 4096² with 48 filter taps (24 on Default). A blocker search makes penumbrae widen with caster/receiver separation using the sun's approximate angular radius. Receiver-plane depth correction supports grazing sunlight on sloped bridges. The stabilized 96 × 40 m light-space camera follows the player across docks and rooftops; its border fades smoothly. Performance retains the stock inexpensive filter and 512² map.

Existing animated/skinned character and moving dock-prop silhouettes share this sun pass. Rooftop camp proxies now use detailed geometry, up to 192 nearby props within 100 m, including physical tipping/collapse. Greenhouse caster coverage extends to 100 m; opaque environment tires, drums and sensors also cast. Foot contact patches remain for grounding. These are local player-following shadows, not city-wide shadow coverage.

Validation: local-shadow coverage/contact tests, camp/greenhouse regression checks and standalone GLSL ES 3.0 compilation. Browser visual comparison and GPU frame-rate measurement were unavailable. The existing cinematic reflection test fails its cached probe draw-count assertion on both baseline and modified code.

### Stepped copper-roof landmark refinement

The shared 40 Wall Street / Woolworth design now has recessed glazing on all four elevations, projecting brick piers, stone capitals and layered cornices, bronze window frames and spandrels, setback railings, roof service equipment and conduit, copper standing seams/cross-battens, and open lattice corner spires. Shared deterministic PBR tiles supply masonry relief, stone pores, copper oxidation/runoff and roughness variation. Window shading adds varied dark room depths, blinds and dirt while retaining the city's existing landmark blackout behavior.

Three distance levels keep each tower to 6–7 material draws: near geometry is approximately 169–182k triangles, middle distance 20–23k, and skyline distance below 3.6k. Traversal uses a separate compact structural shell with walking surfaces aligned to the visible setback decks. Landmark placement and main stepped masses are retained.

Validation: finite landmark geometry and material-hook composition, dedicated four-sided facade/roof-support/LOD checks, and GLSL ES compilation of the new window shader. An offline model render checks proportions and geometry; its simplified window material is not an in-game screenshot. Browser visual checks and runtime GPU frame-rate measurements remain unavailable in this environment.

### Visible local silhouettes under dusk and dock lighting

The near-horizon sun map alone only removed a small direct-light contribution from horizontal decks; ambient light and unshadowed dock lights could wash that out. A separate local depth pass now captures the live player, NPC/passenger and cat meshes plus nearby props, including skinned rigs, instanced crates and camp furniture. Large city shells are excluded so distant skyline shadows cannot hide every local silhouette. Standard/physical receivers apply the filtered result after lighting, with up to 62% local contrast, contact softening, receiver-plane bias and coverage-edge fading. Shadows follow the actual dock, bridge/ramp and rooftop fragments rather than floating projection cards. Existing fire shadows remain.

The pass runs in all graphics tiers (1024/2048/3072), follows the same sun direction, and adds one local geometry pass per frame. It preserves original geometry, current animation, morph influences and instance transforms. Small props are bounded to 90 m and 256 instances per batch. The arrival lamp now uses intensity 12/range 6 m; other starter dock lamps use intensity 24/range 12 m, keeping their illumination local instead of flooding the entire deck.

Validation: dedicated live/skinned/instanced caster and render-state tests, existing contact/fire-shadow tests, dock-prop regressions, full receiver shader compilation, and native offscreen pixel checks. The pixel checks retain approximately 62% shadow contrast at three incoming-light levels, receive on a sloped surface, and reject walls/receivers above the caster. Full in-game browser rendering and GPU frame-rate measurements remain unavailable; this extra pass has a GPU cost.

### Liberty crown interior window reflections

The 48 inward-leaning crown windows now share a local HDR cubemap of the actual interior and live player. Box-projected lookup corrects for the room's position/heading and nearby walls. Fresnel reflectance preserves a clear exterior view face-on and strengthens the reflected stairs, rails, copper skin and lamps at grazing angles, with mild mip filtering for aged glass.

The first indoor capture fills all six faces; later updates render one face at a time into a second buffer and publish only complete cubes. Performance uses 128px faces at 15 face updates/s, Default 256px and Max 512px at 30 face updates/s. The capture excludes its own glass, exterior geometry and unrelated lights, reuses shadow maps, and stops outside the crown. It adds rendering work while inside.

Validation: shader compilation, capture visibility/layer restoration, six-face publication, quality/re-entry behavior, probe transforms, and existing interior stair/hatch/camera traversal checks. Browser appearance and measured in-game GPU performance were unavailable.

### Softer local shadow balance

Local silhouette darkening is reduced from 62% to 50%. The penumbra is about 50% wider with 24 filtering samples, and a small blocker search softens both sides of the edge instead of leaving the outside edge hard. Contact areas remain tighter than distant shadow tips. Shadow direction, caster coverage, fire shadows and dock-light settings are retained.

### Softer interior and rooftop sun rays

Crown window beams now use 18 feathered slices instead of six, with normalized per-slice energy, a longer smooth falloff, gentle world-space density drift and near-camera fading. Dust uses softer additive illumination. Rooftop haze uses ten depth intervals with two coherent samples each, broader 1.1 m shadow filtering, a softer 10 m vertical envelope, and subtle density drift. These are denser approximations of illuminated air, not a full fluid simulation; rooftop haze remains disabled in Performance mode.

Validation: crown aperture/chamber bounds, bounded beam energy, shared drift timing, rooftop quality/height/lighting gating, interior traversal regressions and native GLSL compilation. In-game visual and frame-rate checks remain unavailable; the denser rooftop integration adds shader work.

### Stable shadow grid and rendering budget

The local shadow camera now snaps directly to its own 1024/2048/3072 texel grid rather than following the differently sized sun map. Static instance batches cache selection and GPU transforms until their matrix buffer, count, geometry, world transform or selection region changes. Shared skeletons update once per local pass, and the pass no longer forces a second whole-city matrix update. Streamed-out proxies are released. Receiver/depth shader variants are prepared during loading instead of first gameplay use.

A conservative 64² coverage mask rejects pixels that cannot contain a caster before the 33-sample soft filter. Its bounds include the filter footprint and animated-limb padding; occupied pixels retain the same filtering, 50% darkening, map resolution and every-frame animated silhouettes. A redundant depth-target clear is removed. Debug performance reporting now includes separate local-shadow GPU timings, CPU submission time and instance uploads.

Validation: regression tests cover unchanged 10,000-instance batches (zero subsequent rescans/uploads), immediate moving-prop invalidation, map-texel stability at Default/Max, streamed-proxy cleanup and renderer-state restoration. Native offscreen rendering produced byte-identical pixels with conservative coverage rejection. In a synthetic CPU-only 10,000-instance benchmark, median preparation fell from 1.80 ms to 0.12 ms and p95 from 2.28 ms to 0.44 ms. These are not full-game FPS measurements; browser/GPU frame-rate verification remains unavailable. Existing visual quality settings are retained.

### Reduced long-shadow strength and capture cost

Local silhouette darkening is now 32%, with soft tails fading over 8–24 m of light-ray separation. The filter uses 16 soft samples plus five blocker reads (previously 33 total). Default uses a 1536² map; Performance/Max retain 1024²/3072². Nearby caster coverage is 55 m with at most 128 instances per batch.

Captures are capped at 30 Hz (20 Hz in Performance), retaining the previous depth texture, projection and coverage mask together between captures. Teleports, quality changes, clock resets and re-entry refresh immediately without a catch-up loop. The extra pass stops inside the Liberty crown. This reduces shadow rendering work without changing the game simulation cadence.

Validation: isolated shadow/caster and existing local/fire/contact regression tests pass, including a 60 Hz scheduler producing 31 captures across the inclusive one-second interval, coherent skipped frames, immediate invalidation and Default map size. Native offscreen shader/pixel tests confirm 32% contrast, sloped receivers and distant-tail removal. Full-game FPS and freeze behavior remain unverified because an interactive browser/GPU session is unavailable.

### Crown rays enter through window glass

Interior sunlight now uses longitudinal strips anchored to the actual planar glass panes, extending inward and downward along the sun direction. This replaces the stacked transverse sheets that could read as light beneath the ceiling. Dust origins use the same inset aperture, with soft width/height feathering and a smooth distance fade. The existing 18 strips per illuminated pane and draw calls are retained.

Validation: sunlight tests check every strip's source against the glass plane and its travel direction against incoming sunlight at three room headings; chamber bounds, energy, rooftop gating and interior traversal regressions pass. In-game visual verification is unavailable in this environment.

### Detailed rooftop fire, heated air, smoke and embers

The flame atlas now has turbulent edge distortion, independent sway and breathing height, preserving its bright fuel core. Four layered smoke billows per barrel rise and drift in world space, with three noise scales, rolling silhouettes, cooling soot color and warm translucent air near the source. This is a haze approximation, not background-refraction heat distortion. Twelve GPU-animated embers per fire have varied lift, wind, cooling color, flicker and soft elongated cores.

All effects retain three draw batches, two bounded lights, existing distance/quality limits, cached instance uploads and no additional render targets. Smoke grows from three to four quads and embers from six to twelve points per visible barrel, so there is some added shader/overdraw cost. Native GLSL compilation checks all six fire shaders; regressions cover batch limits, stationary upload caching, tipped-fire removal and camp integration. Browser appearance and actual game FPS remain unverified.

### Lower long-shadow budget for the 60 FPS target

The additional local silhouette pass now uses 24% darkening and a 4–14 m light-ray tail fade, with 12 filter taps plus five blocker reads. Caster coverage is reduced to 35 m and 64 instances per batch. Default captures use 1024² at 20 Hz; Performance uses 768² at 15 Hz and Max uses 1536² at 20 Hz. Cached images and projections remain coherent between updates; contact and fire shadows remain available.

Default depth-map pixels scheduled per second are about 70% lower than the previous 1536²/30 Hz configuration (this is a workload comparison, not a measured FPS increase). Tests pass for cadence, quality tiers, instance caching, animated casters, bridge/roof receivers and offscreen pixel contrast/tail fading. Actual 60 FPS depends on the device and the rest of the scene; full-game timing is not verified here.

### Supply and cargo shadows

Crown jug shells and cargo-bin bottle shells explicitly cast shadows, with a narrowly opted-in transparent-material path for the local depth pass. Liberty's interior now captures only tagged pantry casters, so the food carton, tins and jugs receive visible floor silhouettes without rendering exterior cargo in that pass. Exiting refreshes exterior casters immediately. Can labels receive shadows, while the existing metal can bodies provide their depth silhouette. Futuristic containers retain their existing caster/receiver flags and are covered by a regression check.

Tests verify all three jug silhouettes, food box/tins, removal after drinking, and exterior container inclusion after the interior transition. Existing shadow and player/pantry tests pass. The reduced 20 Hz Default cadence and caster caps remain; indoor supply shadows add a small depth pass. Browser appearance remains unverified.

### Remove flooded street trees and signs citywide

Streamed city chunks no longer generate street trees, parking/no-standing signs or one-way signs. The geographic street-name loader retains the street network for the map, patrols and route planning but creates no sign panels, posts, atlases or streaming groups. Street lamps, traffic signals and storefronts remain. Checks cover zero tree/sign instances in generated chunks, zero geographic-sign geometry across the complete street dataset, preserved navigation segments and patrol/arrival-route regressions.

### Soft arrival food-stand reflections

A dock-bounded, feathered planar reflection captures only the actual Chinese food stand, including its emissive red lanterns and diffusion. Twelve roughness samples soften the image; view-angle response and fine surface variation keep it subdued. The mirrored stand uses a 512² target (256² Performance), skips beyond 45 m, and reuses stationary-camera captures at 20 Hz/10 Hz. Camera motion refreshes immediately to keep the projection aligned. No city or player geometry is included in this extra pass.

Validation: mirrored geometry and lantern inclusion, deck bounds, distance/quality gating, camera updates and render-state restoration pass, alongside arrival-dock regressions and native shader compilation. The pass adds rendering work near the stand; visual appearance and device FPS remain unverified.

### Less repetitive surface wind particles

Dock and rooftop dust now uses a deterministic stream unique to each source's world position, preserving that stream when nearby sectors reorder. Wider sideways spread, longer staggered lifetimes, smaller wisps and slightly lighter opacity break up the repeated narrow ribbons. Default/Max use 40 particles per source instead of 56; Performance uses 16 instead of 24. Motion stays on the GPU, with no per-frame particle uploads, and trajectories remain inside each source's edge-safe radius.

Validation: unique neighboring streams, stable sector repacking, quality caps, edge clearance, GPU-only animation and native shader compilation pass. In-game appearance remains unverified.

### Shorter shadows and direct normal-gameplay rendering

Local shadow tails now fade over 3–11 m of light-ray separation (previously 4–14 m), with nearby casters restricted to 30 m and ten soft filter taps instead of twelve. Darkness, map sizes and the capped capture cadence remain unchanged.

Normal gameplay now renders directly instead of passing through the full-resolution multisampled color/depth target and full-screen wide-lens blur. Aiming retains autofocus and its smooth return. This removes that composite stage from normal traversal, reducing GPU work and avoiding blank output originating specifically in that stage. The reported full-screen blackout has not been reproduced, so this is not a confirmed diagnosis or guarantee against all flickering. Shadow, supply, contact/fire and lens-transition regressions pass, as do native shadow pixel checks; in-game FPS and blackout verification remain unavailable.

### Detailed rooftop relay antennas

Rooftop relay templates now have segmented galvanized masts, collars, braced and bolted base plates, backed sector panels with mounting clamps, connectors and coax runs, a shallow parabolic dish with rolled rim and feed assembly, and a service cabinet with seams, louvers, hinges, handle and grounding wire. Near steel uses the existing galvanized PBR texture/response maps. Hardware remains merged by material and instanced per spatial chunk.

Three levels of detail use approximately 6,368 / 3,300 / 760 triangles per relay, with no more than six material batches. The original five-meter silhouette and existing placement system are retained. Geometry, footprint, finite-vertex and decreasing-LOD checks pass, alongside roof-loot clearance regressions. In-game appearance and GPU performance remain unverified.

### Two reference-inspired Financial District waterfront towers

Two existing southeast-waterfront footprints centered at (292.05, 6568.5) and (379.95, 6333.75) now use blue-glass office towers with pale façade grids, three stepped masses, mechanical louvers and patinated copper pyramid crowns. Window variation includes warm offices, blinds and desk silhouettes; nearby geometry adds mullions, cornices, roof seams, rails and mechanical equipment. Structural collision matches the setbacks and pyramids.

The replacements fit inside the original cleaned footprints and retain the original building heights (167.8 m and 181.8 m). They are excluded from the generic shell/detail generator to avoid duplicate buildings. Four merged material batches per LOD use roughly 5,000 / 2,800 / 92 triangles per tower. Tests confirm exactly two selected cleaned records, contained footprints, height preservation, structural collision, finite geometry and decreasing detail. Material snippets compile natively; browser visual inspection and device FPS remain unverified.

### Corrected arrival-dock tower visibility

The two replacement sites are now the original tall footprints at (-121, 6906.75) and (-131.55, 6856.3), about 64 m and 83 m from the arrival endpoint. The previous southeast sites were too far from the arrival view. Fitting now tests parcel-aligned rotations and offset centers, retaining usable tower widths inside the irregular footprints; structural collisions and indexing follow the fitted placement. Both towers register with the persistent skyline LOD controller.

Near façades gain intermediate metal mullions/transoms, brighter blue glazing with subtle reflection-color variation, and a dark glazed pyramid apex with a copper cap. Tests verify exactly two cleaned records within 100 m of arrival, footprint containment, retained heights, near-detail activation and crown projection from a camera at the dock, plus arrival-route regressions. These are geometry/projection checks; in-game occlusion and visual fidelity still require browser verification.

### More detailed greenhouse foliage

Nearby crop leaves now use curved blade strips with raised midribs, cupped surfaces, asymmetrical margins, fine serration and varied droop. Leaf shading adds branched veins, subtle mottling and edge coloration, varied waxy roughness, underside response and directional backlighting. The existing crop texture also supplies a shallow bump response. Stems and fruit are excluded from the procedural leaf shading by their atlas region.

The four existing instanced greenhouse material batches and GPU sway remain. Near greenhouse variants use 9,159–9,556 triangles, capped below 10,000; distant models retain their existing budget. No additional lights or render targets are added. Greenhouse geometry, door/aisle clearance, pickup logic and matrix-upload checks pass; the new leaf material snippet compiles natively. In-game appearance and frame timing remain unverified.

### Align the towers with the circled arrival skyline

Replacement sites now use the existing footprints centered at (-432.8, 6337.45) and (-377.45, 6108.7), in the left portion of the angular span between One World Trade Center and 40 Wall Street from the raft approach. The two dock-side sites return to their ordinary city models. Parcel-aligned fitting and original heights are retained; near detail extends to 1,400 m so façade hardware remains present in the approach view.

Glass now uses the city's 2.5% upper-floor window-power threshold and shared collapse hash, with dark lower floors and reduced emission. Muted blue-gray glass, less metallic glazing, darker patinated copper and weathered stone bring the towers closer to the city's dusk response. No extra lights are introduced. Tests verify the two landmark-relative bearings at three points along the raft route, fit/collision/LOD, city lighting rules and arrival traversal. Material snippets compile natively. Placement is inferred from screenshot landmarks; exact screenshot-view matching remains unverified without browser access.

### Stable rescue-raft camera and clearer volumetric rays

While grounded on the rescue raft, the camera now receives the same platform displacement as the rider before camera smoothing. This removes frame-time-dependent world-space camera lag at cruise speed, while retaining wave pose, player look smoothing, jump momentum, and docking. Carry is gated off during pause, cinematics, airborne movement, camera snaps and other vehicles. Cruise tests at 30/60/144 FPS and mixed 7–50 ms frames retain a stable relative camera offset; full raft, cinematic and arrival-dock regressions pass. Live jitter verification remains unavailable.

Liberty's window beams and rooftop volumetric haze now have 50% greater radiance/opacity. Window origin, soft edge fades, occlusion, geometry, sample counts and quality gating remain unchanged. Ray direction/bounds and quality tests pass. The rooftop effect remains disabled in Performance mode. In-game appearance is not verified here.

### Extended Lower East Side landing

Eldridge / Canal now has a 7 × 21 meter dock (formerly 7 × 7), retaining its center, deck height, spawn heading, wet PBR tread texture scale and jet-ski berth. The longer hull includes repeated fenders and illuminated edge panels. Side protection, caged lamps, flush service seams, drain grates, hex fasteners and diagonal hull braces extend along the platform. The left boarding gap and central passage remain open; the sign and salvage cage sit outside the boarding path. Detail remains six merged material batches, including nearby facade/ivy detail (60,246 triangles), without added dynamic lights.

The explicitly assigned Statue of Liberty dock crowman is instantiated at the LES extension, retaining his original asset, authored idle, collision, distance culling, contact shadow and reset behavior. The second requested NPC still needs identification; no other character or scripted raft passenger has been relocated speculatively.

Checks cover the expanded mapped footprint, deck support across the extension, end boundaries, rail collision, boarding gap, resident clearance, fishing-boat route and dock reflections. Browser visual inspection and device FPS are unavailable in this environment.

### Right-side LES paint-shop pair

The low 8.2-meter record centered at (763.35, 4828.75), forward/right of the Eldridge landing, is replaced by a four-story red-brick graphics shop and chalk-colored brick paint shop. Two clipped parcels partition the original footprint; the original generic shell/detail is excluded. The shared supported roof datum is 16 meters, with updated building height and existing navigation/collision indexing.

Reference-inspired details include three newly illustrated shop signs in a 1448 × 1086 WebP atlas (707 KiB): Dutch Boy Paints with painter artwork and blue dealer strip, VIDA Graphics & Signs with oval logo, and multicolored PAINTS with paint-can illustrations. Individual boards have metal backing, rims and fasteners. Dedicated facade bands keep the boards clear of shop openings and upper window caps. Sign artwork is newly generated from the visual brief, not an exact scan of the supplied photographs.

The upper floors now have actual recessed openings, deep jambs, separate sashes, varied surviving glass polygons, open broken panes, folded ragged curtains, boards and sill vegetation. Brick courses align across the wall panels. Existing brick normal/roughness/AO maps combine with static world-scale chipped terracotta plaster, chalk brick, rain streaks and damp lower masonry. Iron and wood receive separate weathering finishes. Fire escapes have scroll details and side rails; ivy and roof vegetation remain.

Near detail uses 16 material batches and 58,678 triangles, within the existing 60,000-triangle test limit. Hardware, curtains, glass fragments and foliage hide beyond 190 meters. No additional lights, render targets or per-frame animation loops are added. Checks cover sign proportions/clearance, geometry bounds, parcel area, collision/roof support, LOD, earlier historic replacements, dock clearance and fishing route. All new material shader variants compile and link offline, including their shared waterline hook. Browser appearance and hardware FPS remain unverified.

### LES rooftop string-light illumination

Existing rooftop festoon bulbs now use a dedicated warm emissive material with depth-tested soft halos. Up to eight static source groups per building add warm, distance-attenuated, normal-dependent illumination to nearby roof and facade materials. Existing building LOD controls the bulbs, halos and finishes; this adds two batches per detailed building, without shadow maps, scene point lights, animation or extra rendering passes. Geometry/roof-support checks and offline shader compilation pass. Live appearance and device FPS remain unverified.

### Wave motion for LES debris

LES pallets, bicycles, litter clusters and floating wreck dressing now have independent rigid transforms sampled from the same Gerstner surface as the ocean. Four samples across each object's footprint determine height, pitch and roll; larger wrecks span a wider footprint. Positions stay anchored horizontally to preserve boat-lane clearance. Motion uses paused game time, with no independent clock or geometry uploads, and stops updating outside the existing 155-meter detail range. Splitting the former static water batch adds bounded nearby draws (neighborhood budget below 42).

Citywide instanced floating props also have corrected pitch/roll signs and smoothing elapsed time at reduced update rates. Ocean consistency, LES independent motion/pause/slope, neighborhood LOD and fishing-route checks pass. Live visual review and hardware frame timing remain unverified.

### Paint-shop window and signage refinement

Each paint-shop parcel now chooses one exterior frontage toward the spawn, excluding the shared partition wall. VIDA, Dutch Boy and PAINTS each appear exactly once across the pair; a regression check enforces this. Windows have per-pane fracture silhouettes, varied curtain widths, lengths and folds, varied boards, layered frame beads and sill lips. The paint shop's lower residential row uses nine-pane glazing. Repeated photographic storefront interiors are removed. Near geometry remains 16 batches and 58,590 triangles, with the existing detail LOD and roof/collision envelope. Selection, sign counts/clearance, finite geometry, LOD and historic-building regression checks pass; live visual and FPS verification remain unavailable.

### Replace paint-shop ground-floor fronts

The flat LES/212/STAY/NYC/HOME lettering panels and X-boarded dark glass bays are removed from the paint-shop pair. Every replacement bay now uses the existing painted graffiti shutter atlas on one corrugated metal surface, with recessed side rails, bottom bars and pull handles. No extra overlay planes are added. Upper shop signs retain their single-instance placement. Geometry/clearance/LOD checks pass at 59,394 triangles and 15 batches. Live visual review remains unavailable.

### LES spawn sky rays

The existing shadow-aware rooftop haze pass now also covers the LES waterfront spawn. An 18-meter air layer uses the existing sunlight direction, softened shadow visibility, stable world-space density and depth-tested integration, at 1.4× local strength. Coverage fades from 45 to 110 meters around the landing and with height; Performance mode retains its existing disabled setting. No new render pass or shadow map is allocated. LES activation/falloff, roof/window regressions and offline shader compilation pass. Live appearance and device FPS remain unverified.

### Coordinated global lighting finish

The renderer now uses AgX tone mapping for controlled highlight rolloff and less color clipping in bright sunset, flame and lamp highlights. Hemisphere fill is reduced from 0.96 to 0.76 while the existing prefiltered sky/bounce environment rises from 0.68 to 0.78, giving surfaces more directional material response without extra lights or captures.

The optional HDR composite uses four-axis depth-pair contact shading, luminance-based soft-knee bloom with two bounded spatial scales, and a 25-sample center-weighted exposure meter that reduces sky dominance. Exposure adaptation remains limited to ±15%. Added shading and texture samples stay inside the existing GPU-budget-gated path; no extra render targets, passes, shadow resolution or forced Ultra mode are introduced. Direct rendering remains available when headroom is insufficient.

Validation: autofocus/direct-render fallback, HDR feedback avoidance and state restoration, memory bounds, GPU budget switching, frame-statistics handling, sunlight activation, reflection footprints, and offline compilation/linking of the updated shaders and AgX pass. These checks do not establish AAA visual equivalence or 60 FPS on user hardware; live visual review remains unavailable.
