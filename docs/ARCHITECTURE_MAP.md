# Architecture map — Build 0.1.0

```text
Browser inputs (keyboard / mouse / touch)
              │
              ▼
       InputController ───────────────┐
              │                      │
              ▼                      ▼
       Player movement         InteractionSystem
              │                      │
              ▼                      ▼
       CollisionWorld          Target command/result
              │                      │
              └──────────┬───────────┘
                         ▼
                Authoritative GameState
                ├── wallet / booking / bag
                └── snapshot / restore
                         ▲
                         │ typed events
EventBus ◄──── WorldClockSystem ───── WeatherSystem
                         │                 │
                         ▼                 ▼
                 NPCSimulationSystem   Environment renderer
                         │                 │
                         └────────┬────────┘
                                  ▼
                         Three.js scene/render
                                  │
                                  ▼
                       HUD reads state/results
                                  │
                                  ▼
                     SaveSystem (IndexedDB / localStorage)
```

## Ownership contracts

- `WorldClockSystem` owns game-time progression and fixed-step cadence. In this milestone 1 real second advances 1 game minute at speed 1.
- `WeatherSystem` owns the current weather state and its deterministic schedule/manual override.
- `GameState` owns wallet, booking and inventory. A booking command validates funds and commits the change once.
- `NPCSimulationSystem` owns named NPC profiles, shift state, route waypoint and procedural movement.
- `InteractionSystem` discovers a visible target and runs its availability check before the domain command.
- `GameRenderer` visualizes the clock/weather and scene. It does not own booking, wallet or NPC work decisions.
- `SaveSystem` stores versioned local state. The browser UI is not an alternate owner of domain facts.

## Current simplifications

The first district uses deterministic authored geometry and axis-aligned collision proxies. It does not yet have streamed 256 m / 512 m cells, an indoor portal graph, a road lane graph, Rapier bodies, worker scheduling or authoritative server state.
