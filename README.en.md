<p align="center"><a href="README.md">简体中文</a> · <strong>English</strong></p>

<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/"><img src="docs/brand/breezebrook.webp" width="132" height="132" alt="Breezebrook icon with a blue spire, a red roof and a footbridge. Click to play."></a>
</p>

<h1 align="center">Breezebrook</h1>

<p align="center">
  <img src="docs/badges/three.svg" alt="Three.js r187">
  <img src="docs/badges/webgl.svg" alt="WebGL 2">
</p>

<p align="center">
  <img src="docs/badges/javascript.svg" alt="JavaScript">
  <img src="docs/badges/html.svg" alt="HTML5">
  <img src="docs/badges/css.svg" alt="CSS">
  <img src="docs/badges/pages.svg" alt="GitHub Pages">
</p>

<p align="center">
  <img src="docs/badges/node.svg" alt="Node.js 24+">
  <img src="docs/badges/vite.svg" alt="Vite 8.4">
</p>

<p align="center">Draw a path across water for a bridge, or through a wall for an arch.</p>

<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/"><img src="docs/brand/play-en.svg" width="132" height="42" alt="Play now"></a>&nbsp;&nbsp;
  <a href="https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip"><img src="docs/brand/download-en.svg" width="132" height="42" alt="Get ZIP"></a>
</p>

<p align="center">Desktop or mobile · Local saves</p>

<p align="center">
  <a href="https://xiaozilee.github.io/breezebrook/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/brand/hill-night.jpg">
      <img width="100%" src="docs/brand/hill-day.jpg" alt="A footbridge leads to the market and stone steps climb to the towers. Click the in-game panorama to play.">
    </picture>
  </a>
</p>

<p align="center">
  <a href="#choose-a-scene">Scenes</a> · <a href="#a-bridge-and-an-arch-in-three-strokes">Tutorial</a> · <a href="#the-market-at-dusk">Gallery</a> · <a href="#development">Develop</a>
</p>

