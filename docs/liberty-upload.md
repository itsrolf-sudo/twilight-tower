Uploaded Statue of Liberty replacement

Original: about 59 MiB, 1,963,974 triangles. Meshopt compression and high-quality WebP at original resolution. Normal, base color and metallic/roughness textures retained and shared among LODs.
Near: 356,758 triangles / 2,627,542 geometry bytes; medium 59,798 / 339,054; distant 28,973 / 159,050. Shared textures 1,780,656 bytes. Near geometry streams within 200m, switching with LOD hysteresis at 180m. Far switches at 650m. Initial download ~2.3 MB; all levels ~4.9 MB.
Existing location and local front convention retained. Normalized full height 49.5m, bottom -18m, torch 31.5m above mean water. Collision proxy uses far asset; original procedural mesh is not displayed when imported model is installed.
Validation: decoded all optimized files with Meshopt, finite positions, landmark regression suite. GPU appearance, exact front orientation of uploaded scan, close-up simplification quality and FPS unverified because preview lacks WebGL2. Compression/simplification is lossy and cannot guarantee identical appearance.
Rebuild: install @gltf-transform/core/extensions/functions, meshoptimizer, sharp in tool environment. Run scripts/optimize.mjs source.glb, scripts/lods.mjs source.glb, then python scripts/externalize.py from repo. Do not ship the original GLB alongside outputs.
