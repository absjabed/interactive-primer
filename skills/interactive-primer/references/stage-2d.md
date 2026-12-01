# Stage 2D: the SVG engine (`assets/starter-2d`)

API and recipes for the 2D starter: the isometric (2.5D) stage for abstract subjects, and the front-view drawing parts for real things. Read this before writing a scene builder or a new part.

## Contents
1. File map
2. Coordinates
3. Stage API
4. Targets and motion presets
5. Parts
6. Three ways to write a scene (diagram, scene builder, front-view drawing)
7. Lesson module contract
8. Cards
9. Recipes
10. Checking a build
11. Pitfalls

## 1. File map

```
starter-2d/
  index.html            theme script, fonts, mounts #app
  css/tokens.css        ALL colours, radii, shadows, fonts; skins; dark theme
  css/app.css           shell layout, cards, scene classes, keyframes, responsive
  js/main.js            shell render, router (#/lesson/step), keyboard, progress
  js/course.js          outline: chapters → lessons with lazy `load()`
  js/cards.js           StepCard, CodeCard, FactsCard
  js/theme.js           fluid theme switch (circular reveal from the toggle)
  js/engine/iso.js      projection, prism(), pillow(), roundPath(), faceMatrix, floorTile
  js/engine/stage.js    createStage: actors, tweens, depth sort, camera
  js/engine/parts.js    block, slab, node, tag, link
  js/engine/draw.js     front-view drawing of a real thing: createPlate, through, form, shape, pipe, callout, view
  js/engine/diagram.js  createDiagramScene: declarative nodes + links
  js/lessons/*.js       one module per lesson
  deck.html, css/deck.css, js/deck/*   presentation mode on the same engine: see deck.md
```

Run with `python scripts/serve.py <path-to-starter> 4173` (ES modules do not load from `file://`). To hand over one file that does open from `file://`, pack the project with `scripts/bundle.py` (deck.md §7).

## 2. Coordinates

World space: `x` runs down-right, `y` runs down-left, `z` is up (in screen pixels). `project(x, y, z)` returns screen `[sx, sy]` using a 25° dimetric projection. `U = 28` is the world unit; size things in multiples of it. An actor's position is the centre of its footprint on the floor.

Two ways to draw a box, both soft:

- `prism({ w, d, h, r })` returns three separate face paths. `r` rounds the vertical corners on the floor plan (`block` 7, `slab` 12). Use it where the faces carry meaning: text on one, hatch on another.
- `pillow({ w, d, h, r })` returns `{ body, top, right, rim, foot }`: one silhouette with **every** corner rounded on screen, a rounded top face, the right face for a faint shade, and the top's front edge for a highlight line. `node` uses it (r 11). Use it for anything that is an actor rather than a countable unit.

`roundPath(points, r, closed)` is the helper underneath: a path through screen points with each corner replaced by a curve. Use it for any new soft shape (a cylinder cap, a bent link, a zone outline). Pass `r: 0` only when a hard edge is the point.

Depth order is automatic: lower `layer` first, then smaller `x + y` (further back) first.

## 3. Stage API

```js
const stage = createStage(hostEl, { label, pad, maxZoom });
stage.add(id, { markup, cls, layer, size, draw });   // once per actor, starts hidden
stage.set(targets, { animate });                     // every step
stage.get(id)        // actor record; .p holds current props
stage.has(id)
stage.destroy()
```

- `label` becomes the SVG's `aria-label`. Write one sentence describing the scene.
- `layer`: 0 ground (slabs, floor links), 1 solids, 2 floating links, 3 labels. Anything that sits ON a slab (cells, markers, slots) goes on layer 1: on layer 0 the depth sort would draw part of it behind the slab.
- `size`: `[halfWidth, heightAbove]` in px, used only for camera framing. `size: null` means drawn in place: the camera ignores it (§6, front-view drawing).
- `draw(actor, stage)`: for actors with no position of their own (links). Called every frame while anything is live.
- Labels (layer 3) are enlarged automatically on narrow stages, up to 1.8×.

