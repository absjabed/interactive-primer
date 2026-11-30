# 3. UI / UX guide

The shell, its components and their behaviour. Values are the ones measured on the reference sites; treat them as defaults, not laws.

## 3.1 Frame

- Desktop is a **fixed app frame**: `height: 100vh`, no page scroll. Only the course tree, the side rail and code blocks scroll internally. The stage is always fully visible.
- Surface hierarchy, back to front: page → card (the big containers) → panel (stage, step rail, inner groups) → stage floor. Each level is one small step lighter or more raised.
- Gaps of 12–14 px between regions; card padding 14–18 px.

### Shell A: stepper on a stage

```css
.app       { display: grid; grid-template-rows: auto minmax(0, 1fr); height: 100vh; }
.topbar    { height: 60–64px; }
.workspace { display: grid; gap: 14px; padding: 12px;
             grid-template-columns: clamp(240px, 15vw, 276px) minmax(0, 1fr) clamp(360px, 24vw, 440px); }
```

| Region | Size | Contents |
|---|---|---|
| Top bar | 60–64 px | brand mark + wordmark, mode tabs, search with `Ctrl K` hint, language, theme toggle, credit |
| Course tree | 240–296 px | header with lesson count; accordion of chapters (`NN. Title`, `done/total`); lesson rows; progress meter pinned at the bottom |
| Lesson card | flexible | header (title, optional one-line promise, chapter + "Lesson n of N", optional chips for time / level / steps); stage; step rail |
| Side rail | 360–440 px | step card; one or two supporting cards |

### Shell B: bench with a filmstrip

```css
.bench { display: grid; height: 100vh; gap: 14px; padding: 16px;
         grid-template: "head head" auto "stage panel" minmax(0, 1fr) "strip panel" auto
                        / minmax(0, 1fr) clamp(320px, 28vw, 440px); }
```

| Region | Contents |
|---|---|
| Header | brand + three-word tagline ("Discover · Experiment · Build"); progress card (course name, bar, `3/9`) |
| Stage | full-bleed 3D canvas over a themed backdrop; callout cards; view toolbar bottom-centre; one-line control hint |
| Panel | 3–4 tabs (see §3.5); below them a "Try it" card with controls or code |
| Filmstrip | horizontally scrolling lesson cards (about 196 × 74–91 px) with a thumbnail of the scene, number and title; prev / next buttons; a tick on finished lessons |
| Icon rail (optional) | home, lessons, parts library, settings, language |

## 3.2 Navigation and state

| Behaviour | Rule |
|---|---|
| Deep links | Every lesson and every step has a URL: `#/lesson-id/3` (hash) or `/lesson-id` (path). Stepping uses `history.replaceState` so Back leaves the lesson instead of rewinding steps |
| Keyboard | `←` `→` step; `Ctrl/⌘ K` search; `Esc` closes overlays. Benches add `Q` `E` quarter-turn, `WASD` pan, `+` `−` zoom, `R` reset; playback adds `Space` pause, `R` replay |
| Entry points to a step | step-rail dot, Back / Next buttons, arrow keys, deep link, search result |
| End of lesson | the primary button becomes **"Next lesson: <title>"**; after the last lesson it wraps to the first; on a one-lesson site it reads **"Start again from step 1"** |
| Progress | a lesson is done when its last step is reached by stepping (or, on a bench, when the learner first changes something or runs the code). Shown as a tick in the tree, `n/total` per chapter, and one global meter |
| Persistence | `localStorage` with a per-site prefix: theme, language, done list, recents. Wrap every access in `try/catch` |
| Theme | set `data-theme` on `<html>` in an inline head script before first paint; follow the system until the learner chooses. The change itself is animated, never a flip: see motion guide §4.10 |

## 3.3 The step card

The most important text component. Anatomy, top to bottom:

1. **Eyebrow** `STEP 3 / 7` (11.5 px, uppercase, tracked) and, right-aligned, a **kind chip** naming the type of step.
2. **Title**, 21 px, heavy, tight tracking.
3. **Body**: one or two paragraphs, 14–15 px, 21 px line height. Inline `<strong>` for the term being introduced, `<code>` chips for literal values.
4. **Callout** (optional, at most one): tinted box with a small uppercase label and one or two sentences.
5. **Navigation**: a quiet `← Back` and a wide primary button **`Next: <label of next step> →`**.

