# Stage 3D: the outlined workbench engine (`assets/starter-3d`)

API and recipes for the three.js starter. Read this before modelling parts or writing a bench lesson.

## Contents
1. File map
2. The look and how it is made
3. Stage API
4. Kit: modelling helpers
5. Lesson module contract
6. Recipes
7. Performance rules
8. Pitfalls

## 1. File map

```
starter-3d/
  index.html              import map for three.js (CDN), fonts, mounts #app
  css/app.css             tokens at the top (light and dark), bench layout, callouts, panel, strip
  js/main.js              shell: tabs, controls, lesson strip, theme, update() loop
  js/theme.js             fluid theme switch (circular reveal from the toggle)
  js/engine/stage3d.js    renderer, camera, lights, outline pass, tweens, parts, callouts
  js/engine/kit.js        mat, plate, raised, profile, wedge, rbox, rcyl, capsule, box, cyl, wire, anchor, group, decal
  js/lessons/lever.js     example live-bench lesson
```

Run with `python scripts/serve.py <path-to-starter> 4173`. For production, install three with npm and bundle with Vite; remove the import map.

## 2. The look and how it is made

"Technical illustration", not realism:

| Ingredient | Setting |
|---|---|
| Camera | orthographic; home angle elevation 43°, azimuth 36° unless the lesson sets its own (§5 `view`); turns in quarter steps; pan and zoom |
| Canvas | transparent (`alpha: true`, clear alpha 0) over a CSS backdrop (graph paper here) |
| Materials | `MeshStandardMaterial`, roughness 0.4–0.8, metalness only for metal; no textures |
| Shape | soft: rounded outlines with a small bevel on every solid (see the kit). Seen large, a bevel shades smoothly; seen small, it collapses into a clean ink line |
| Light | dim hemisphere (0.5) + one warm directional key (1.2) + a faint studio reflection (`RoomEnvironment`, intensity 0.4) so rounded edges catch a highlight; a second directional light of intensity 0.001 exists only to cast a shadow |
| Floor | `ShadowMaterial` plane: invisible except for the shadow, which is a variance shadow map blurred hard (radius 11, 20 samples) so it has no rim |
| Ink outline | post pass: (1) solids rendered with `MeshNormalMaterial` + depth texture, (2) full colour pass into a 4× MSAA target, (3) full-screen shader compares each pixel with pairs of opposite neighbours in four directions and inks where normals differ (crease), depth bends or jumps (overlap) or alpha changes (silhouette). Smoothstep thresholds and a fainter outer ring keep the line even and feathered |
| Layers | layer 0 = solids (outlined). Layer 1 = floor, decals, glows, markers (not outlined) |
| Pixel ratio | clamped to 1.5–2 so outlines stay smooth on 1× screens |
| Colour | `outputColorSpace = SRGBColorSpace`, no tone mapping |

Ink colour and shadow tint are options: `createStage3D(host, { ink, shadow, shadowOpacity })`. The starter reads them from the CSS tokens `--ink3d`, `--shadow3d` and `--shadow3d-strength`, so each theme sets its own. On a theme change call `stage.setLook({ ink, shadow, shadowOpacity })`: it redraws at once, which is what lets the theme reveal capture the new look.

If lines look patchy on a new model, the cause is nearly always geometry: two surfaces closer than `depthStep` (0.35 units) get no line between them, and a bevel with too few segments shows as stripes. Raise the gap or the segment count before touching the shader thresholds.

## 3. Stage API

