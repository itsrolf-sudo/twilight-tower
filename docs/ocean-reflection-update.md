Ocean and sky tuning

Darker linear water absorption color and reduced normal-incidence reflection keep the foreground ocean dark. Grazing-angle Fresnel remains stronger, and wave normals still distort reflections. Fine normal amplitudes and intense sun glints reduced. Warm sky/cloud colors are less saturated, with a cooler upper sky. No changes to buoyancy/displacement.

Existing double-buffered 128/256px reflection cube retained: six faces refreshed one per frame only after 300m travel. Added a single merged reflection-only landmark mesh from distant LODs (80k triangle safety ceiling); actual landmark silhouettes replace box proxies for registered landmarks. Ordinary buildings and other landmarks keep cheap box proxies. No particles, gameplay actors, new dynamic lights, SSR, planar rendering or reflection post-process passes.

CPU fixture: 25,788 landmark triangles with procedural statue; uploaded statue adds detail within budget. Finite geometry and complete color attributes tested, spawn skyline regression passes. This is an approximate cached environment reflection, not exact screen-space or ray-traced local reflection. Live visual quality and GPU frame time unavailable in WebGL2-less preview. No verified no-regression/60FPS guarantee.
