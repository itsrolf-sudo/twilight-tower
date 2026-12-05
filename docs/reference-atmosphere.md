# Reference atmosphere calibration

Target: supplied rooftop image with charcoal cloud banks, coral horizon, warm practical lights, neutral shadow detail and wet roof membranes.

Updated the existing sky, hemisphere/sun colors, fog hue, water environment fallback and roof material constants. Sky PMREM generation already uses createSky, so architectural materials receive the same calibrated sky. Roof roughness now varies from 0.86 dry to 0.32 wet rather than 0.91 to 0.56. Water absorption, waves, camera projection and reflection scheduling are unchanged. Existing camp/fire/neon lighting remains intact.

Scope is a restrained art-direction calibration, not a reconstruction of the reference's assets or a claim of AAA photorealism. Geometry, gameplay, physics, collision, AI, graphics presets and exposure are unchanged.

## Validation

Baseline source: 4814faf1873e719b7201945a3afc88cf46cc7784.
Numeric-token-normalized comparisons of all four changed rendering modules match baseline exactly (apart from roof shader cache version). No added operations, sampling, loops, branches, render passes, allocations, textures, geometry or lights. This is structural cost evidence, not a GPU benchmark.

Passed: rooftop finish/chaining; reflection cadence and warmup; reflection footprints; landmark reflections (25,789 proxy triangles); intro camera at 30/60/144 Hz; frame-work bounds; stationary instance upload suppression.

GPU/browser rendering is unavailable here (WebGL disabled). Average FPS, 1% lows, GPU frame times, screenshot comparison, Safari/mobile and real gameplay visual acceptance remain unverified. No claim of measured performance improvement or guaranteed 60 FPS. The existing diagnostics can be accessed with ?debug for hardware validation. Compare identical camera paths and graphics presets against baseline before making further rendering changes.