```js
const stage = createStage3D(hostEl, { ink, shadow, zoom });

stage.setParts(specs)                 // [{ id, key?, build: () => Object3D, at: [x,y,z], rotY?, hop? }]
stage.part(id)                        // the Object3D for a part
stage.setCallouts(list)               // [{ anchor, title, body, dx, dy, pill? }]
stage.setCalloutText(i, title, body)  // update one in place (live readouts)
stage.tween({ dur, delay, ease, update(eased, raw), done })   // returns a handle with cancel()
stage.drawIn(wireMesh, { dur, delay })
stage.flyTo({ target, az, el, zoom }, dur)
stage.home({ fit, az, el, ...overrides })  // fly to the auto-framed home view.
                                      // fit = [fw, fh]: HALF the share of the stage the model may fill. The default
                                      // [0.36, 0.3] allows 72% of the width and 60% of the height; 0.5 fills the stage.
                                      // az, el (radians): this lesson's own home angle
stage.turn(±1)   stage.zoomBy(f)
stage.setLook({ ink, shadow, shadowOpacity })   // theme change; draws immediately
stage.invalidate()                    // request a render after changing anything by hand
stage.destroy()
```

**Parts are diffed by `id` + `key`.** Same id and key: the part stays and glides to its new `at` with a small hop (`hop`, default 10 units; `hop: 0` slides it along the floor). Same id, different key: the old one leaves and a new one is built (use for swapped components, e.g. `key: 'r1|470'`). Missing id: leaves. New id: drops in, 130 ms after the previous one. After `setParts`, the home view is re-framed around everything on the bench.

**Callouts** are HTML. `anchor` is a part id, `'partId.anchorName'` (an `anchor()` inside the part), or a world `[x, y, z]`. `dx, dy` offset the card from the anchor in pixels; cards are clamped inside the stage. `pill: true` makes a small dark readout instead of a card. Cards and their leader lines appear together 1 s after a scene change, hide when the learner turns the bench away from the home angle, and come back at once on return. Calling `setCallouts` again with the same cards on the same anchors changes their words in place; a different set is rebuilt and fades in again.

**Resizing.** When the stage changes size (a narrowed window, a turned phone) the view is rescaled by the change in the home framing, so the model keeps its share of the stage and the learner's own zoom is kept.

Easings: `linear in out inOut back`.

## 4. Kit: modelling helpers

Work in real units (1 unit = 1 cm in the example) so parts fit each other.

| Helper | Use |
|---|---|
| `mat(color, rough, metal, extra)` | standard material |
| `plate(w, h, d, material, x, y, z, { r, bevel })` | rounded-rectangle slab whose **base** sits at `y`: boards, beams, bases, lids. `r` is the corner radius seen from above; `bevel` softens top and bottom. The workhorse |
| `raised(shape, h, material, { y, bevel })` | any floor-plan outline (a `THREE.Shape`) raised by `h` with softened edges |
| `roundedRect(w, d, r)` / `roundedShape(points, r)` | outlines for `raised`: a rounded rectangle, or any polygon with every corner rounded |
| `profile(points, d, material, { r, bevel })` | a side-view outline (`[x, y]`, y up) given depth `d`: wedges, brackets, ramps, hooks |
| `wedge(w, h, d, material, { r, bevel })` | triangular block, soft corners |
| `rbox(w, h, d, material, x, y, z, r)` | box with every edge softened (default radius 12% of the shortest side): crates, cases, anything a hand would pick up |
| `rcyl(r, h, material, x, y, z, { edge })` | upright cylinder with rounded shoulders: weights, knobs, cans, buttons |
| `capsule(r, length, material)` | rod with round ends along x: batteries, handles, pegs |
| `box(…)`, `cyl(…)` | sharp box and cylinder, for things that are sharp or too small to round (pins, posts, blades) |
| `wire(from, to, { color, arch, radius })` | arched tube, created undrawn; reveal with `stage.drawIn` |
| `anchor(name, x, y, z)` | named empty for callouts and readouts |
| `group(...children)` | `THREE.Group` |
| `decal(w, h, draw)` | canvas-painted label on layer 1 (scales, markings, text on parts). It lies flat: set `rotation.x = 0` for a vertical face. `mesh.userData.redraw(draw?)` repaints it for live text |

