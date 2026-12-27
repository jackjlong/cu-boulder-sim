# Academic landmarks: public rooms, connections and arrival routes

Research date: December 27, 2026. Compared with source at `d7bc74a`. This is a research note only. No model, map or data file was changed.

## What to fix first

1. **Leeds west doors.** CU sends library visitors through the west and south sides of Koelbel. The game opens only the south doors, and the map discards the two mapped west doors.
2. **Engineering arrival.** CU's plan marks a west and a south entrance on the first floor. The map guide ends at a different point, about 26 m east of the west entrance.
3. **The Rustandy to Engineering crossing.** It is real and public-facing, and the game shows it as a locked door. The rooms on the Engineering side need better evidence before they are built.
4. **Old Main.** The restoration changed the site, and the north and south stairs were still being worked on this fall. The Heritage Center has closed and will not return to the third floor. Check the current stairs before touching the model.
5. **Hale.** The north entrance was being rebuilt in 2025 and 2026. The model has the stairs from the 2020 scan.

## How to read this

- **High** means a current CU page or plan states it directly. **Medium** means the source is older, indirect, or needs interpretation. **Low** means a lead to check.
- "Model" facts come from reading source. Nothing was rendered or walked for this note.
- Coordinates are scene metres: x east, z south.
- No facade photographs were studied in this pass. Visual notes marked "model" repeat what the builders already record from photographs and the 2020 scan. They are not a second check.
- Only public entrances, lobbies, galleries, cafes, libraries and performance spaces are covered. Offices, labs, service areas and building security are left out on purpose.
- Direct page requests used `photo-measure/1.0`. Search queries went through the search tool, whose user agent cannot be set. No photographs were added to the repository.
- `HANDOFF.md` is not tracked in git, so it is missing from this worktree. The copy in the main checkout was read instead.

| Building | Interior in game | Main correction | Confidence | Priority |
| --- | --- | --- | --- | --- |
| Koelbel / Leeds | Yes | Restore the west arrivals | High | 1 |
| Rustandy | Yes | Finish the crossing to Engineering | High that it exists, low on rooms | 2 |
| Engineering Center | No | Aim the guide at the west entrance | High on the entrance, medium on the exact point | 1 |
| Old Main | No | Recheck stairs, retire Heritage Center label | High | 1 for facts, 3 for rooms |
| Macky | No | Add the ramp west of the main entrance | High that it exists, low on its shape | 2 |
| ATLAS | No | Lobby under the glass tower | High | 3 |
| Visual Arts / Art Museum | No | Make the museum entrance readable | High | 3 |
| Hellems | No | Lobby with a view to the theatre | High on concept, low on plan | 3 |
| Norlin | No | Keep the west and east doors on different floors | High | See the UMC and Norlin note |
| Hale | No | Recheck the north stairs | Medium | 2 |

## 1. Koelbel Building, Leeds School of Business

**Public interior**

- The 2007 floor guide puts the library, student lounges and classrooms on floor 1; the commons, cafe and suites on floor 2; classrooms and team rooms on floor 3; and faculty offices on floor 4. [L1] Later work changed some uses, so do not copy that room list as current.
- The business library is on floor 1. CU's route from the west and south entrances is: elevator on the southwest side, floor 2 down to floor 1, then the hallway north. [L2]
- The student tour calls the Koelbel Atrium the heart of the school, just down the stairs from Undergraduate Student Services, with international flags around it. [L3]
- Renovation of the graduate, undergraduate and Opening Doors to Achievement spaces was completed in 2024. Classrooms were upgraded in summer 2025. [L4]
- Violet Peak runs the cafe, "on the 2nd floor in the Rustandy wing". The same page says a second Violet Peak spot is coming to the atrium. [L5]

**Arrival**

- The address is 995 Regent Drive, with short-term parking along Regent Drive. [L6] In 2007 CU described visitor parking in front of the main entrance. [L1]
- The library page confirms "several doors along the west and south sides". [L7]

**Against the model**

