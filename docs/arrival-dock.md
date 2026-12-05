# Financial District arrival dock

The original harbor spawn is retained. The straight approach now passes east of Castle Clinton and ends approximately 23 m from the mapped State/Pearl junction, about 130 m farther along than the former nominal journey. The existing static obstacle checks still apply.

An 18 × 12 m weathered timber dock is generated at the resolved stop. Its 1.35 m deck uses the existing instanced planks, grain texture, wetness shader, piles and edge lights. Dock bounds and height feed player grounding, wood footsteps and the map. Four perimeter bollards have player collision. The open southern landing stays clear of the resident's walking route.

The existing homeless resident and HumanWalking clip are relocated to this dock; the existing Gram and ENSO characters are preserved. The resident's player collision, proximity visibility, swimming fallback and restart are retained. The arrival jet ski is placed beside the resolved stop and clear of the dock.

Validation: shipped city footprint and street-prop clearance, complete approach and stop, nearby ski berth, forward jump from the raft bow onto the dock, actual homeless GLB decode and two-minute grounded walking patrol, NPC collision/reset, and existing traversal/swimming/patrol regressions passed. No browser GPU visual or measured FPS validation was available in this environment; 60 FPS remains a target, not a measured guarantee.
