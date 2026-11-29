# Asset licenses and provenance

## Build 0.1.0

- No third-party character, vehicle, building or texture asset files are bundled.
- City buildings, hotel furniture, trees, NPC meshes, car meshes, weather particles and signage are generated from project-authored Three.js geometry/material code.
- Poster and hotel-sign textures are generated from canvas at runtime.
- UI uses system font fallbacks. No external font file is bundled.
- The project depends on Three.js (MIT), Vite (MIT), TypeScript (Apache-2.0) and Node type definitions for development. Their exact package versions are declared in `package.json`.

## Asset acquisition rule

Any later imported GLB, texture, HDRI, font, animation, sound or video must record stable asset ID, exact source URL, creator, license, attribution, download date, resolution/format, byte size, intended use and redistribution status. Unknown license remains UNKNOWN and the asset must not ship.
