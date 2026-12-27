# CU Boulder Sim campus upgrade

**Campus and interiors take priority over all city and social additions.** Use one scene metre per real metre. Check street and path alignment, door coordinates, floor heights and room dimensions against independent references. Keep unverified rooms and measurements marked as estimates.

The first playtest follows one student from a Leeds class to lunch at the UMC, then across Norlin Quad. It should work from the welcome screen with the keyboard alone. Someone familiar with campus should recognize the route before reading a label.

## What to play first

1. Open **Fly over campus** and choose Leeds. Watch the scale change from the roofs to the south steps. Walk the existing Leeds tour and return outside.
2. Skate a paved stretch. Try an ollie, a 360 flip at speed and a manual. Check that the map remains readable as speed changes. Step off at the UMC.
3. Enter through the north porch and look up at the atrium skylight. Turn left into the east corridor, pass through the arches on the right for lunch and carry the tray across to North Dining. Compare indoor faces at table distance with students outside.
4. Cross Norlin Quad and look back at the mountains. Check pedestrian behavior as you approach a group, pass a tree and stop near the library. Walk through the west doors into the reading room, pass the study tables and turn back toward the Quad.

## Branches and priorities

The [December 27 baseline](BASELINE_2026-12-27.md) is on `campus/interiors-and-pace`. The earlier playtest and realism preview remain available separately. Keep main and the public deployment unchanged.

| Order | Scope | How to judge it |
|---|---|---|
| 1 | Shared architectural materials, canopy shading and pedestrian behavior | Same camera at Leeds, Norlin, Macky, the Quad and the UMC. Check near detail, distant stability, movement and draw counts. |
| 2 | UMC and Leeds corrections | Review public maps and current photos alongside the model. Correct the first visible mismatch on each approach. Check both directions through every changed entrance. |
| 3 | Norlin Library | Prototype one verified public entrance and a continuous route to a recognizable study space. Check door width, stairs, occlusion, furniture, reading light and daylight from inside. |
| 4 | Rec Center, C4C, Engineering and ATLAS | Select the next walkable route by quality of public evidence and how well it connects existing paths. Give it one activity related to the building. |
| 5 | Folsom, arts, historic core and outer districts | Recheck game-day and everyday arrivals. Extend the same material, lighting and movement checks to each district. |

This is an editorial priority order based on the routes and activities in the game. Actual visitor counts have not been established. The local preview includes the first three rows, walkable areas at Hellems, C4C and the Rec Center, and exterior changes at Engineering. The Rec Center lobby uses pre-renovation photographs. At the UMC the grill is east of the atrium. The [floor plan](../src/interiors/umc/plan.ts) distinguishes surveyed points from estimates. Room boundaries can be off by about 5 m. The coffee counter is a game interaction. Baby Doe’s remains a closed storefront. Norlin M250 is open from the west, with E230 visible through the bay. See [UMC and Norlin](research/umc-norlin.md) and [academic buildings](research/academic.md). The Folsom gate vaults are included. Further district work remains proposed. See the [student life research](research/student-life.md) for evidence and uncertainties.

## Evidence and handoff

Use the [building inventory](research/inventory.md) to track coverage. A code may identify a wing or an apartment block. A research note does not establish that a building is playable. The [interior registry](../src/interiors/list.ts) defines the playable interiors.

For each new walk-in route record the public source, date or edition, what can be seen, and what remains inferred. Resolve a conflict in favor of the newer evidence for tenants and current names. Keep older plans for geometry only where still supported. Use the [photo brief](MAIN_CAMPUS_REFERENCES.md) to select real views. Keep reference images outside the build.

## Separate city previews

University Hill covers 13th Street and College Avenue. Its map stop faces The Sink. Downtown includes a walk from Boulder Creek to Pearl Street with map stops at the mall, courthouse and teahouse. These previews use separate branches based on the earlier campus build. The Sigma Nu lot is outside the Hill preview’s terrain. Joining the two city areas still requires reconciling ground meshes, walking limits and collision boundaries.

## Acceptance checks

- Rebuild the offline file, run the project checks and inspect browser errors. Check the same viewpoints and camera settings on each build. Draw counts measure rendering work and do not establish frame rate.
- Compare a standing view with a moving one. Watch for sparkling leaves, repeating stone, distorted faces, sliding feet and pedestrians abruptly changing direction.
- Test a keyboard-only arrival and reduced motion. Check map search, landing position, the route back out, and the original exterior view.
- Keep the earlier playable file available until the combined version passes. Record any visual regressions and hardware limitations with the results.

## University Hill and Boulder expansion

These are development targets. Verify them in the combined build before listing them as playable.

- Cross Broadway from the UMC, continue through the commercial blocks near 13th and College, and reach the Hill on foot or by skateboard. Check grades, intersections, storefront scale and map accuracy.
- Model [Sigma Nu Boulder’s Gamma Kappa chapter](https://sigmanuboulder.com/) using its public exterior references. Keep the existing Quad social separate. Label invented chapter activities as game scenarios. Verify the chapter location against the street network and make the arrival searchable.
- Follow the creek corridor toward downtown and Pearl Street. Check that the return route works, the map covers the whole path and distant scenery does not overwhelm the frame budget.
- Recheck trick timing, clothing and hair from the walking camera. Compare a street-level view with a campus approach before integrating each change.
