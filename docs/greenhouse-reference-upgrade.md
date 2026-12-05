# Rooftop greenhouse reference upgrade

Existing sites, dimensions and collision boxes are unchanged. Reference features implemented: dark weathered frames; restrained glass reflection with edge grime, streaks and delicate localized fractures; suspended warm/pink grow bars; seeded working/dim/off/flickering illumination; gable exhaust fans with grilles, hubs and rotating blades; controls and irrigation valves; hanging foliage and folded, varied crop leaves.

Fixtures remain in the frame material batch. Grow spill is a low-cost vegetation emissive approximation, not dynamic illumination, refraction, or ray tracing. Fan and leaf motion are disabled at distance. Existing environment reflections and single-pass transparent glass are retained. All three sizes retain their footprints and clear aisles. Near/far LOD now has hysteresis; static matrices upload only when their slots change. No external textures or model downloads added.

## CPU/geometry checks

Compared with source 7d6c6fb0552df0631d5656f8e8bebe6ed733974e:

| Model | Before triangles | After triangles | Before vertex bytes | After vertex bytes |
| --- | ---: | ---: | ---: | ---: |
| Near 0/2 | 7,508 | 5,964 | 909,984 | 860,592 |
| Near 1 | 7,292 | 5,748 | 881,472 | 832,080 |
| Far each | 866 | 698 | 96,960 | 102,000 |

All models retain four material batches. No extra dynamic lights, render targets, reflection passes or textures. Total vertex storage decreases, despite extra fan/glow attributes. Nine-run median generation time for all six models: baseline 34.77 ms, updated 30.50 ms on the executor. This is generation CPU time, not gameplay FPS or GPU time.

Validated exact collision-box equality with baseline, deterministic placements, clear aisles/doors, actual Manhattan prop/settlement clearance, finite geometry, complete animation attributes, matrix-upload suppression and pool bounds.

GPU rendering is disabled in this environment. Visual reference matching, GLSL compilation on hardware, transparency appearance, GPU frame time, 1% lows and stable 60 FPS remain unverified. Added material detail increases shader work; reduced geometry and uploads do not prove no GPU regression. Hardware validation is still required in all graphics tiers and representative rooftop views.