`set()` is a full snapshot. Actors in `targets` are shown or moved; visible actors missing from `targets` fade out. The camera then checks the framing: it holds still when everything still fits and the ideal view is no more than 12% tighter, pans without zooming when a newcomer falls just outside, and re-fits otherwise or on resize.

## 4. Targets and motion presets

A target is a plain object:

| Key | Meaning |
|---|---|
| `x, y, z, s, o` | position, scale, opacity (default `o: 1`) |
| any other number | custom tweened prop, e.g. `t` for link draw progress |
| `delay, dur, ease` | ms, ms, one of `linear in out inOut back drop` (defaults 0, 560, `inOut`) |
| `enter: {z: 120}` | offset added to the start pose when the actor appears |
| `from: {s: 0.3}` | start-pose override when the actor appears |
| `land: 0.12` | squash amplitude when it arrives |
| `arc: 40` | height (px) of a hop during the move, so a block jumps over its neighbours instead of sliding through them. Use it for swaps and for moving between containers |
| `cls` | state classes applied when the segment starts (`is-active`, `is-found`, `is-out`, `is-flowing`) |
| `text` | replaces the content of the actor's `[data-text]` element |

Presets in `MOTION` (spread them into a target): `move`, `dropIn`, `popIn`, `popOut`, `lift`, `leave`, plus numbers `stagger` (80) and `camera` (720). `stagger(ids, make, step, start)` builds a staggered targets map.

## 5. Parts

Each returns `{ markup, size, layer, cls }` (and `draw` for links); spread into `stage.add`.

| Part | Signature | Notes |
|---|---|---|
| `block` | `block({ w, d, h, r, text })` | value cube; text on the front-left face |
| `slab` | `slab({ w, d, h, r, caption, hatch })` | low platform; ink front face with caption. Its end face carries accent stripes; with more than one slab in a picture pass `hatch: false` on all but the one in focus, so the accent still means "look here" |
| `indexedSlab` | `indexedSlab({ n, pitch, d, h, r, margin })` | platform for an array: `n` cells `pitch` apart, centred on x = 0, with each cell's index printed on the front face |
| `slot` | `slot({ w, d, h, r })` | a shallow cell on a platform, so empty cells are visible. Layer 1. State: `is-active` (accent outline) |
| `node` | `node({ w, d, h, r, title, sub, tone })` | soft "pillow" box with two-line label; `tone` a–f picks a role colour. States: `is-active` (accent ring on the top face), `is-found` (ring + accent-tinted top), `is-out` (greyed) |
| `tag` | `tag(text, { tone, lift })` | rounded pill on a lead line; `tone`: `''` dark, `'accent'`, `'quiet'`. Width and `lift` are fixed at creation, so make one tag per distinct text, and a separate one when the same text needs a longer lead (for example pointing into an empty cell) |
| `link` | `link(fromId, toId, { box, gap, lift, dashed, layer })` | follows two actors; animate `t` 0→1 to draw; `cls: 'is-flowing'` runs outlined traffic beads along it (add `is-back` and they run from end to start in the reply colour); `cls: 'link--dashed'` marks an unused path. All changeable per step. Bead diameter, spacing and speed are the tokens `--bead-size`, `--bead-gap` and `--bead-time` (speed = gap ÷ time); colours are `--bead`, `--bead-back`, `--bead-rim`. Pass `box: { w, d, h }` (size of the solids at the ends) and each end stops at the solid's outline in any direction; without it a fixed `gap` is used |

To add a part: write a function that returns SVG markup around the local origin using `prism()` or `pillow()` for faces and only token-backed classes (`f-top`, `f-left`, `f-right`, `s-ink`, `shadow`, `hatch`). Add state styles in `app.css` under `/* Scene */`. Never put a hex colour in markup.

The soft-solid layer order, as in `node`: shadow, silhouette in the side colour, `url(#st-shade)` over it (darkens towards the floor), a 7% shade on the right face, top face, `url(#st-sheen)` over the top, the `rim` highlight line shifted down 1.5 px, one ink outline, then the accent ring and the label. The sheen and shade gradients are white and brown at low opacity, so they work on any role colour and in both themes. Leave out inner ink lines: the highlight separates top from side.

## 6. Three ways to write a scene

