# Research and implementation notes

## Source specifications

This project was started from the two supplied prompt files:

- `Saras_Open_World_25K_Deep_Implementation_Master_Prompt.txt` — Version 1.0, browser-first existing-project upgrade specification; target stack Three.js, TypeScript, Vite, WebGL2, GLSL and CSS; target world envelope 24 km × 24 km; mobile landscape is first-class.
- `Saras_Open_World_Unified_RealTime_Master_Prompt_v2.txt` — Version 2.0, consolidated system architecture and consistency requirements; one authoritative clock/state model, fixed-step simulation, typed interactions, vertical-slice development, and explicit GitHub Pages/static-hosting limitations.

No game source repository, package manifest or existing game ZIP was supplied. Consequently this delivery is a new implementation from scratch rather than a claim that an unknown pre-existing project was inspected or preserved.

## Implementation choices

- Version 1.0's large-world dimensions are treated as a long-term target, not as a claim that a 576 km² world is already authored or resident in memory.
- Version 2.0's first vertical-slice direction is used: begin with a functional hotel and its reusable building/NPC/clock/interaction/state contracts.
- This milestone uses original procedural meshes and generated sign textures so it can run without downloading unverified models or textures.
- The baseline renderer is Three.js WebGL2. WebGPU, real ray tracing and real-time ray tracing are not claimed.
- No Rapier package, Web Worker pipeline, Web Audio system or online backend is claimed in this milestone.

## Dependency source notes

Initial package pins in `package.json` use the npm stable package releases visible during project creation: Three.js 0.187.0, Vite 8.4.0 and TypeScript 7.0.2. Exact direct dependency versions are pinned in `package.json`. A generated npm lockfile is not included because the package registry could not be reached from this environment; GitHub Actions runs `npm install` from the exact direct versions.