[Open the hill town](https://xiaozilee.github.io/breezebrook/) and follow the stone steps from the timber bridge to the blue spires. You can reshape all **31 houses and 16 towers**. To start with a stretch of grass, [open the meadow](https://xiaozilee.github.io/breezebrook/#home) and draw your first river.

I built Breezebrook (风起溪湾) with AI and Three.js. The drag-to-build controls were inspired by Pounce Light’s [Tiny Glade](https://store.steampowered.com/app/2198150/Tiny_Glade/). Your browser generates the buildings, bridges and plants locally. You can play offline without an account or an AI service.

The game interface is in Chinese. This guide pairs each action with the label you’ll see on screen.

## A bridge and an arch in three strokes

Watch the yellow dot at the end of the path. Halfway across the river, the planks form a jetty. When the path reaches the opposite bank, the deck arches up to meet it.

![A river, a path across the water and a wall across the path. Moving the path relocates both the bridge and the arch.](docs/images/bridge-and-gate.webp)

Open [the meadow](https://xiaozilee.github.io/breezebrook/#home). If you’ve built something you want to keep, open the top-left menu and choose **保存场景文件** (export scene). Select **新空地** (new clearing). This clears only the meadow. Your hill town has its own save.

1. Select **水景** (water). Draw a river from left to right across the middle of the field.
2. Select **小路** (path). Start on the grass below the river, drag across the water and keep going a little way up the far bank. Release to finish the bridge.
3. Select **围墙** (wall). On the far bank, draw a wall across the path so they meet near the middle of the wall. Look for the stone arch.

Switch to **选取** (select) and drag the dirt path at the end of the bridge. The whole path moves, and the bridge and arch follow. Hold `Shift` on desktop to draw straight lines. [See how the game finds the crossing](#how-a-path-becomes-a-bridge).

<details>
<summary>Turn the bridge into a jetty by changing one coordinate</summary>

Save this example as a plain text file named `bridge.json`. In the top-left menu, choose **打开场景文件** (open scene) to import it.

```json
{
  "version": 1,
  "preset": "empty",
  "view": { "x": 0, "z": 0, "h": 18, "az": -0.18, "alt": 0.82, "hour": 16 },
  "items": [
    { "id": 1, "kind": "water", "w": 3.6, "points": [[-12, 3], [12, 3]] },
    { "id": 2, "kind": "path", "w": 1.6, "style": 1, "points": [[0, 10], [0, -9]] },
    { "id": 3, "kind": "wall", "h": 3.2, "points": [[-7, -4], [7, -4]] }
  ]
}
```

Each point is an `[x, z]` pair in metres. In the second item, change the end of the path from `[0, -9]` to `[0, 3]`. Save the file and import it again. The path now ends in the river, so the bridge becomes a jetty and the gap in the wall closes. Use **撤销** (undo) to compare the two layouts.

</details>

## Build a courtyard with three houses

Start with the red-roofed main house, then angle the two wings towards the courtyard. Watch the green roof on the left meet the red one. The tiles on either side stop at the diagonal seam.

![A main house with a red roof gains a green-roofed wing and a second red-roofed wing.](docs/images/build-courtyard.webp)

In [the hill town](https://xiaozilee.github.io/breezebrook/), select **三翼院** (courtyard) and then **背面** (rear view) to inspect the same join from both sides. The main house faces 0°, the left wing 61° and the right wing −52°. Drag the curved handle to try another angle.

<details>
<summary>How the two demonstrations were recorded</summary>

Both clips are browser recordings. A script used the game’s own tools and marked each drag with a dot. I adjusted the playback speed for the demonstrations.

</details>

## The market at dusk

Choose **河岸** (riverbank) in [the hill town](https://xiaozilee.github.io/breezebrook/) and find the wooden bridge facing the fountain. Keep the camera still, tap the sun and choose **薄暮** (dusk). Watch the lamps come on and their reflections ripple across the water.

| Afternoon | Dusk |
| :---: | :---: |
| ![A wooden bridge, benches and the market fountain in daylight](docs/images/market-afternoon.jpg) | ![The same view with glowing windows and reflections in the river](docs/images/market-evening.jpg) |
| **Steps to the arch** | **Hillside courtyard** |
| ![Steps between red and green roofs lead up to a gate](docs/images/market-steps.jpg) | ![Stone steps curve towards two wings joined to the main house](docs/images/courtyard.jpg) |

[Overhead view](docs/images/breezebrook.jpg) · [Town at night](docs/brand/hill-night.jpg) · [Market from the bridge](docs/images/market-evening.jpg)

### From the river to the spires

| Water level | Stone gateway | Sunset above the towers |
| :---: | :---: | :---: |
| ![The underside of a bridge and reflections along the bank](docs/images/river.jpg) | ![A stone arch flanked by two lamps](docs/images/gate.jpg) | ![The river bend at sunset seen from the blue spires](docs/images/towers.jpg) |

The short film follows a separately choreographed Three.js camera path. [Open the same town](https://xiaozilee.github.io/breezebrook/) to keep building. Press `H` or tap the eye icon to hide the tools and frame your own shot.

## Choose a scene

Use a browser with WebGL 2 support. On a phone, drag with one finger to build and use two fingers to pan or zoom. Each scene below has a separate save in your browser.

| Scene | Try this |
| --- | --- |
| [Breezebrook](https://xiaozilee.github.io/breezebrook/) | Choose **灯市** (night market) to see the town light up. |
| [Open meadow](https://xiaozilee.github.io/breezebrook/#home) | Start the [three-stroke tutorial](#a-bridge-and-an-arch-in-three-strokes) on open ground. |
| [Bridge workshop](https://xiaozilee.github.io/breezebrook/#bridge) | Move the path and watch the planks and handrails follow its new course. |
| [Riverside town](https://xiaozilee.github.io/breezebrook/#town) | Add a floor to a riverside house. Under **立面** (façade), select **街铺** (shopfront). |
| [Hillside town](https://xiaozilee.github.io/breezebrook/#hills) | Raise a terrace with **地形 → 台地** (terrain → plateau), then climb it with **小路 → 石阶** (path → steps). |

**Play offline.** [Download the ZIP](https://github.com/XiaoziLee/breezebrook/archive/refs/heads/master.zip), extract it and open the top-level `index.html`. The game and all five scenes fit in that one file. You can copy it to another device.

## Controls and saves

To build a house, drag out its footprint. Select the house and pull the arrow above the roof upwards to add a floor.

<details>
<summary>Mouse, keyboard and touch controls</summary>

| Action | Desktop | Touch |
| --- | --- | --- |
| Build a house or tower | Drag out a rectangle or drag from the centre of a tower to set its radius | Pick a tool and drag with one finger |
| Add floors | Select the house and drag the roof arrow up | Tap the house and pull the same arrow up |
| Orbit | In select mode, left-drag empty ground | In select mode, drag empty ground with one finger |
| Pan | Right-drag or hold Space and drag | Slide two fingers together in one direction |
| Zoom | Scroll | Pinch or spread two fingers |
| Undo or redo | `Ctrl` or `⌘` + `Z`. Add `Shift` to redo | Tap the curved arrows at the top |

</details>

- **Decorate.** Select a house and open **细节** (details) to recolour doors and windows, add flower boxes or grow ivy. Press `R` to turn the building 45° or type an angle.
- **Frame a view.** Use the sun menu to change the time of day. Press `H` or tap the eye to hide the interface. Tap empty ground to bring it back. If the frame rate drops near a cluster of towers, pause the animation in the sun menu.
- **Keep your work.** The game saves to this browser when local storage is available. Before switching devices or clearing site data, use **保存场景文件** to export a JSON file. Use **打开场景文件** on the other device to import it. To restore the film’s layout, open [Breezebrook](https://xiaozilee.github.io/breezebrook/) and choose **恢复影片山城** in the top-left menu.

## How a path becomes a bridge

The [sample scene](#a-bridge-and-an-arch-in-three-strokes) stores just three objects. The game calculates the bridge span and the position of the arch from the water, path and wall.

1. The [editor](src/scene.js) projects pointer positions onto the ground. The [layout code](src/layout.js) keeps the bends, removes redundant points and fits a smooth curve through the remaining points.
2. The [bridge builder](src/bridge.js) finds where the path enters and leaves the water. Two banks give it an arched deck. An endpoint in the water gives it a jetty. Each section of planking and railing follows the path.
3. The [layout code](src/layout.js) finds the length of wall crossed by the path. The [wall builder](src/wall.js) fits arch stones to the width of the opening and the height of the wall. If the wall is too low or the crossing is too close to an end, it leaves a gap.

<details>
<summary>Explore roofs, steps and wind in the source</summary>

| Source | What to look for |
| --- | --- |
| [Terrain](src/terrain.js) · [Steps](src/stairs.js) | How do the two edges of a stairway meet the ground on a bend? |
| [Joins](src/joins.js) · [Roof geometry](src/roof-space.js) · [Spires](src/spire.js) | Which tiles survive when angled wings meet or several towers overlap? |
| [Wind](src/wind.js) · [Plants](src/garden.js) | Why do grass, tree crowns and flags respond differently to the same gust? |
| [Scene updates](src/world.js) · [Hill town data](src/风起溪湾.json) | Which models can the renderer reuse after a single house changes? |

</details>

## Development

The [Three.js scene](src/world.js) renders the town with WebGL 2. A shared [wind field](src/wind.js) moves the grass and tree crowns. The [Vite build](build.mjs) bundles the JavaScript, styles and scene data into one HTML file.

Use Node.js 24 or later and npm. Run these commands from the repository root.

```sh
npm ci
npm run build
npm test
```

Edit [src/app.html](src/app.html), [src/style.css](src/style.css) and the JavaScript modules in `src/`. The build replaces the top-level `index.html`, so any edits made directly to it will be lost.

The tests cover paths through walls, angled roofs, dense groups of towers, steps and foundations. Small seams can still appear where several buildings of different heights overlap at extreme angles.

<details>
<summary>Update the GitHub Pages demo</summary>

The `master` branch contains the source and the built game. The [`gh-pages` branch](https://github.com/XiaoziLee/breezebrook/tree/gh-pages) contains only `index.html` and `.nojekyll`. To publish a tested build, update the top-level `index.html` on that branch.

</details>

---

Breezebrook is an independent project with no affiliation to Pounce Light. Rendering uses [Three.js](https://threejs.org/). See the [Three.js license](THREE-LICENSE.txt).

<p align="center">Ready to build by the sea? Explore <a href="https://github.com/XiaoziLee/Cityloom/blob/master/README.en.md">Cityloom · 城屿</a>.</p>
