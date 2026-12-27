# A first Friday in Boulder

The local build includes a skippable aerial selector, a five-stop Leeds walk, the UMC atrium and dining areas, and Norlin’s west reading room. The [December 27 baseline](BASELINE_2026-12-27.md) includes the Rec, Hellems, C4C and Folsom routes and lists the remaining visual checks. The duck opening and vehicle ideas below remain proposals. The [play guide](../README.md) covers what works today.

## Give players a story they can show a friend

Open on a student standing on the Varsity Lake bridge. A duck takes off, the camera follows it above the trees, and the whole campus comes into view. Three places light up as the camera passes. Pick one to take control there, or skip straight to walking. Every stop has a way back to the overview.

**Try the overlook.** Choose Fly over campus, then Leeds. The camera descends from the southeast and hands control back on the south approach. Reduced motion keeps the still overview and skips the descent. Use Esc to return to the menu and fly again.

Test with a first-time player. In one minute, can they find a walkable building, get inside and come back out without keyboard coaching? In three, can they finish an activity and save a photo? Record where they hesitate. Try a Windows laptop with integrated graphics as well as a Mac.

## Let players choose how they cross campus

| Idea | First playable version | What makes it worth replaying |
| --- | --- | --- |
| Take the wheel | Borrow a campus electric cart at a marked bay. Drive a short delivery route to a game-day gate with steering, brake, reverse and chase camera. | Pick up the mascot costume, arrive before kickoff and see it appear on the sideline. Reward smooth stops and yielding. |
| Fly the Flatirons | Launch a small glider already airborne above East Campus. Bank through sight lines over the stadium, Old Main and the lake. Offer auto-level and a return button. | Catch a thermal, stay aloft without thrust and photograph a landmark through a wingtip camera. |
| Kittredge skate line | String together a passage, terrace turn and clean landing. Audit actual clearances before placing gates. | Race a translucent replay of your best run, stored locally. |
| Night bus | Select a stop from the seat and follow a lit route strip. Offer a skip to the stop. | A different passenger points out a nearby activity on each leg. |

Use the street widths in `src/rides/roads.ts` to shortlist a cart loop. Verify intersections, vehicle clearance, crossings and legal exits in the model before opening a road. A cart needs a swept body collision check, a recover button and a safe place to step out. The hoverboard's 34 m ceiling makes sense for the overview. A glider needs separate flight controls, distant terrain checks and a soft boundary before the world ends.

## Make the next door worth opening

Open the map from the UMC atrium and locate the grill, North Dining and the north exit. Close it and climb the stairs. The balcony route should brighten on the minimap. Reopen the map, choose Main Campus and check the outdoor legend returns. At Leeds, check the Koelbel west and south doors and both Rustandy exits.

