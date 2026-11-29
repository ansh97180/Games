# Performance budgets — hypotheses and measurement plan

No target-device benchmark has been collected for this delivery. The numbers below are investigation targets, not measured results or universal device guarantees.

| Metric | Low mobile investigation target | Desktop investigation target | Current implementation |
|---|---:|---:|---|
| Render pixel ratio | cap 1.35 | cap 1.8 | Configured caps |
| Visible triangles | 0.5M–1.5M | 3M–8M | HUD reports renderer triangle counter |
| Draw calls | profile actual scene; aim to reduce repeated objects | profile actual scene | HUD reports draw calls |
| Active fully animated NPCs | 4–10 initial target | 10–30 initial target | 4 procedural NPCs |
| Shadow map | 768–1024 | 1536 | Dynamic quality setting |
| World cell streaming | benchmark 256 m and 512 m | benchmark 256 m and 512 m | Not implemented |
| CPU/GPU frame time | measure p95 and 1% lows | measure p95 and 1% lows | Not measured here |

## Current budget controls

- Browser DPR is capped to limit fill-rate cost.
- Low/high quality changes DPR and directional shadow map size.
- The world is a single compact authored cell for this milestone; no multi-kilometre streaming is claimed.
- Rain uses a bounded point pool rather than unbounded particle creation.
- Repeated city windows and tree foliage/trunks are grouped into instanced meshes.
- Collision uses simple 2D proxies instead of render-mesh collision.

## Required next profiling work

Measure low-end Android landscape, mid-range Android landscape, desktop integrated GPU and desktop discrete GPU. Record device/browser/GPU, resolution, quality, scene seed, NPC/traffic counts, render triangles, draw calls, CPU frame-time p50/p95/1% low, GPU frame-time p50/p95/1% low and memory under rain/crowd/traffic/interior stress tests.
