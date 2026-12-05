# Neon city upgrade

The existing Manhattan meshes gain selective cyan/magenta/violet vertical strips and horizontal bands in their facade shaders. Neighborhood proportions, footprints, landmark models, collisions, physics and cameras are unchanged. Existing signs use a more saturated shared palette. No additional point lights or shadow casters are added.

A single 512 × 1024 canvas atlas provides four original in-world campaigns: SOPHIA, WAKE, AFTER HUMAN and CROTON. Portraits are stylized synthetic wireframe personas, not photographic humans. Screens mount to verified exposed facade edges and avoid landmarks; scanlines, slow light sweeps and mild distortion animate in one instanced draw. Distant animation is reduced to 2 Hz. Existing physical signs remain.

Visual-only hovercraft use three instanced batches (hulls, engine lights, navigation lights) with deterministic elliptical paths above the highest nearby building. There is no traffic physics or AI, and playable vehicles are untouched. The models are intentionally compact, simplified distant craft. Dock deck meshes retain dimensions/collisions but use wet metal with cyan/amber edge strips; existing timber supports remain.

Water's cached city proxy includes neon architecture. A bounded number of actual nearby sign/dock positions add wave-fragmented colored highlights, including in Performance mode. Reflection cubes remain cached; no full-scene planar reflection, ray tracing or full-screen bloom pass is introduced. Existing light glows and atmospheric effects remain.

## Cost bounds

| Setting | Holograms | Aerial craft | Sign reflection sources | Ad animation rate |
|---|---:|---:|---:|---:|
| Performance | 8 | 3 | 1 | 4 Hz near / 2 Hz distant |
| Default | 24 | 8 | 3 | 12 Hz near / 2 Hz distant |
| Max | 48 | 16 | 4 | 24 Hz near / 2 Hz distant |

Maximum extra draws: four for the city-wide ad/traffic pools, plus one edge-strip batch per existing dock (five total). Facade accents add no geometry or draws. Screen planes contain two triangles each; no physics bodies are added. The shared atlas is approximately 2 MiB before mipmaps. Building and gameplay geometry remain unchanged.

## Verification

Automated tests cover stable ad/route generation, facade clearance, rooftop-safe traffic trajectories, finite transforms, no mutation of source city data, existing reflection scheduling, and heterogeneous material animation uniforms. Existing gameplay regressions continue to pass.

The cloud browser cannot initialize WebGL2. Visual matching, actual shader compilation, GPU memory allocation, CPU/GPU frame-time measurements and the requested no-more-than-5% average-FPS regression remain unverified. No performance guarantee is made. Use ?debug on the live game to compare the same route in all three presets after assets warm up; compare mean FPS, 1% low and p99 frame time with version 78. Reduce the secondary ad/traffic pool limits if hardware measurements show a regression.