Rules:

- Pre-render every step's page into the same grid cell (`grid-area: 1 / 1`) and show one. The card is as tall as its longest step and never jumps.
- Slide the incoming page from the direction of travel (±24–36 px), 320–360 ms after a ~110 ms delay; outgoing page leaves in 150 ms.
- `aria-live="polite"` on the page container; hidden pages `aria-hidden`.

Kind chips seen: Concept, Problem, Step, Operation, Result, Cost (Algo Lab); Setup, Problem, Solution, Technique, Trade-off, Insight, Recap (System Design). Pick 5–7 for the whole site (not per lesson) and colour them only if the colour carries meaning.

Callout labels seen: Notice, Picture it, Rule of thumb, Watch out, Cost; Key idea, Good to know, Watch out, Coming up.

## 3.4 The step rail

- A row of numbered circles (30 px) joined by a 1.5 px line, each with its step label underneath (12–13 px).
- States: upcoming (outline), done (accent outline on accent tint, line filled), current (solid accent with a 3 px tint ring, label bold).
- Header row: "IN THIS LESSON" left; keyboard hint and "Step 3 of 7" right.
- Scrolls horizontally when it does not fit; keep the previous and next items in view; fade the edges with a mask.

Step labels are 1–4 words and must read as a storyline on their own: *The brief → Numbers → First draft → Hash it? → Count it → Guessable → Cache → 301 or 302 → Storage → Clicks → Abuse → Recap.*

## 3.5 Supporting cards and tabs

Choose the ones that fit the symbolic view you picked in the design approach.

| Component | What it shows | Behaviour on step change |
|---|---|---|
| **Pseudocode** | dark block, line numbers, 12–13 px mono | lines listed in the step are lit; the rest drop to ~40% opacity; scroll the lit lines into view |
| **Facts table** | 3–4 rows: label, small detail, value chip or meter | the relevant row is tinted; a value that changed pops (scale .9→1, 450 ms) |
| **Metric strip** | 4–5 small tiles over the stage (label, value) | tiles fill in as the lesson advances; changed tile gets an accent edge and counts up over ~900 ms |
| **What changed** | list with `+` added, `~` changed, `−` removed badges | replaced per step |
| **You'll learn** | checklist of 4–6 outcomes | an item ticks when the step that covers it is reached |
| **Legend** | dot + word for each flow colour, bottom-left of the stage | static per lesson |
| **Fact sheet** | key / value rows (layer, port, transport, format, RFC) | swaps between topic overview and step details |
| **Bench tabs** | Overview (headline claim, lede, 3 icon bullets) · Components or Pinout · Circuit / Example · Maths / Specifications | content cross-fades in 120 ms |
| **Procedure tabs** | Instructions (self-ticking action list) · Explanation (why) · Tips (warnings) | follows the playhead |
| **Try it** | sliders, segmented choices, toggles, or a code block with Run / Stop, editable number chips and a serial log | drives the scene directly |
| **Typed instruction blocks** | Bill of materials (checkboxes, quantity chips) · Tools · You'll need · Do this (numbered, replayable) · Pin map · Note | hover a row to highlight the part in the scene |

Overview bullets on a bench should say what is clickable: "Click a lamp to change the colour", "Click and hold the button in the scene".

## 3.6 Labels on the stage

| Kind | Look | Use |
|---|---|---|
| **Tag / pill** | rounded rectangle (27 px high, 7 px radius), 12.5 px text, lead line and dot to the object. Dark fill by default; accent fill for the one "spoken" callout of a step; quiet grey for secondary | names, values, comparisons ("n = 8", "2 < 4", "64 steps") |
| **Callout card** | 200–230 px card with icon, uppercase title, one line of body; dashed leader with an elbow to a ringed dot on the object. Up to six, each leader in its own colour if several cross | bench "home view" annotations |
| **Readout** | dark mono pill above a part | live values ("300 mA", "off", "balanced") |
| **Caption on a face** | text skewed onto a face of the object | the object's own name or index |

Rules: one accent tag per step. Stand a tag on a corner or edge of its object, not on the object's own title. Labels sit above solids in z-order. Callout cards show only at the home camera angle; when the learner turns or pans, drop to small tags or readouts. On narrow screens hide cards and scale tags up (to about 1.8× on a phone); text drawn inside objects does not scale, so keep phone-critical scenes to five or six objects.