**Declarative diagram** (no scene code). Use for node-and-link subjects.

```js
import { createDiagramScene } from '../engine/diagram.js';
const steps = [{ …, state: {
  nodes: { app: { x: 0, y: 0, title: 'App', sub: 'server', tone: 'a', cls: 'is-active', tag: '90% hits' } },
  links: { read: { from: 'app', to: 'db', flow: true, dashed: false } },   // flow: true = requests, 'back' = replies, 'rush' = a crowd
} }];
createScene: (el) => createDiagramScene(el, steps, { label: '…' })
```

`x, y` are grid cells. Keep ids stable across steps: same id glides, missing id leaves, new id drops in, links draw after their ends land. `createDiagramScene(el, steps, { label, pad, maxZoom })` passes `pad` and `maxZoom` to the stage.

What can change from step to step, and what cannot:

| Live per step | Fixed when the id first appears |
|---|---|
| node `x`, `y`, `cls`, and which `tag` it carries | node `title`, `sub`, `tone` |
| link `flow`, `dashed`, `cls` | link `from`, `to` |
| | a tag's `tagTone` and `tagLift` (per node + text) |

To change a title, use a new id (the old node leaves, the new one drops in) or say it with a tag.

Layout rules for diagrams:

- On screen, +x runs down-right and +y down-left; −x is up-left and −y up-right.
- At 1440 × 900 the lesson stage is roughly square (about 760 × 585). A chain of four or more nodes along one axis comes out wide, shallow and small: lay it out as a zigzag (alternate +x and +y steps) so it fills the stage.
- Node labels fit inside the top face. Titles up to about 12 characters and subtitles up to about 16 stay at full size; longer ones are shrunk to fit, so keep them short.
- Leave at least 2 grid cells between connected nodes so the arrow has room; 2.5 if the nearer node carries a tag.
- Arrows may run in any direction. They read best along the grid axes, so put the main conversation on one axis and side trips on the other (hub and spokes, or two straight arms).
- Five or six nodes is the comfortable maximum; beyond that the fitted view makes in-node labels too small, especially on phones.
- A node's tag stands on the back corner of its top face. Do not place another node directly behind (up-screen of) a tagged one, nor let a link arrive from up-screen of it: the tag would sit on the arrow. To clear something, give the node `tagLift` (default 64) for a longer lead.
- Define one small factory per role (`const cache = (o = {}) => ({ x, y, title, sub, tone, ...o })`) so position and colour stay identical across steps.

**Scene builder** (hand-written planner). Use when the picture is a specific structure (row, grid, tree, stack).

```js
function myScene(host) {
  const stage = createStage(host, { label: '…' });
  // 1. add every actor any step could need
  // 2. show(state) turns the step's small state object into a targets map
  let first = true;
  function show(state, { animate = true } = {}) {
    const t = {};
    /* compute positions, cls, delays; use MOTION presets; stagger on `first` */
    first = false;
    stage.set(t, { animate });
  }
  return { show, destroy: stage.destroy };
}
```

Keep `state` tiny and semantic (`{ lo, hi, mid, found }`), not coordinates. See `js/lessons/binary-search.js`.

**Front-view drawing** (a real thing, drawn realistically). Use when the subject has a real form: a body, an organ, a plant, a machine, a building. The parts are in `js/engine/draw.js`. Nothing stands on the isometric floor: every part is written in plain screen coordinates (x right, y down, any unit you choose) and sits at the origin, and the camera moves between stops on that one drawing.