Soft edges are part of the look. Model with `plate`, `raised`, `profile`, `rbox` and `rcyl` first, and reach for `box` and `cyl` only for small or truly sharp things. A model built from raw boxes and cylinders looks uneven next to rounded chrome: knife edges give broken ink lines and flat, CAD-like faces. Give parts some thickness too (a beam 3 units thick reads as wood; 1 unit reads as paper). The import map in `index.html` maps `three/addons/` so add-on geometries can be imported.

For other shapes use three's own geometry: `LatheGeometry` for anything turned (bottles, domes, resistor bodies), `ExtrudeGeometry` for rounded plates and profiles, `CapsuleGeometry`, `TorusGeometry`, `TubeGeometry` over a `CatmullRomCurve3` for free-form cables. Build from primitives; do not load model files.

A part is a function returning a `Group`. Put things that move together in a named child group and animate that.

## 5. Lesson module contract

```js
export default {
  id, title, cardTitle,
  heading, lede, features: [[icon, text], …],        // Overview tab
  params: [{ key, label, type: 'choice' | 'range', value, options | min, max, step, unit, rebuild? }],
  solve(values)             → solved numbers and flags      // closed-form physics
  parts(values)             → part specs
  apply(stage, values, solved)                               // animate inside parts
  callouts(values, solved)  → callout list
  readout?(values, solved)  → [calloutIndex, title, body?], or a list of them   // live label text
  components(values, solved) → [[name, detail], …]           // Parts tab
  maths(values, solved)     → html                            // Maths tab, live numbers
  sums?(values, solved)     → html                            // formulas with live numbers, on the Overview tab
  action?: { label(values, solved), run(stage, values, solved) }  // one button under the controls (Lift, Run, Drop); also the L key
  view?: { zoom?, az?, el?, target?, fit? }                       // home view; az and el in radians
  theme?(stage)                                                // runs on a theme change (repaint decals)
};
```

`main.js` calls `update({ structural: true })` when a lesson opens (parts, callouts, readout, tab) and `update()` on every control change (`solve` → `apply` → readout → tab). `readout` runs every time, the first included. Keep `solve` pure; every number shown anywhere comes from it.

**Home angle.** The default suits a model with depth. A subject that lives in one upright plane (gears, a clock face, a lever seen from the side) is hidden by it: give the lesson `view: { az, el }` that faces the plane, about az 20° and el 25° (written in radians). The framing is measured from that angle and the callouts stay visible there. `fit` is described in §3.

A param with `rebuild: true` re-runs `parts()` and `callouts()` when it changes: use it for controls that add, remove or swap parts. `action.run` starts a timed motion with `stage.tween`. Keep the handles of the ACTION's tweens in their own list and `cancel()` those, or put the scene back to rest first, when the learner changes a control mid-motion. Do not put the tweens that `apply` starts for a control change in the same list: pressing the action would then cancel a part that is still gliding to its new place and leave it half-way. The Overview tab re-renders on every change, so `sums` stays live; put the reasoning on the Maths tab.

Register the lesson in the `LESSONS` array in `main.js`.

## 6. Recipes

- **Something lights up:** give its material `emissive` = its colour; in `apply`, tween `emissiveIntensity` from 0.05 to ~1.4 by the solved level. Add a `THREE.Sprite` with a radial-gradient canvas texture on layer 1 for the glow and tween its opacity.
- **Something flows along a wire:** an `InstancedMesh` of small capsules on layer 1; each frame place instance *i* at `curve.getPointAt((offset + i * spacing) % 1)`; advance `offset` by speed × dt inside a long-running tween; scale speed with the solved quantity.
- **A control inside the scene:** raycast on `pointerdown` against layer 0, walk up to the object with `userData.param`, change the value and call `update()`.
- **Swap a component:** change its `key` in `parts(values)`, and mark the control that causes it `rebuild: true`; the stage handles exit and entry.
- **Step-based 3D lesson (procedure):** keep a `steps` array where each step returns part specs plus a camera `view`; on step change call `setParts`, `flyTo`, `setCallouts`. Parts from earlier steps stay because their ids persist.
- **Lesson thumbnails:** after a scene settles at home view, `canvas.toBlob()` (render once more in the same task so the buffer is fresh) and use the image in the strip.
- **Selection ring:** a `RingGeometry` on layer 1 lying on the surface under the part, in the accent colour.
- **Text on a part:** `decal()` or a `CanvasTexture` on one face; wait for `document.fonts.ready` first.

