# Lower East Side fishing boat

The user-supplied `fishing-boat.glb.zip` is the source of the vessel, including its authored color, normal and metallic/roughness textures. The boat cruises the open canal immediately in front of the Eldridge / Canal spawn. It is autonomous scenery, not a boardable vehicle.

- Closed elliptical course, nominal speed 2.1 m/s, gradual acceleration and yielding to the player vehicle ahead.
- Four hull probes sample the existing ocean waves; damped, bounded substeps control heave, pitch and roll. Pause freezes motion and wake age; long frame gaps cannot cause large jumps.
- World-space foam history follows turns and dissipates over 12 seconds. Foam uses the same ocean clock and height shader as the water.
- The existing planar ocean capture includes a textured low-detail boat proxy, clipped at the waterline. No additional reflection pass, shadow map or light is added.
- Near geometry: 80,000 triangles; distance/reflection geometry: 11,999 triangles. Distance LOD switches at 110 m with hysteresis; rendering and wake work are culled beyond 420 m.
- The source's three 2048×2048 PBR maps are retained at full resolution with quality-95 WebP encoding. Far geometry shares the loaded near material/textures rather than downloading duplicates. Models are gzip-compressed and chunked for static delivery.
- Four existing LES texture atlases were converted at unchanged resolution to fit the host's deployment limit: historic-pair and neighborhood are lossless; reference and window atlases use quality-98 WebP. Their references are updated together.

Validation: `node tests/fishing-boat.test.mjs`, `node tests/reflection-cadence.test.mjs`, `node tests/harbor-reflections.test.mjs`, and `node tests/fast-travel.test.mjs`. The fishing checks sample 1,440 course positions against the supplied Manhattan footprints, exercise 30/60/120 Hz motion, tab-stall clamping, stopping, pause/resume, distance culling, asset decoding, and reflection state restoration. Browser/GPU FPS verification was unavailable in the editing environment.