```js
import { createPlate, through, mirror, form, shape, pipe, callout, view, flat } from '../engine/draw.js';
import { MOTION } from '../engine/stage.js';

// 1. Measure. Landmarks of the real thing as numbers, one side only.
const HALF = [[0, -690], [31, -656], [72, -560], /* … */ [0, -327]];
const OUTLINE = through([...HALF, ...mirror(HALF).reverse()], { closed: true });

function myScene(host, steps) {
  const stage = createPlate(host, { label: '…', pad: { x: 8, top: 8, bottom: 8 }, maxZoom: 3.2 });
  stage.add('view:whole', view(356, 690));            // camera stops: half width, height above the point
  stage.add('view:chest', view(146, 170));
  stage.add('body', form(OUTLINE, { detail, light, groove, shadow }));
  stage.add('lungs', shape({ cls: 'lung', d: LUNGS, layer: 0.5 }));
  stage.add('aorta', pipe(AORTA, { tone: 'warm', w: 6 }));   // path drawn the way the flow goes
  stage.add('whole:lungs', callout('Lungs', { side: 'left', reach: 150 }));
  function show(state, { animate = true } = {}) {
    const here = { x: 0, y: 0, z: 0 };                 // everything drawn in place
    stage.set({
      [`view:${state.stop}`]: state.stop === 'whole' ? flat(0, -14) : flat(0, -430),   // bottom centre of the stop
      body: here,
      lungs: { ...here, cls: state.lit === 'lungs' ? 'is-active' : '' },
      aorta: { ...here, cls: state.flow.includes('aorta') ? 'is-flowing' : '' },
      'whole:lungs': { ...flat(-50, -510), ...MOTION.popIn, delay: 380 },             // the point it names
    }, { animate });
    stage.say(state.say);                               // the step's label, shown as a chip on phones
  }
  return { show, destroy: stage.destroy };
}
```

| Part | Signature | Notes |
|---|---|---|
| `createPlate` | `createPlate(host, { label, pad, maxZoom })` | `createStage` for a drawing: no floor grid, corners kept clear, and `stage.say(text)`. Use small `pad` and a `maxZoom` of 3 or more so the camera can go in close |
| `through` | `through(points, { closed })` | a smooth curve through measured points, with no overshoot. `[x, y, 1]` is a sharp corner. `mirror(points)` gives the other side of the centre line x = 0 |
| `form` | `form(d, { detail, light, groove, shadow, scale })` | the subject's outline with volume: soft shade inside the edge, `light` (closed paths over what bulges), `groove` (open paths between bulges), `shadow` (closed paths where shade pools), all blurred and clipped; `detail` is crisp surface lines. Tuned for a drawing about 700 units tall: pass `scale` = height / 700 otherwise. See-through by default; set `--form-alpha` to 1 for a solid thing |
| `shape` | `shape({ d, cls, detail, layer, extra, wrap })` | an inner region (organ, tank, room). Give it your own class and set `--shape-fill` / `--shape-line` for that class in the stylesheet. States: `is-active` (accent ring), `is-found` (ring and halo) |
| `pipe` | `pipe(d, { tone, w, fade, to, tube, layer, unit, wrap })` | a shaded tube along any path: vessel, pipe, duct, wire. `tone` picks the tokens `--pipe-<tone>` and `--pipe-<tone>-edge` (`warm` and `cool` exist; add a pair per kind of flow). `cls: 'is-flowing'` shows thin streaks moving inside the tube and small arrowheads. `fade: [x1, y1, x2, y2]` shades a thin tube from `tone` to `to`. `tube: false` draws only the flow marks, for a path inside a drawn part |
| `callout` | `callout(text, { side, reach, dy, tone, scale })` | side label with a leader; placed with `flat(x, y)` of the point it names. `tone`: `''`, `'accent'`, `'quiet'` |
| `view` | `view(halfWidth, heightAbove)` | an invisible box the camera frames. Include exactly one in each step's targets, placed with `flat(x, y)` at its bottom centre |
| `local` | `local(markup, { at, scale })` | places markup drawn at another scale (a detail drawn larger than life); pass it as `wrap`, and give pipes inside it `unit: 1 / scale` |

Rules for a drawing:

