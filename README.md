# [![CU Boulder Sim](docs/pictures/cu-boulder-sim.png)](https://jackjlong.github.io/cu-boulder-sim/)

**[Play the desktop browser preview for free](https://jackjlong.github.io/cu-boulder-sim/)**

I'm Jack Long, and I've been recreating CU Boulder in a browser game. You can skate across Norlin Quad, fly over Folsom Field, or just walk around campus.

If you go to CU, try taking your usual route to class and [let me know what I missed](https://github.com/jackjlong/cu-boulder-sim/issues).

[<img src="docs/pictures/basketball.png" width="49%" alt="A basketball bounces on a sunlit gym floor in the trailer">](docs/pictures/basketball.png)
[<img src="docs/pictures/campus-sunset.png" width="49%" alt="A view from the trailer of the sun setting over campus and the foothills">](docs/pictures/campus-sunset.png)

On desktop, move with **WASD**, drag to look around, and press **M** for the map.

With Node.js 22.18 or newer, run `npm ci` then `npm run dev` to play locally. [Development guide](docs/DEVELOPMENT.md)

Press **Play** to begin. Use **M** for the map and search for any building by name. **Esc** opens the menu.

### If the campus does not open

- **3D graphics unavailable** means the browser could not start WebGPU or WebGL 2. Try a current version of Chrome, Edge or Safari.
- **Missing campus image** means a terrain or texture file did not load. Check the connection or reopen an intact standalone file.
- **Graphics interrupted** can appear during a walk. Press **Enter** or choose **Try again** to restart.

### Controls

| Action | Keys and mouse |
| --- | --- |
| Move | WASD or arrows |
| Run | Hold Shift |
| Look around | Drag or I J K L |
| Camera distance | Wheel or V |
| Jump | Space |
| Map | M or click the minimap |
| Controls | Press ? or click the question mark |
| Rides | Z |
| Jetpack | Z then 1. Hold Space to climb, C to descend |
| BMW M3 | Z then 6 or press Esc and choose BMW M3 |
| Hoverboard | B |
| Skateboard | X |
| Photo mode | P |
| Menu | Esc |

## Develop locally

Use Node 22.18 or newer with npm. From the repository root, install the locked dependencies once and start the development server.

```sh
npm ci
npm run dev -- --host 127.0.0.1
```

For the production build and standalone file, run the following from the project root.

```sh
npm run check
npm run offline
npm run preview
```

See the [development guide](docs/DEVELOPMENT.md) for commands, module boundaries and testing details.

Unofficial student project unaffiliated with the University of Colorado. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Credits](THIRD_PARTY.md)
