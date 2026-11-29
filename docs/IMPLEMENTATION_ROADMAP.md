# Implementation roadmap

## Milestone 0.1.0 — first playable district and hotel lobby

Status: **PARTIAL / PLAYABLE SOURCE CREATED; local production build not verified**.

- [x] Three.js + TypeScript + Vite source structure.
- [x] WebGL2 renderer baseline, responsive HUD, mobile landscape control layout.
- [x] Procedural central district, hotel lobby and generated signage.
- [x] One authoritative fixed-step world clock and synchronized day/night lighting.
- [x] Scheduled weather states and rain presentation.
- [x] Named NPC profiles, shift state and route movement.
- [x] Shared interaction discovery/availability/command path.
- [x] Reception reservation transaction, wallet and inventory update.
- [x] Versioned IndexedDB save adapter with localStorage fallback.
- [x] GitHub Pages deployment workflow and relative base path.
- [ ] Verify production Vite build in an environment that can install npm dependencies.
- [ ] Browser/device acceptance run on Android landscape and desktop.

## Milestone 0.2 — complete hotel guest path

- Complete multi-floor building data: floors, rooms, room IDs, door permissions, stairs and lift graph.
- Actual lift state machine: dispatch queue, target floors, door interlocks, cabin occupancy and player/NPC attachment.
- Room 201 interior, keycard access, bathroom fixtures, lights, windows and save state.
- Check-in/out state, invoices, receipts, duplicate-booking prevention and recovery tests.
- Restaurant host/table/queue, order tickets, kitchen stations and the tea workflow.
- Concierge luggage task and housekeeping task queue with anchor reservations.
- Audio event layer and accessible dialogue subtitles.

## Milestone 0.3 — systemic city block

- Typed road/pedestrian graph, traffic signals, crossings, parking and route-aware traffic.
- More businesses with opening hours, staffing, stock, services and queues.
- NPC schedules, needs, social routines, indoor/outdoor navigation, offscreen coarse simulation and emergency response.
- Phone contacts, job board, local map routes, inventory actions, deliveries and player settings.
- Vehicle enter/exit, seats, wheel state, driving controller, surface grip and repair.

## Milestone 0.4 — environment, water and optimization

- Wind, puddles, wet surface response, vehicle spray, wipers, ocean/river/pool water and swimming.
- LOD tiers, chunk streaming, instancing, texture streaming and memory eviction.
- Performance profiles and device benchmark matrix, with p95/1% low frame-time reporting.
- Worker tasks for bounded procedural world generation and navigation preprocessing.
- Rapier integration only after fixed-step/WASM/collision/character-controller tests.

## Milestone 1.0 — expanded world target

- District authoring system that can expand toward the 24 km × 24 km envelope.
- All requested place archetypes and data-driven place feature matrices.
- Multiple careers, property/ownership, crafting/recipes, emergency services, transport and civic destinations.
- Verified human/vehicle models and animation assets with clear redistribution rights.
- Full mobile and desktop acceptance, static-hosting release checks and performance evidence.

A feature moves to COMPLETE only after its acceptance test passes. A task written here is not an implemented feature.