1. **Leeds** is the quality reference. From the arched west porch, enter Koelbel and bear right into the corridor to the atrium. Check both directions through the threshold. The lobby layout is inferred from exterior details and accessibility information. Walk from daylight through the atrium into the café and library. Check that glass reads from both sides, the exposure settles gradually, shoes meet the stairs, and chairs leave a clear route. Give each room an interaction, starting with a study partner who saves a seat.
2. **UMC** opens from the north porch into its atrium at full size. Walk in and watch the light on the player as the doors open. Look up to the roof light, climb the grand stair to the balcony and look back down, then take the passage beside the stair. Turn east into the corridor. North Dining is on the left, with its stage at the far end, and the grill is through the arches on the right. Try all three orders and set each tray down at the empty booth by the west wall of North Dining. The walls of the atrium, the roof light and the north doors follow the survey. The stair, corridor, North Dining and grill were scaled from CU's schematic plan and can be about 5 m off. The balcony, upper floors, arches, doorways, furniture, menus and counter placement are guesses. `src/interiors/umc/plan.ts` marks each number. West Dining, Baby Doe's, East Dining, The Connection and the way out to the south terrace are closed fronts for now.
3. **Norlin Library** has one room behind the quad doors, M250. Walk in at a run and at a walk, circle the lounge, reach the bay window and go back out. Check the light in the doorway, the view of E230 through the diamonds and the porch through the west windows. What is measured and what is guessed is listed in the [photo brief](MAIN_CAMPUS_REFERENCES.md#norlin-library-inside). The next step is the way round the bay into E230, which needs a visit or a clearer plan.
4. **Hellems** opens from the north steps. Search for HLMS on the map. Walk through the main door, descend four steps and loop around the seating in the commons. Return by the same door. [CU's 2026 reopening report](https://www.colorado.edu/coloradan/2026/07/20/cu-boulders-hellems-building-reopens-after-renovation) documents the changed floor plan, new café and renovated Mary Rippon theatre. The entrance hall and skylights are estimates. The mural and hanging artwork are original interpretations.
5. **Recreation Center** opens at the plaza. Bear right around the desk and continue north through the gates to the climbing overlook. The [lobby reconstruction](REC_CENTER.md) uses photographs from before the 2026 renovation. The climbing hall is visible from the lounge.
6. **Fiske and Sommers-Bausch** become a night destination. Start under [Fiske's dome](https://www.colorado.edu/fiske/about), then find the same constellation outside at a simulated [observatory open house](https://www.colorado.edu/sbo/open-houses). Start with a single sky puzzle and an optional guided view.

Register each interior in `src/interiors/list.ts`. A room is ready when a player can walk in from the street, visit it from the map, leave by the visible exit and repeat without collision traps or duplicate geometry.

## Give friends a reason to come back

- **Farrand after dark.** Inspired by [WelcomeFest](https://calendar.colorado.edu/event/welcomefest_2026), let a pair of dancers recruit a crowd through six call-and-response moves. End on a group photo with an original light show. Offer visual cues with sound off.
- **Start the Folsom wave.** Time cheers to send a wave around the bowl. The scoreboard switches to a wide shot as the last section joins. Reuse the game-day crowd and social timing.
- **Three shots before sunset.** Frame Macky's arches, the lake ducks and Fiske's dome. Check angle and visibility when the shutter clicks. Assemble a locally saved postcard strip. Let friends share the same three prompts via a challenge link without uploading photos.
- **Club fair relay.** Pick an interest on the quad, meet a fictional student, then follow them to a short activity. A campus visitor can choose an untimed orientation route with the same stops.

## How to check a building

Use the [reference inventory](MAIN_CAMPUS_REFERENCES.md), [CU public map](https://www.colorado.edu/map/) and [city footprints](https://gis.bouldercolorado.gov/ags_svr3/rest/services/pw/BuildingFootprints/MapServer) together. The [city LiDAR index](https://gis.bouldercolorado.gov/ags_svr1/rest/services/general/LiDARTileIndex/MapServer) lists 2013 and 2020 surveys. Neither captures the Hellems renovation. [CU's Space Information Map](https://www.colorado.edu/space-optimization/resources/space-information-map-sim) has controlled access. Only use plans authorized for this purpose. No current, openly reusable full-campus 3D replacement was verified.

For each pass, record the source date, camera location and view direction. Compare the same eye-level view at the approach, threshold and inside turn. Match the silhouette, entrance position and grade before window details. Mark unseen sides as estimates. Keep reference photographs out of the build and repository. Prioritize Kittredge West and the uphill side of Fiske, where the inventory identifies coverage gaps.


## Skateboarding and movement checks

- On a paved straightaway press **X**, push with **W**, then try **1** through **4**. A stationary 360 flip should give a speed hint. At speed, catch the board with a second tap just before landing.
- Roll into a manual with **C** and correct the balance with **W** and **S**. Release **C** before stepping off. The minimap should return to walking scale.
- Walk, sprint, stop halfway through a step and reverse direction. Check the heel settling against the ground. At the UMC watch the diners’ hands at the table edge.
