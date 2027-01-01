# CU Boulder Sim

I recreated the CU Boulder campus in a browser game. Walk to class, skate across Norlin Quad, drive past Folsom Field or fly over it with a jetpack.

**[Play the desktop browser preview for free](https://jackjlong.github.io/cu-boulder-sim/)**

[![A student with a jetpack flies over a full Folsom Field on game day](docs/pictures/folsom.jpg)](https://jackjlong.github.io/cu-boulder-sim/)

[<img src="docs/pictures/norlin-quad.jpg" width="49%" alt="A student walks across the Quad toward Norlin Library in the evening sun">](docs/pictures/norlin-quad.jpg)
[<img src="docs/pictures/colorado-avenue.jpg" width="49%" alt="A blue BMW M3 waits at a crosswalk on Colorado Avenue beside Folsom Field">](docs/pictures/colorado-avenue.jpg)

I'm Jack Long. If you go to CU, try taking your usual route to class and [let me know what I missed](https://github.com/jackjlong/cu-boulder-sim/issues). You can also walk into parts of Norlin, the UMC, the C4C, Hellems, Leeds, the Rec Center and Folsom Field.

## How to play

You need a computer with a keyboard and a current version of Chrome, Edge or Safari. The first start takes from about ten seconds to more than a minute, depending on your computer and browser. After that it is quicker.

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
| Back to Norlin Quad | R |
| Menu | Esc |

If the game does not start, update your browser and try again. If that does not help, [tell me](https://github.com/jackjlong/cu-boulder-sim/issues) which computer and browser you use.

## How it is made

The game is written in TypeScript with [three.js](https://threejs.org). It draws with WebGPU, or with WebGL 2 in a browser without it. The ground, the paths and the outlines of the buildings come from [OpenStreetMap](https://www.openstreetmap.org), open city data and a 2020 laser scan. More than a hundred buildings have a model of their own, measured from photographs where I found them. The [reference notes](docs/MAIN_CAMPUS_REFERENCES.md) say what is measured and what is a guess.

To run it yourself, install [Node.js](https://nodejs.org) 22.18 or newer, then:

```sh
npm ci
npm run dev
```

The [development guide](docs/DEVELOPMENT.md) explains the code and the tests, and the [changelog](CHANGELOG.md) says what is new.

Unofficial fan project, not affiliated with the University of Colorado. Map data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). [Credits](THIRD_PARTY.md)