| Item | Finding | Action |
| --- | --- | --- |
| Floor stack | `openings.ts` has the library on `one`, main floor and cafe on `two`. This agrees with CU. | Keep |
| South doors | Open, on floor 2. Agrees with CU. | Keep |
| West doors | `site.json` maps main doors at (608.61, 348.52) and (605.04, 297.7). `interior/index.ts` has no matching doors. `map.ts` replaces mapped entrances with interior doors, so the guide ignores both. | **Correct.** Open one west route, or keep the mapped west doors as outside destinations |
| Atrium | `atrium.ts` is solved from 2007 photographs and one from 2025. | Check against photographs taken after the 2024 work before adding detail |
| Flags | No flags are named in the atrium source. | Add plain, generic flags after a photo check. The source is from 2021 |
| Step-free route | CU's library directions depend on elevators. The model has closed lift blocks and no usable elevator. | Show elevator doors and signs first |

**Confidence:** high on floors and entrance sides. Low on which mapped west door is the best everyday entrance.

**Unknown:** what lies directly inside each west door, the current atrium furniture, and whether the second cafe has opened.

## 2. Rustandy Building

**Public interior**

- Opened in January 2021 as a physical link between Koelbel and the Engineering Center. It has an innovation hub, a 200-seat auditorium and active-learning classrooms. [R1]
- The student magazine calls the west entrance a "grand entrance" into the Olson Atrium, an open hall with a large video board. [R2]
- Stairs from the hub lead to the Anschutz event space. The Caruso Connection is beside it, and the auditorium is on the far side, **on top of the renovated computer science wing**. [R2]
- The architect was Anderson Mason Dale. Its brief describes a gateway that is transparent inside and out, with a new terrace. [R3]
- From the east or west entrance, CU's step-free library route goes up from floor 1 to floor 2, through the cafe, then down by the elevator across from the Deming Center. [L2]

**Against the model**

| Item | Finding | Action |
| --- | --- | --- |
| East and west doors | Both open into the hall. Agrees with CU. | Keep |
| Hall, cafe, lounge | Hall at -9.95, cafe at -8.05, Caruso lounge at -4.05. The order agrees with the published route. | Keep |
| Floor names | CU calls the entry hall floor 1 and the cafe floor 2. The library's floor plan page instead says "Rustandy building (second floor)". [L7] | Use floor 1 for the hall, following the detailed route |
| Engineering doors | `olson.ts` draws two shut doors marked "Engineering" at the north side of the lounge. | Correct place to extend from, once the far side is documented |
| "Bridge" volume | `rustandy.ts` treats x 621.5 to 638.45, z 235.7 to 263 as a bridge. Its size and place suggest it includes the auditorium. | Check against a plan. If right, rename it in comments. **Do not add a second auditorium block** |
| Open passage | Kept walkable at ground level under the crossing. | Keep |

**Confidence:** high that the crossing exists and joins the upper level. Medium that the modelled bridge contains the auditorium: this is an inference.

**Unknown:** the shape of the lobby outside the auditorium, the exact floor change into Engineering, and hours when the crossing is open.

## 3. Engineering Center, ITLL and Discovery Learning Center

**Public interior and connections**

- CU's 2013 to 2014 first-floor plan shows the west entrance opening into a lobby beside the office tower, with two courtyards north and south of it. It says the west and south entrances are on the first floor and the east entrance is on the first basement floor. [E1]
- The same plan shows a continuous indoor loop: Electrical to the Discovery Learning Center, south to ITLL, and west to the Civil wing. The loop encloses Herbst Plaza. [E1]
- Computer Science advises using the west entrance on the first floor, with elevators immediately to the left. [E2]
- Violet Peak has two counters, in the Main Lobby and the South Lobby. [E3]
- The lobby was remodelled in 2017, with an expanded coffee bar. [E4]
- The North Wing and North Tower were rebuilt from 2021 to 2023, with a new east entry. [E5]
- ITLL's public character comes from two large learning plazas and exposed building systems. [E6]

**Distinctive features**

The complex dates from the mid-1960s, by William Muchow with Pietro Belluschi and Sasaki, Walker. The student magazine describes a fragmented brutalist group around open courtyards, shaped to reflect the mountains behind. [E7] The model's rough concrete, sandstone panels and steep tile sheds are consistent with that.

**Against the model**