## 3.7 Focus and emphasis

- **Accent state** for the subject of the step; **solid accent** for a result.
- **Desaturate the rest** when one object out of many matters: neighbours go pale grey, lose hatch and text contrast.
- **Lift** the object being examined by a small amount (about 16 px) with a thicker outline or a floating shadow.
- **Camera** as emphasis: zoom to one actor, then pull back when others join.
- **Floor halo**: a tinted outline on the ground under a new or active node; a one-shot expanding ring where something just landed.
- **Lasso**: a drawn ellipse around a group of small parts in 3D.

Use one emphasis device per step.

## 3.8 Shape language: soft edges

Nothing on these sites has a hard corner. The softness is consistent from the chrome down to the objects in the scene, and it is a large part of why the diagrams read as friendly things to handle rather than as engineering drawings.

| Where | How it is softened | Measured values |
|---|---|---|
| Cards, panels, buttons | border radius | cards 14–18 px, panels 12 px, controls 8 px, chips 7 px, pills fully round |
| 2.5D solids | two methods. **Plan rounding** (Algo Lab): the vertical corners of a platform are rounded on the floor plan. **Silhouette rounding** (System Design, the newer look): every corner of the drawn outline, top and bottom, is replaced by a small curve, giving a cushioned "pillow" block with no inner edge lines | Algo Lab platforms: corner radius 14 (about half a grid unit); System Design blocks: every silhouette corner radius 9 |
| Outlines and lines | round caps and round joins on every stroke; link corners rounded | stroke 1.6–1.9 px; link elbows radius 9 |
| Labels | pills and rounded cards, never rectangles | tag `rx` 7, pill `rx` 10.5 |
| Shadows | blurred, low-opacity, warm-tinted; never a hard drop | Gaussian blur 2.4–6.5; opacity 0.22–0.3 |
| 3D parts | the common method is a **rounded outline extruded with a small bevel** (rounded in plan, softened at top and bottom); also lathe profiles with quarter-circle shoulders, capsules, rounded-box geometry | bevel 0.35–1.2 units with 1–4 segments on almost every plate and body, in all five 3D sites; RoverKit also uses `RoundedBoxGeometry` |
| 3D outline | the ink line is supersampled, feathered and thins when zoomed out, so it never looks jagged, patchy or heavy | 1.3 px × pixel ratio, scaled by `clamp(√(zoom/6), 0.6, 1)`; pixel ratio at least 1.5; method in the recipe below |
| 3D light and shadow | dim sky light, one warm key light, a faint studio reflection so rounded edges catch a highlight; one blurred shadow on the paper | hemisphere 0.5, key 1.2, environment 0.4; variance shadow map, radius 11, 20 blur samples, shadow opacity 0.3 |
| Floor grid | fades out towards the edges with a radial mask | vignette to the stage colour |

Rules:

- Pick one corner radius per size class (object, card, control, chip) and use it everywhere.
- Round the *object* corners as well as the UI corners. A rounded card around a sharp-cornered diagram looks like two different products.
- Keep a hard edge only where sharpness is the meaning: a blade, a board edge, a wedge.
- Sharp-looking text and soft shapes go together: keep type crisp (no blur, no glow) so the softness reads as material, not as low resolution.

### Recipe: the soft 2.5D block (System Design)

Drawn back to front, all from one hexagonal outline whose six corners are each replaced by a quadratic curve of radius 9:

1. the outline again, shifted down 9 px, blurred (6.5) at 26% opacity: the shadow, which fades as the block lifts;
2. the outline filled with the side colour (a two-stop gradient);
3. the right-hand face darkened by 5%, so the two sides differ without an edge line between them;
4. the top face (a rounded diamond) in the lighter colour;
5. a blurred white sheen over the top face at 22%;
6. a white line (1.6 px, 75%) along the front edge of the top face, with a faint brown line under it: this highlight, not an ink line, is what separates top from side;
7. one ink outline (1.9 px, round joins) around the whole silhouette;
8. icon and two-line label on the top face.

The absence of inner ink lines is what makes it read as moulded rather than as a box. Algo Lab's value blocks keep all three faces and their edges, because there the faces carry meaning (text on one, hatch on another).