- **Layers order the drawing, not depth.** Everything is at the origin, so use fractional layers: outline 0, inner regions 0.5, pipes 1, an enlarged detail 2, labels 3.
- **`size: null` parts do not move the camera.** `form`, `shape`, `pipe` and `callout` are ignored by the framing; only `view` stops are framed. A custom actor drawn in place needs `size: null` too.
- **One callout per camera stop.** Labels are drawn in world units, so a label made for the whole view is huge when zoomed in. Give each stop its own callouts with `scale` about the stop's width in units divided by the stage's width in px, and name them `<stop>:<part>`.
- **One accent label per step**, on the lit part; other labels use `tone: 'quiet'`. Below 900 px all callouts are hidden and `stage.say()` shows the step's label instead.
- **Flow is quiet.** Streaks and arrowheads are sized from the zoom so they never hide the drawing. Do not put the large link beads on a realistic drawing.
- **A colour key:** `legend: { items: [{ tone: 'warm', text: 'Oxygen-rich blood' }, …], note }` on the lesson draws one dot per pipe tone at the bottom-left of the stage. Say there what is not to scale.
- **Your own colours** (organs, materials) go in `tokens.css` as tokens, with a dark-theme value for each, and reach the markup through classes.
- The gallery's "Blood's Journey" lesson is built this way; its figure outline alone is about 200 lines of measured points. Expect the drawing, not the code, to take the time.

## 7. Lesson module contract

```js
export default {
  id, title, summary,
  createScene: (hostEl) => ({ show(state, { animate, intro }), destroy() }),
  cards: [StepCard, CodeCard('Pseudocode'), FactsCard('The work')],
  code: `plain indented pseudocode`,          // only if CodeCard is used
  steps: [{ label, kind, title?, body: [html…], note?: { title, text }, state, facts?, lines? }],
  legend?: { items: [{ tone, text }], note? },   // colour key over the stage, for pipe tones (§6)
};
```

Register it in `js/course.js` with `load: () => import('./lessons/<id>.js')`.

`lines` on a step: leave it out and the whole code listing is lit; `[]` dims every line (the code does not apply to this step); `[4, 5]` lights those lines and dims the rest.

## 8. Cards

A card factory is `(lesson, ctx) => ({ el, update(stepIndex, direction) })`. `ctx` has `next`, `back`, `nextLessonLabel`. `CodeCard(title)` and `FactsCard(title)` are called first to produce the factory. Table values that are words ("Sam's server") are set in the text font, numbers in mono. For a non-technical audience use `FactsCard`, not `CodeCard`. To add a card (metric strip, what-changed, goals checklist), follow the same shape and read its data from `lesson.steps[i]`.

## 9. Recipes

- **A crowd:** `flow: 'rush'` (or `cls: 'is-rush'`) packs beads nearly three times closer at the same speed.
- **A fork or decision** (one input, two possible destinations: inbox or spam, approve or reject): draw both outgoing links; dash the one not taken (`dashed: true`) and give the chosen one `flow: true`; put the reason in the accent tag on the deciding node.
- **Request and reply on one arrow:** two links between the same pair, one with `flow: true` and one with `flow: 'back'`, or switch one link's `flow` from step to step. Add a legend (dot + word per bead colour) when you use both.
- **Focus one thing:** give it `cls: 'is-active'` and its neighbours `cls: 'is-out'`; add one `tag(…, { tone: 'accent' })`.
- **Lift for inspection:** raise `z` by 16 with `MOTION.lift`.
- **An array, table or row of cells:** an `indexedSlab` on layer 0, one `slot` per cell on layer 1 at the cell's x, and blocks standing on the slots. Eight cells is comfortable; at ten the numbers on blocks are about 10 px on a 390 px phone. Beyond that, show part of the row, or accept it and say so in the report.
- **A pile in one cell** (a chain, a stack, a bucket): stand blocks on top of each other (`z` = h × position). Blocks placed one behind another in a row hide each other's front faces, which is where the numbers are.
- **A linked structure** (list, tree with pointers): blocks plus `link(fromId, toId, { box: { w, d, h }, layer: 2 })` between them, added in the scene builder like any actor; the link follows both ends as they move.
- **Swap or hop:** give the moving block `arc: 40` (or more for longer jumps) and a `dur` of about 760 ms.
- **Grow a count:** add all possible blocks up front; include the first *n* in targets with `MOTION.dropIn` and a stagger.
- **Value that changes text:** set `text` on the target; or create one tag per distinct label and show the right one.
- **Playback lesson (timed events inside a step):** give a step an `events` array, e.g. `[{ at: 0, set: targetsA }, { at: 900, set: targetsB }]`, and in `show()` schedule `stage.set()` calls with `setTimeout`, keeping the timer ids so a new step or a Pause can clear them. For jumping to a step, apply the last event's targets with `{ animate: false }`. Add Play / Step / Reset buttons to the stage panel and a speed multiplier that divides the delays.
- **Something you can open:** make the moving token a normal actor, listen for clicks on `stage.svg` with `e.target.closest('[data-actor]')`, and show its contents in a side card (fields with one-line explanations; a proportional stacked bar for nested layers).
- **New skin:** set `data-skin` on `<html>` or override tokens; nothing else changes (the tab icon follows `--accent`). Write a skin in two blocks, as the presets in `tokens.css` do: accent and fonts in `:root[data-skin="x"]`, page, paper, line and ink colours in `:root[data-skin="x"]:not([data-theme="dark"])`. A single block would outrank the dark theme and keep a light page in dark mode. Add `:root[data-skin="x"][data-theme="dark"]` only if the skin wants its own dark page. Check both themes.
- **Shadow strength:** `--cast` and `--cast-strength` in `tokens.css` (one pair per theme). The stage fades a shadow further as its object lifts.
- **Theme switch:** `switchTheme(button)` in `js/theme.js` flips `data-theme` and returns the new name to save. With the View Transitions API the new theme opens as a circle growing from the button (620 ms); without it colours cross-fade; with reduced motion it changes at once. The two `::view-transition-*` rules in `app.css` must stay, or the browser's own cross-fade plays on top. Call `paintToggle(button)` once at start to draw the moon or sun.
- **Vite:** the starter is plain ES modules; `npm create vite@latest` (vanilla), drop the folders in, and the lazy `import()` calls become chunks.