| Item | Finding | Action |
| --- | --- | --- |
| Map arrival | `sites.json` gives the tower one main entrance at (632.85, 164.82). OpenStreetMap also has main entrances at (606.4, 165.9) and (618.9, 164.8). [E8] The model's west lobby doors are at about (608.4, 164.3). | **Correct** the guide to stop outside the west doors |
| South entrance | Plan and OpenStreetMap agree on one near (630.4, 237.0). Rustandy now covers that spot, and the magazine says a former exit there became an enclosed space. [R2] | Do not reopen the old door. Find the current one |
| Indoor loop | The outside models include the arm to Civil, the ITLL to DLC bridge, and the DLC west arm toward Electrical. | Keep all three. They match the plan |
| North Wing | The model has large glazed doors on the east side at (696.1, 84.35), drawn from CU's 2022 drawing. | Keep. Consistent with the new east entry |
| Two builders | The live halls are `src/halls/engineering*.ts`, `itll.ts` and `dlc.ts`. No game file imports `src/engineering.ts`; a scan script does. The reference brief still calls it the live model. | Update that brief later. Do not edit the old builder by mistake |

**Confidence:** high on the west entrance and lobby. Medium on the loop, because the plan is over ten years old. Low on the current south entrance.

**Unknown:** the current lobby layout, and which parts of the loop are open to visitors. A [2021 college map](https://www.colorado.edu/engineering/sites/default/files/attached-files/engineering_center_map_2021_update.pdf) appears in search with a "Rustandy Connector" on the 2nd floor, but the file now returns 404. Treat that as a lead.

## 4. Roser ATLAS Center

**Public interior**

- The main lobby entrance is directly below the glass tower. The Black Box studio is two floors down on level B2, by stairs or elevator. [A1]
- The building has 66,000 sq ft and opened in 2006. It holds classrooms, a makerspace, study areas and a cafe. [A2] CU's cafe list names Fen's Cafe in ATLAS. [L5]
- The Black Box is two storeys high and 2,700 sq ft. It takes scheduled tours but **not drop-in visits**. [A3]

**Arrival and features**

- CU's directions: park at the Euclid garage and walk less than a block north. ATLAS stands across 18th Street from the Power House, where 18th bends into Colorado Avenue. It shares a building with the CU Art Museum. [A1]
- CU tells visitors to look for the tower, "colorfully lit at night". [A1]

**Against the model**

- `atlas.ts` has doors on the north and east faces under the corner tower, close to the mapped entrance at (96.14, 102.85). This agrees with CU. **Keep.**
- The shared wall with the museum also agrees. **Keep.**
- The lantern part has no night color of its own in `atlas.ts`. If the game gains a night view, a changing color there is the most recognizable addition.
- The west and south sides are already marked as partly or wholly guessed. This research does not improve them.

**Confidence:** high on lobby, level and arrival. **Unknown:** cafe position, lobby stair layout, and tower light colors.

## 5. Visual Arts Complex and CU Art Museum

**Public interior**

- The complex holds the Department of Art and Art History and the museum. Visiting artist lectures use auditorium 1B20 on the lower level. [V1]
- The museum is free and open Tuesday to Saturday, 10 to 4, with closures on its page. Food is allowed in the lobby and not in the galleries. [V2]
- An older CU visitor page describes a large plaza before the south-facing entrance, with the museum building on the right and a large glass entrance lobby. [V3]

**Arrival**

From the Euclid garage at Euclid and 18th, walk north to the plaza. [V2, V3] The nearest stop listed for the complex is Colorado and 18th. [V1]

**Against the model**

| Item | Finding | Action |
| --- | --- | --- |
| Plaza order | Coming from the south, the arts building is on the left and the museum on the right. The models agree. | Keep |
| Museum entrance | The mapped door is at (61.23, 164.24), in the glass corner. `artMuseum.ts` draws tall glazing there, with no separate door leaf. | **Add readable doors** after a photo check |
| Upper link | The link between the buildings is modelled with open space below. A 2007 review describes a studio building and a museum building. [V4] | Keep |
| Unseen sides | The arts building's west side, and the museum's east side and north wall, are marked as guesses. | Leave as guesses |

**Confidence:** high on the public arrival. **Unknown:** the gallery plan, and whether visitors can use the upper link. Do not invent an indoor route from the museum to ATLAS just because they share a wall.

## 6. Old Main

**Current state**

- CU's report through September 30, 2026 says the restoration reached substantial completion in winter 2025 and most site work was done in summer 2026. Work on the **north and south stairs** continued this fall and winter. Roof replacement was still being considered. [O1]
- The third floor is being given to the College of Arts and Sciences. The Heritage Center will not return there and was looking for a new home. [O2] The CU calendar still lists it on the third floor, which is out of date. [O3]
- Spiral stairs on the east side were scheduled for removal in January 2024. They were added in the 1980s. [O2]
- The chapel is the main public room to consider. It was rotated 90 degrees in the 1980s. [O4] It was still listed as a Chapel Theatre in 2023. [O5]

**Distinctive features**

Three-storey red brick from 1876, with a tall mansard tower. [O6] The sandstone base had few original beaded joints left, and CU planned to rebuild them. [O2]

**Against the model**

| Item | Finding | Action |
| --- | --- | --- |
| Window and door color | `oldMain.ts` already uses olive frames from photographs of December 2025. | Keep |
| North and south steps | Taken from the 2020 scan. CU was changing or repairing both in late 2026. | **Hold and recheck** once work ends |
| East spiral stairs | The builder has no named spiral stair. | Keep it out |
| Heritage Center | The source names an outer door after it. No player-facing label was found in the map or tours. | Do not add a museum interior. Rename the comment when the file is next edited |

**Confidence:** high on project status. Low on how the finished stairs look. **Unknown:** when the public can use the chapel, and the Heritage Center's new address. CU's closure page still gives 2026 for reopening. [O7]

## 7. Macky Auditorium

**Public interior**

- The west lobby has the evening box office and the elevator to the Balcony and Loge I level. The east lobby is the usual place for will call. [M1, M2]
- The Macky Gallery is at the rear of the hall. Upper Loge II seats are reached only by stairs. [M2]

**Arrival and features**

- The front entrance ramp is on the **west side of the main entrance**. A second ramp serves the stage area by arrangement and should stay out of the visitor route. [M2]
- The front coordinates CU gives, 40.009722, -105.272762, convert to about (-162, -116) in the scene. [M3] The mapped entrance is at (-163.46, -119.56). They agree.
- Gove and Walsh were asked to combine features of European and American buildings into "something different". [M4] The visible result is red sandstone, battlemented corner towers and slightly taller eight-sided turrets. [M5]

**Against the model**

- Twin towers, turrets, battlements and the front entrances are present in `macky.ts`. **Keep.**
- The file has front and side steps but no named ramp. **Add the west front ramp** after measuring it from a photograph. The published text gives only its side.
- The east side and west wing copy the measured sides, and the north end is plain. These are already marked as guesses.

**Confidence:** high on lobby uses and ramp side. **Unknown:** ramp shape, lobby finishes and the gallery's exact depth. A first interior could be the two lobbies, gallery and hall, with backstage closed.

## 8. Other landmarks

### Hellems Arts and Sciences

- Occupied again on January 8, 2026 and formally reopened on April 10. [H1, H2] The theatre rebuild is complete, but finishing work, including doors, was planned through winter break 2026. [H1]
- The old dean's office wall at the north entrance was designed to come out, making an open lobby with a view to the Mary Rippon Theatre. Part of the lobby floor was removed to join the first and second floors. [H3, H4]
- Accessible entrances were planned to go from one to four. [H3]
- **Model:** north, east and side doors sit close to the mapped entrances. Keep them until the last doors are installed. The north door has steps, so find which four entrances are step-free before drawing an accessible route.
- **Best future interior:** north door, two-level lobby, view to the theatre, then the court. High confidence in the idea, low in measurements. The cafe is confirmed, but its place in the building is not. [H2]

### Norlin Library

- Both the west and east entrances allow wheelchair access. The east side has the service desk and leads to Norlin Commons. [N1]
- CU places the Security office on the second floor, directly east of the west entrance. [N2] So the quad side enters on floor 2, while the lower east side serves the Commons.
- **Correction for any interior:** do not join the west and east doors with one flat floor. The model's terrace at 1.6 is the floor 2 arrival. Leave detailed rooms to the separate UMC and Norlin research.

### Hale Science

- A June 2026 conference tour page says the grand entry stair was being rebuilt while the building above was held up temporarily. [K1] A CU facilities list seen only in search results gives the north entrance dates as May 2025 to summer 2026. Its file link returned 404.
- **Model:** `hale.ts` builds the north stairs from the 2020 scan. Recheck before adding detail. Medium confidence, because completion is not confirmed.

### Chemistry and Applied Mathematics

- Under construction on the Business Field beside Leeds. CU reported topping out on September 23, 2026. The field is due to stay fenced until June 2, 2027. [C1]
- **Model:** `chap.ts` shows an unfinished frame based on June 2026 photographs, and the area is fenced. That suits a 2026 campus. Recheck the outside before the 2027 opening. Do not route players across the open field.

### Not researched here

Guggenheim, Eaton Humanities, Ketchum, Ekeley, Muenzinger, Duane, JILA, Benson, Imig and Wolf Law. They need their own pass. Nothing here confirms or corrects them.

## Implementation order

1. **Arrivals.** Keep or open a Leeds west door in the guide, and move the Engineering stop to the west entrance. Test both from Regent Drive and Norlin Quad.
2. **Time-sensitive exteriors.** Get current photographs of the Old Main stairs, the Hale north entrance and the Macky ramp. Measure, then edit.
3. **Leeds west room.** Add the shortest documented route from one west door to the atrium or cafe spine. Mark guessed partitions.
4. **Rustandy crossing.** Confirm the auditorium volume and far-side floor. Then open the Caruso Connection to a small Engineering lobby.
5. **One new interior.** ATLAS is the best small candidate: a clear entrance, a strong landmark and a public lobby. Hellems has the stronger story but needs a current plan. Macky is the largest job.
6. **Later.** Museum lobby, then Engineering's indoor loop.

Before each step, collect one dated photograph of the approach, one of the doorway and one from just inside. Keep them outside the repository.

## Sources

All pages were read on December 27, 2026 unless marked.

**Leeds and Rustandy**

- [L1] CU Boulder Today, [Koelbel dedication and floor guide, 2007](https://www.colorado.edu/today/2007/10/14/cu-boulder-leeds-school-business-dedicates-expanded-renovated-koelbel-building-oct-19-gov)
- [L2] University Libraries, [Accessibility services](https://libraries.colorado.edu/services/accessibility-services)
- [L3] Leeds Ambassadors, [Building tour, 2021](https://www.colorado.edu/business/leeds-ambassadors/blog/2021/04/05/building-tour-blog)
- [L4] Leeds, [Award-winning design, November 2025](https://www.colorado.edu/business/news/2025/11/18/celebrating-koelbel-building-future-leeds)
- [L5] CU Real Estate Services, [Violet Peak, Koelbel](https://www.colorado.edu/res/cafes/violet-peak-koelbel)
- [L6] Leeds, [Map, directions and parking](https://www.colorado.edu/business/about/map-directions)
- [L7] University Libraries, [Business Library floor plans](https://libraries.colorado.edu/libraries-collections/business-library/business-library-floor-plans)
- [R1] CU Boulder Today, [Rustandy opens, 2021](https://www.colorado.edu/today/2021/01/25/connecting-business-and-engineering-rustandy-building-officially-opens)
- [R2] Colorado Engineer, student magazine, [Bridging the gap, November 2020](https://www.colorado.edu/studentgroups/colorado-engineer/2020/11/30/bridging-gap-between-business-engineering). Written just before opening
- [R3] Homeworlddesign, secondary, [Project description](https://homeworlddesign.com/rustandy-building-business-and-engineering-innovation-hub-at-the-university-of-colorado)

**Engineering**

- [E1] CU, [First-floor layout, 2013 to 2014 (PDF)](https://www.colorado.edu/even/sites/default/files/attached-files/engineering_center_evenmap.pdf)
- [E2] Computer Science, [Directions](https://www.colorado.edu/cs/contact-us/directions)
- [E3] CU Real Estate Services, [Violet Peak, Engineering Center](https://www.colorado.edu/res/cafes/violet-peak-engineering-center)
- [E4] Engineering, [Lobby facelift, 2017](https://www.colorado.edu/engineering/2017/05/18/3-things-know-about-lobby-facelift). Written before the work was finished
- [E5] Facilities Management, [North Wing renovation](https://www.colorado.edu/fm/engineering-center-north-wing)
- [E6] CU Boulder Today, [ITLL dedication, 1997](https://www.colorado.edu/today/1997/04/06/unique-17-million-engineering-facility-be-dedicated-cu-boulder)
- [E7] Colorado Engineer, student magazine, [Architectural origins, 2021](https://www.colorado.edu/studentgroups/colorado-engineer/2021/06/01/architectural-origins-engineering-center)
- [E8] OpenStreetMap entrance nodes, secondary, [2156740960](https://www.openstreetmap.org/node/2156740960), [2261042968](https://www.openstreetmap.org/node/2261042968) and [2156022785](https://www.openstreetmap.org/node/2156022785). © OpenStreetMap contributors, ODbL

**ATLAS and Visual Arts**

- [A1] ATLAS, [Directions and parking](https://www.colorado.edu/atlas/directions)
- [A2] ATLAS, [About](https://www.colorado.edu/atlas/about-atlas-institute)
- [A3] ATLAS, [B2 Center](https://www.colorado.edu/atlas/b2)
- [V1] CU calendar, [Visual Arts Complex](https://calendar.colorado.edu/visual_arts_complex)
- [V2] CU Art Museum, [Visit](https://www.colorado.edu/cuartmuseum/visit)
- [V3] Shakespeare at CU, [Plan your visit](https://www.colorado.edu/shakespeareatcu/plan-your-visit). An older exhibition page
- [V4] Westword, secondary, [Visual Arts Complex, 2007](https://www.westword.com/arts-culture/visual-arts-complex-5091948/). Written before construction

**Old Main and Macky**

- [O1] University of Colorado, [Capital construction report, third quarter 2026 (PDF)](https://www.cu.edu/doc/261029combined-capital-construction-report-final-q3-2026pdf), Old Main page
- [O2] Facilities Management, [Old Main repairs](https://www.colorado.edu/fm/cone-zone/old-main-preservation)
- [O3] CU calendar, [Old Main](https://calendar.colorado.edu/old_main)
- [O4] Coloradan, [Old Main renovation, 2023](https://www.colorado.edu/coloradan/2023/07/10/old-main-renovation)
- [O5] CU Boulder Today, [Regents approve restoration, 2023](https://www.colorado.edu/today/2023/11/08/regents-approve-restoration-project-historic-old-main-building)
- [O6] SAH Archipedia, secondary, [Old Main](https://sah-archipedia.org/buildings/CO-01-BL22.1)
- [O7] Alumni Association, [Museum closure](https://www.colorado.edu/alumni/stories/heritage-center/museum-closure)
- [M1] Macky, [FAQ](https://www.colorado.edu/macky/faq)
- [M2] Macky, [Accessibility](https://www.colorado.edu/macky/your-visit/accessibility)
- [M3] Macky, [Directions](https://www.colorado.edu/macky/your-visit/directions)
- [M4] Macky, [History](https://www.colorado.edu/macky/about/history)
- [M5] SAH Archipedia, secondary, [Macky Auditorium](https://sah-archipedia.org/buildings/CO-01-BL22.2)

**Other landmarks**

- [H1] The report in [O1], Hellems page
- [H2] Coloradan, [Hellems reopens, July 2026](https://www.colorado.edu/coloradan/2026/07/20/cu-boulders-hellems-building-reopens-after-renovation)
- [H3] CU Boulder Today, [Hellems upgrades, 2024](https://www.colorado.edu/today/2024/11/22/hellems-renovation-features-multiple-upgrades-enhance-sustainability-inclusivity). Describes plans, not the finished building
- [H4] Facilities Management, [Hellems renovation](https://www.colorado.edu/fm/cone-zone/hellems-renovation)
- [N1] University Libraries, [Accessibility services](https://libraries.colorado.edu/services/accessibility-services)
- [N2] University Libraries, [Norlin floor plans](https://libraries.colorado.edu/about/libraries-floor-plans)
- [K1] Engineering Mechanics Institute, secondary, [2026 conference tours](https://2026.emi-conference.org/program/tours)
- [C1] Facilities Management, [Chemistry and Applied Mathematics](https://www.colorado.edu/fm/chemistry-and-applied-mathematics-facility)