### Recipe: the even 3D ink line

All five 3D sites draw the outline as a post pass over two renders (normals with depth, and colour). The line looks even because:

- each pixel is compared with **pairs of opposite neighbours** in four directions (across, down, both diagonals), not with single neighbours;
- depth is tested by its **second difference** (`|before + after − 2 × centre|`), which is zero on any flat slope, so a tilted board gets no stray lines along its length;
- thresholds are **smoothsteps** (depth 0.35 to 0.7 scene units; normals 0.22 to 0.48), so a line fades in instead of switching on;
- a **second, fainter ring** 1.5× further out at 35% feathers the line's edge;
- the colour pass is 4× multisampled and the whole frame is rendered at a pixel ratio of at least 1.5.

A small bevel then decides whether an edge gets a line at all: seen large, a rounded edge shades smoothly with no line; seen small, the same edge collapses into a crisp ink line. That is why the models look inked at a distance and soft close up.

## 3.9 Type

| Role | Size / weight | Notes |
|---|---|---|
| Lesson title | 34–38 px / 800 | tracking −0.03em, line height 1.12 |
| Step title | 21 px / 780 | −0.03em |
| Card title | 17.5 px / 750 | |
| Body | 14–15 px / 440–500 | line height 21 px |
| Buttons, table rows | 14 px / 620 | |
| Step labels | 12.8 px / 500, 680 when current | |
| Code | 12.3 px / 470, line height ~20 px | monospace |
| Eyebrow | 11.5 px / 680, +0.075em, uppercase | |
| Chip | 10.5 px / 700, +0.07em, uppercase | |
| On-scene tag | 12.5 px / 500 | |
| On-scene value | 17–27 px / 750 | |

Negative tracking on anything 13 px and up; positive tracking only on uppercase micro-labels. Numbers use tabular figures. Workbench skins set all headings and labels in a condensed uppercase face with +0.03 to +0.08em tracking.

## 3.10 Controls

- Buttons 39–40 px high, 8 px radius. Primary = filled accent; secondary = paper with a border.
- Icon buttons 40 × 40.
- Focus ring: `outline: 2px solid var(--accent); outline-offset: 2px` everywhere.
- Toast: one pill at top centre, 2.6 s, for "coming soon" and confirmations.
- Search: a modal finder over an in-memory index of lesson titles, step labels and bolded terms; results deep-link to the step; empty state shows recents.

## 3.11 Responsive

| Width | Layout |
|---|---|
| ≥ 1260 px | full three columns |
| 900–1259 px | course tree becomes an off-canvas drawer behind a menu button; two columns |
| < 900 px | single scrolling column. Interleave with `display: contents` and `order`: title → **stage, `position: sticky` at the top, 44–48 dvh tall** → step card → step rail → other cards |
| < 640 px | Back / Next become a fixed bottom bar with a blurred backdrop and safe-area padding; stage goes edge to edge |
| Bench, compact | stage on top (about 48–58 vh) and kept in view (sticky) while the controls and panel scroll under it; then filmstrip, then panel; icon rail becomes a bottom tab bar; callout cards and their leader lines hidden, readout pills kept |

The 3D reference sites switch to compact by a JS test (scale below ~0.62 or portrait aspect), because their desktop layout is a scaled fixed artboard. A new build can use ordinary media queries.

## 3.12 Accessibility

- Landmarks: `header`, `nav`, `main`, `aside`; each section labelled.
- Stage: `role="img"` with a one-sentence description of the scene; the step text carries the changing meaning.
- Tree: `aria-expanded` on chapters, `aria-current="page"` on the lesson; rail: `aria-current="step"`.
- Dialogs trap focus, make the app `inert`, and restore focus on close.
- `prefers-reduced-motion`: the scene jumps to its final state, loops stop, CSS animations are disabled. Build this in from the start; it is one flag in the engine.
- Colour is never the only signal: active objects also lift or gain a tag; done steps also change their outline.

## 3.13 Honest edges

- Unbuilt sections may appear in navigation only if clicking them says so plainly.
- Say what the model leaves out, in the UI ("Data ACKs not shown", "E.G. = an example value").
- Simulated behaviour must match the code shown beside it: derive both from the same parameters.
