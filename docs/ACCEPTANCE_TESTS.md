# Acceptance tests

## Automated core tests

Run `npm test`. The current core suite contains 7 checks.

- [x] Clock advances in fixed increments and does not advance while paused.
- [x] Booking deducts exactly ₹120 once and adds one room keycard.
- [x] Insufficient funds block a reservation without changing wallet or inventory.
- [x] Weather event is emitted only when the weather state changes.
- [ ] Full browser end-to-end suite (not yet added).

## Manual browser acceptance — required before release

| ID | Test | Expected result | Current status |
|---|---|---|---|
| A01 | Open app on WebGL2 browser | Scene starts, no fatal error | NOT TESTED in browser here |
| A02 | Desktop WASD + mouse | Walk and look respond; no UI leakage | NOT TESTED in browser here |
| A03 | Mobile landscape controls | Joystick moves; right-side drag looks; UI taps do not rotate camera | NOT TESTED on device |
| A04 | Approach hotel and press E | Front door toggles and animates | SOURCE IMPLEMENTED; browser test pending |
| A05 | Face reception terminal and press E | Reception dialogue opens | SOURCE IMPLEMENTED; browser test pending |
| A06 | Reserve Room 201 | ₹120 deducted; one keycard issued; repeated booking blocked | SOURCE IMPLEMENTED; automated state tests |
| A07 | Change weather | HUD and environment state update | SOURCE IMPLEMENTED; browser test pending |
| A08 | Advance game clock | Sky/streetlights/NPC shift state follow same clock | SOURCE IMPLEMENTED; browser test pending |
| A09 | Save, reload | Wallet, booking, bag, player position, time and weather restore | SOURCE IMPLEMENTED; browser test pending |
| A10 | GitHub Pages workflow | Install, typecheck, build and deploy succeeds from repository path | WORKFLOW INCLUDED; GitHub run pending |
| A11 | Open lift panel | Clear disabled reason; no fake lift action | SOURCE IMPLEMENTED; browser test pending |

## Known boundaries

- The room reservation does not yet perform guest check-in or open Room 201.
- The elevator is deliberately disabled until floor graph, lift dispatch and occupant attachment exist.
- The restaurant, kitchen, tea recipe, housekeeping and full NPC task chain are roadmap items, not complete features.
- No real payment, login, cloud save, multiplayer or server-side economy exists on GitHub Pages.
