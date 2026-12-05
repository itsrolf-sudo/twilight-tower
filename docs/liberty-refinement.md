# Statue refinement and faster arrival

The existing single statue remains at -74.0205, 40.6978, with its existing world scale and submerged lower body. Its local +Z front now rotates 74 degrees in the game's 29-degree map projection: geographic southeast. This is not a relocation to historical Liberty Island. Battery Park views show its rear hemisphere. The wave-following contact ring rotates with the sculpture's elliptical footprint.

Replaced primitive facial assemblage with one continuous surface containing cheek/brow planes, eye sockets, nose and lip relief. Replaced attached chest-fold tubes with a continuous, asymmetrical folded robe, with smoother folded sleeves and forearm surfaces. Added curved crown bands with 25 arched openings, seven tapered rays, hair sweeps, beveled tablet and merged JULY IV / MDCCLXXVI strokes, fluted torch handle, bowl supports, railing ornaments and three overlapping flame lobes. Three shared material batches remain at each LOD. No additional dynamic lighting or reflection passes.

Copper now uses lower metalness, subdued turquoise/gray-green variation, darker wet staining, and shared 256-square mipmapped micro-normal and roughness maps. Maps are generated once, not downloaded; no extra uncompressed texture downloads or KTX decoder cost. Existing landmark blackout shader preserves zero monument emission. These are procedural authored surfaces/materials, not photogrammetry; indistinguishability from the real monument is not established.

NPS reference: https://www.nps.gov/stli/learn/historyculture/statue-statistics.htm (southeast orientation, seven rays, 25 crown windows, head/tablet proportions and inscription, gold-leaf torch).

Raft cruise speed increased from 1.0 to 1.3 metres/second, including reset velocity and jump inheritance. Route, wave response, obstacle braking and controls unchanged.

Validation: normalized finite referenced normals, geographic orientation and rear-view test, three LOD/material budget, single-instance/waterfront/submersion/wave-contact checks, all 14 landmark collision raycast checks, and moving-platform tests at simulated 30/60/144 FPS. Static front/side/three-quarter geometry inspection used a CPU diagnostic; it is not a gameplay render. Managed preview WebGL2 is unavailable; real GPU appearance, GPU shader execution, FPS and performance regression remain unverified. No claim of scanned quality or a measured 60 FPS guarantee.
