# Neighborhood architecture update

The six supplied front/side illustrations guide the procedural families. The active project is Twilight Tower II / The Tower States, not the separately described WRECKHOUR driving game. No helicopter, police, multiplayer server, or additional graphics presets were introduced.

## Architecture

- Chelsea / SoHo: brick and cream cast-iron loft variants; broad/tall window bays, raised piers/capitals, horizontal spandrel courses, dark cornices, awnings and storefront transoms. Existing fire escapes and roof equipment retained.
- Midtown: classical stone, stepped Art Deco, brick office, and modern curtain-wall variants. Narrow vertical piers, mechanical bands, and upper arcade relief. Convex historic tower footprints receive two real setbacks, retaining original total height.
- Lower East Side: narrow 3.1 m floor rhythm, weathered brick variants, stone lintels, AC sleeves, cornice brackets, and fire escapes. Newer tall buildings remain distinct apartment towers.
- LES housing: large mid-century footprints use plain brick, smaller regular windows, simple coping and mechanical roofs. Existing complex multi-wing footprints are retained exactly; no fictional X/H footprint replaces surveyed geometry.
- Financial District: classical, Gothic-inspired, Art Deco, and modern office variants. Stone pilasters, upper arch/keystone relief, deep ledges and eligible stepped silhouettes.

Classification uses existing neighborhood polygon data, footprint dimensions, year and height, with deterministic per-footprint variation. Housing classification is an architectural inference, **not verified NYCHA ownership**. Surveyed height wins over nominal neighborhood story ranges. Open spaces, streets, intersections, vegetation distribution and neighborhood boundaries are unchanged; new superblocks or playgrounds were not generated.

Landmarks remain unchanged. Bridge endpoints are identified before setbacks and keep their original attachment geometry. Setback towers get structural triangle collision proxies matching their rendered shells; shot intersections use the same tiers. Roof props are checked against the upper-tier footprint. The material system continues to use the existing authored PBR maps and opaque procedural room shading. Brick tiling now approximates 25 cm by 7.5 cm courses rather than oversized blocks.

## Performance controls

Four merged shell-material batches per city chunk retained. Facade opening dimensions and tints are vertex attributes rather than per-building materials. Existing far materials keep vertex colors, preserving neighborhood color variation. No new dynamic lights or scene-render passes.

Near relief uses three additional shared materials and instanced boxes. Incremental relief is capped at 6,000 instances per chunk (2,000 on Low), allocated to nearer buildings first. Existing chunk activation/eviction and quality selection retained. No high-detail relief is created for the entire map at once. Stepped silhouettes remain at distance; full-detail fade/crossfade was not added.

## Validation

`node tests/neighborhood-architecture.test.mjs` tests cleaned source footprints before landmark exclusion and bridge protection. It reports 5,768 retained source records, 60 housing-style candidates and 194 potential stepped towers. Shell geometry: 147,886 baseline triangles vs 151,838 updated triangles (+2.67%). These are geometry counts, **not GPU/FPS benchmarks**. Additional per-chunk relief instances and pre-existing interior/rooftop geometry are not included in those shell counts.

Checks passed: deterministic assignment, unchanged footprints/heights, finite geometry and attributes, matching window grids, housing outline retention, setback roof grounding/climbing/shot collision, protected bridge anchors, existing traversal at 30/60/144 simulation steps and parachute regression tests.

The cloud preview displays `WEBGL 2 REQUIRED`; it cannot render this game in the available browser. Street/boat/aerial visual review, shader compilation on a GPU, and measured FPS remain unverified. Real hardware should review the supplied references against each neighborhood, especially storefront overlap, facade shadows, and high-altitude LOD transitions.

## Pending task included

All four faction tower dock flat banners are replaced with steady neon tube signs: Liberty gold, Gram teal/pink, Red Wrench orange-red, Enso cool blue. Six mesh batches per sign, with glass sleeves, ceramic mounts, frame and transformer cable; no additional point lights. Signs are independent of the outpost distance cutoff, while standard frustum occlusion remains. Spawn Gram's sign uses the same generalized builder.
