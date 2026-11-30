# 1. The pattern, and where it comes from

What the eight Primers have in common, how they appear to be produced, and which existing designs they resemble. Evidence labels: **[C]** confirmed (shipped code or live site), **[S]** stated by the author or a secondary source, **[I]** inferred by us.

## 1.1 The pattern in one paragraph

Each site teaches one subject through **one persistent picture that changes state**, wrapped in a **fixed app frame** that never scrolls on desktop. The picture is drawn by a small custom engine (isometric SVG, or three.js with an ink outline). Lessons are **data in a rigid schema**; the engine diffs each new state against the last and animates the difference. Text is short, sits beside the picture, and always names the thing that just changed. The skin (paper colour, one action colour, typeface, backdrop motif) changes per subject; the skeleton does not.

## 1.2 The seven invariants

1. **One stage, one metaphor.** A lesson has a single scene. Steps or controls change its state; they never replace it with another picture.
2. **State in, motion out.** Authors describe what the scene should look like now. Enter, move and exit animations are derived by diffing ids. Nobody writes "animate X to Y" in lesson data.
3. **One accent = attention.** Neutrals carry everything. A single colour marks what the current step is about, and everything else may desaturate to make room for it.
4. **Three synchronised views.** The picture, the words, and a symbolic view (pseudocode, numbers, schematic, formula, packet bytes) update together and agree.
5. **Labels live on the picture.** Pills and cards with leader lines point at the object. No legend hunting.
6. **Small steps with names.** 5–14 steps per lesson, each with a short title that reads as an outline in the step rail and as the label of the Next button.
7. **App, not page.** Course tree, stage, side panel, step rail or filmstrip, keyboard stepping, deep links per step, progress in `localStorage`, 20+ languages, no login.

## 1.3 How the sites appear to be generated

What is known:

- **[S]** The author's site says: "Most of what I build these days, I build with AI." The Primers sit beside an "AI Lab" of 60 AI-built experiments and a separate "Handcrafted" section for older hand-written demos.
- **[S]** A secondary write-up of one AI Lab piece describes a multi-model workflow: an image model for the visual design, a coding model for the application, a 3D-asset generator for models. We found no primary statement that the Primers used the same stack, and the Primers contain **no generated 3D assets** (all geometry is procedural code) [C].

What the builds themselves show [C], and what we infer from it [I]:

| Fingerprint in the build [C] | What it suggests [I] |
|---|---|
| Three 3D sites lay out the whole UI as an absolutely positioned artboard of **1672 × 941 px** scaled with a CSS transform; RoverKit uses 1360 × 941; System Design scales a 1672 × 920 canvas | The UI was implemented from a single fixed-size, high-fidelity mock image, then made responsive afterwards with a separate "compact" layout |
| Mode tabs that only toast "coming soon" (Practice, Cheatsheets, Challenges, Design Lab) | The mock contained more navigation than was built |
| Same stack on all eight: vanilla JS, Vite, Lightning CSS, no framework, no runtime libraries except three.js | One reusable starter and one set of standing instructions |
| Lesson data is uniform to the point of statistics: Algo Lab uses the same three cards in 80+ lessons, a "Cost" note in 82 of 86, 5–8 steps always | Lessons were produced against a strict template, one lesson at a time |
| Plain-English explanatory comments left in HTML and shaders; user-facing errors in the same voice | Code comments written for a reader who was not the author of that line |
| 21 languages on every site, dictionaries keyed by full English sentences, code comments translated too | Machine translation as a batch step over the English source |
| Debug handles and URL flags left in production (`window.__app`, `?flow=`, `?debug`), view-recording config, a `bake:social` script name | A screenshot-driven review loop: render, look, adjust |
| All 3D parts are primitives, lathes, extrusions and tubes in real millimetres; text on parts is canvas-drawn | Geometry authored as code because code can be reviewed and regenerated; no asset pipeline to manage |
| Physics is closed-form per lesson (`solve()`), microcontroller behaviour is a scripted state machine per lesson | Correctness is guaranteed per lesson by construction, instead of by a general simulator that could surprise |

Put together, the production recipe looks like this [I]:

1. Design one **key screen** per site as an image (the "poster").
2. Implement the **shell** to match it, with tokens.
3. Write a **small engine** and a **kit of primitives** for the subject.
4. Fix a **lesson schema**; write lessons one by one against it, reviewing each visually.
5. **Translate** in bulk; **render thumbnails** with the engine itself.

This is the recipe the companion skill follows.

## 1.4 Resemblances to existing designs

These are our own comparisons, offered to give you vocabulary for briefs. None is a claim of copying.

### The overall idea

| Primers trait | Earlier work in the same family |
|---|---|
| Learn by stepping a live picture | "Explorable explanations" (Bret Victor, Nicky Case); Bartosz Ciechanowski's interactive essays; Brilliant.org's stepwise lessons |
| Click-stepper with a persistent graphic | Scrollytelling graphics desks (The Pudding, NYT) with the scroll replaced by Next / arrow keys |
| App frame with tree, canvas, inspector | IDEs and design tools (VS Code, Figma); documentation sites with a left tree |
| Step rail of numbered dots | Checkout / onboarding steppers; slide navigators |

### Per site

| Site | Reads like |
|---|---|
| Algo Lab | Algorithm visualisers (VisuAlgo, Algorithm Visualizer) redrawn as isometric block models. The warm ivory paper, terracotta-coral accent, hairline cards and subtle grain are close to the Anthropic / Claude house look |
| System Design | Animated architecture explainers (ByteByteGo-style diagrams with moving dots) in isometric form, skinned in neo-brutalist "sticker" UI: thick ink outlines, hard offset shadows, pastel fills, all-monospace type |
| Protocol Explorer | Wireshark's three panes (packet list, field tree, hex bytes) plus Cisco Packet Tracer's simulation mode, drawn as a blueprint: single-hue line art on a grid, OSI-layer indicator in the header |
| Electronics 101 | Tinkercad Circuits / Fritzing breadboard views with a cel-shaded, ink-outlined look; side tabs that mirror a textbook page (picture, parts, schematic, maths); the Volt / Amp / Ohm cartoon as a 3D scene; PCB traces as page ornament |
| Learn ESP32 / Learn Arduino | Wokwi-style "run the sketch and watch the board", presented as an annotated product shot with callout cards on dashed leaders, as in hardware manuals and product pages |
| Backcountry 101 | Field-manual and scouting-handbook illustration turned into a low-poly diorama; national-park poster typography (condensed uppercase, forest green and orange); a topographic map as wallpaper; video-player transport controls |
| RoverKit | LEGO / IKEA assembly instructions and "knolling" flat-lays on a cutting mat, ending in a small robot simulator with a telemetry HUD |

### Reusable style names

When briefing a new site, these four names cover the range seen:

| Style | Ingredients | Use for |
|---|---|---|
| **Paper & coral** | warm paper, Inter, hairlines, one warm accent, hatch on side faces, light + dark | abstract subjects: algorithms, maths, processes |
| **Sticker mono** | cream paper, monospace everywhere, ink outlines, hard shadows, pastel role colours | systems made of named boxes: architecture, organisations, pipelines |
| **Blueprint** | near-white or navy, one blue, line art, square panels, mono caps | protocols, standards, anything "under the hood" |
| **Workbench** | cream graph paper, navy ink, condensed uppercase labels, one bright action colour, outlined 3D objects, themed backdrop | physical things: hardware, tools, procedures, assembly |