## 10. Checking a build

`window.__primer` exposes `{ state, go(i), next(), back() }`. Useful selectors: `.actor[data-actor="<id>"]` (one group per actor; inline `opacity` and `display` tell you if it is visible), state classes `is-active`, `is-found`, `is-out`, `is-flowing`, `link--dashed`, accent tags `.tag--accent`, in a front-view drawing `.shape.is-active`, `.pipe.is-flowing` and `.callout--accent`, the camera as the `viewBox` of `svg.scene`, the current text as `.step-card__page.is-current`, table values as `.facts dd`.

Visible actors: `[...document.querySelectorAll('.actor')].filter(a => a.style.display !== 'none' && +a.style.opacity > 0.5).map(a => a.dataset.actor)`.

A scripted pass that catches most mistakes: for each step, press `→`, wait about 2.5 s, then assert that the hash is `#/<lesson>/<n>`, exactly one visible actor carries `is-active` or `is-found`, at most one visible tag is `.tag--accent`, and the scene differs from the previous step. Collect console errors throughout. Reload the page (not just the hash) after editing any module.

## 11. Pitfalls

- An id reused for a different thing will morph instead of swapping. Use distinct ids.
- Navigating to the same page with a different `#hash` does not reload modules. After an edit, do a full reload before judging the result.
- The accent ramp (`--accent-100` … `-300`) is mixed with the page colour and is for chrome. For fills ON objects use `--obj-accent-soft` / `--obj-accent`, which mix with the object colour and stay light in the dark theme.
- The storage prefix is `data-storage` on `<html>`; `course.js` and the theme script both read it. Do not hard-code it elsewhere.
- A fixed-position child (mobile nav bar) breaks if an ancestor keeps a transform animation with `animation-fill-mode: both`; use `backwards`.
- `python -m http.server` caches modules; use `scripts/serve.py`.
- Text widths for tags are measured with canvas at creation; create tags after fonts are available or accept a few px of slack.
- Do not animate SVG transforms with CSS; the engine owns `transform` on actors.
- In a front-view drawing the first actor is an empty camera stop, so a script that waits for `.actor` to be visible never returns: wait for it to be attached, or for `.form`.
- A pipe's arrowheads are placed when the pipe is created, along the path as written. A path drawn against the flow gives arrows pointing the wrong way: reverse the path, not the animation.
- Do not set `data-theme` directly from new code: go through `switchTheme()`, or the change will be an abrupt flip.
- A screenshot taken within 0.6 s of a theme switch shows the reveal half-way. Wait a second before judging colours.
