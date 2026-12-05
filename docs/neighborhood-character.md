# Neighborhood character update

Existing city footprints, total heights and landmark assets are retained. New
profiles extend beyond the earlier five families to Tribeca lofts, Village rowhouses
and uptown prewar apartments. Current historic-building height and construction-year
metadata guide stylistic assignment; these are archetypes, not surveyed reconstructions
of every individual facade.

Facades share instanced details and texture materials. Double-hung residential windows,
industrial multi-pane loft windows, and office transoms use the existing facade shader.
Cast-iron columns get capitals; tenements get lintels; townhouses receive framed entrances
instead of continuous retail storefronts. Brick/stone tint is less washed out. Existing
interior depth remains. Historic facades have fewer neon strips while modern commercial
buildings retain the stronger cyberpunk lighting.

The 2,000 / 6,000 relief-instance budget per detail chunk is unchanged; two shared
trim materials are added. No new dynamic lights or transparent facade layers.
Footprint/height, finite-mesh, stepped collision, bridge protection, landmark summit
and ammo-placement checks cover integration. Browser WebGL 2 unavailable: visual QA,
GLSL GPU compilation and FPS comparisons are not verified.

Architectural context:
- NYC Planning, SoHo/NoHo FEIS, chapter 7: https://www.nyc.gov/assets/planning/download/pdf/applicants/env-review/soho-noho/07-feis.pdf
- NYC Planning, East Village/Lower East Side FEIS, chapter 7: https://www.bers.nyc.gov/assets/planning/download/pdf/applicants/env-review/evles/07_feis.pdf

## Reference-led facade refinement (October 29)
The six supplied Chelsea/SoHo, LES, housing, Financial District and Midtown images
informed a second facade pass: dark bracketed cornices and layered tenement
lintels; rusticated office bases, framed lobbies and dark spandrels; restrained
housing entrances, canopies and AC sleeves. Existing instance materials and
2,000/6,000 relief limits remain in place. Footprints, heights, tiers, rooftop
props, bridge anchors and collision meshes are unchanged. Features apply on
exposed elevations; party-wall suppression is retained. This is procedural
architectural interpretation, not a surveyed reconstruction of each facade.
All-building geometry/profile tests, ammo placement and 192 bridge connections
passed. GPU visuals and frame times remain unverified in the WebGL-2-unavailable
browser environment.