## 7. Performance rules

- Render on demand: nothing draws unless a tween is live or `invalidate()` was called.
- Dispose geometry and materials when a part leaves (the stage does this).
- Share materials between identical parts; use `InstancedMesh` for many copies (holes, screws, flow markers). The stage frees a leaving part's geometry and materials only when no part still on the bench uses them, so sharing is safe.
- Keep shadow map updates tied to change; 2048² is enough.
- Cap pixel ratio at 2.

## 8. Pitfalls

- The outline pass needs depth differences in view space: very thin parts lying on each other may not get a line between them. Offset them by a millimetre.
- Anything transparent or glowing must be on layer 1, or it will receive ink edges.
- `Group.add()` with no arguments logs an error; `group()` guards against it.
- Callout offsets are tuned for the home angle; do not rely on them after a turn.
- A misspelled anchor name logs a warning and points the leader at the part's origin.
- Under 900 px the stage stays at the top while the panel scrolls; callout cards and their leader lines hide, readout pills stay. Put anything the learner must see on a narrow screen in a readout.
- The check page (`http://localhost:<port>/__check`, served by `scripts/serve.py`) loads a 3D bench at four window sizes and reports script errors, files that did not load, sideways scroll and "NaN" on screen. Then, at the first size, it runs the action once and turns the model, and reports if the page stops drawing (a freeze of more than 400 ms is a problem) or draws fewer than 30 frames a second. It does not go through the values of the controls: that pass is yours.
- **Speed.** The stage draws on demand, at full quality when still. The first time something moves it times a few frames (`stage.quality()` returns `{ level, motionLevel, timings }`), and on a machine that cannot draw the full picture 60 times a second (most laptops without a separate graphics card) it draws at a lighter level while things move: fewer pixels, no multisampling. About 180 ms after the last frame it draws once more at full quality. So a screenshot taken in the middle of a motion is softer than one taken at rest; judge the look at rest. Nothing in a lesson needs to know about this. A tween's `update` may call `stage.invalidate()`; it need not, since a running tween redraws every frame.
- Checking by script: `window.bench` exposes `{ stage, lesson, values, solved, set(key, value), act() }`. Set every control value, run the action, and read `solved` and the readout pills (`.readout`). Poll for the final state; do not wait a fixed time.
- `Object3D.position` cannot be replaced with `Object.assign(mesh, { position })`; set `mesh.position.y = …` or use the helper's x, y, z arguments.
- Hard-coded colours in the shell break the dark theme. Use the tokens (`--glass`, `--well`, `--on-ink`) for anything drawn over the stage or on an ink-filled control.
- A decal painted on the floor sits on the page, so it must follow the theme: read its colour from a token (`getComputedStyle(document.documentElement).getPropertyValue('--muted')`) and repaint it in the lesson's `theme(stage)` hook with `stage.part(id).userData.redraw()`. The lever's ruler does this. Colours ON a part (wood, steel) stay as they are in both themes.
- The side panel is short. At 1440 × 900 the tabs and the Try-it block leave the panel body about 500 px: a heading, a lede of two or three lines, three feature rows and at most two formula boxes. Check every tab at that size and cut words before shrinking type.
- Colours passed to materials are sRGB hex; do not also convert them by hand.
- Preview panes that hide the tab throttle `requestAnimationFrame`; wait a few seconds before judging entrance animations from a screenshot.
