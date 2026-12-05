# Dusk lighting and water refinement

The reference-guided pass balances cooler ambient illumination with warm direct sun, reduces the orange horizon peak, and lifts cloud-shadow colors toward mauve. Sun direction, shadow-map budgets, wave displacement and buoyancy remain unchanged.

The water uses a stronger resolved ripple normal, slightly broader roughness filtering and restrained green-blue absorption. At high detail, two additional filtered samples form a normalized vertical reflection footprint within 160 m; the low setting keeps its original sampling cost. The shared sky palette also updates the water fallback.

The Lower East Side landing now contributes its actual solid geometry and authored lamp-lens colors to the existing reflection scene as one static merged batch, visible within 300 m. It adds no light, render target or capture pass. Clipping, camera synchronization, quality selection and underwater occlusion use the existing pipeline.

Validation: ocean foundation, water projection, reflection cadence, harbor reflections, fishing boat and local dock reflection tests passed. The updated fragment shader compiled through the available Mesa OpenGL compiler. These checks do not establish live visual equivalence or GPU frame rate; browser QA was unavailable.
