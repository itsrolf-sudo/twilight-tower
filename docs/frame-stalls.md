# Runtime geometry construction

City façade details and street furniture now build through resumable generators. The city renderer advances at most 64 units, with a 1 ms cooperative time budget, per frame. Existing building shells remain visible until a complete detail group is ready. The bridge renderer uses a separate 1 ms / 64-unit batch and publishes complete LODs only. Collision registration remains independent of visual construction.

This is a soft CPU budget: a single indivisible geometry merge, bounds calculation, or GPU upload can exceed it. It is not a 60 FPS guarantee. The 80 m bridge fixture completed across 29 frames with a peak measured construction slice of 6.13 ms on the test host. Browser GPU timings were not measured.

Checks cover scheduler progress and limits, complete bridge LODs, persistent bridge support surfaces, finite geometry, and deterministic street detail output. Existing per-frame material clocks remain unchanged.
