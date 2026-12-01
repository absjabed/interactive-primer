---
name: interactive-primer
description: Build interactive visual learning sites where one persistent diagram or 3D scene changes state step by step beside short text ("stepper on a stage" walkthroughs with isometric SVG diagrams, or hands-on 3D "bench" lessons with callouts, live controls and a lesson filmstrip). Also builds interactive, animated in-browser presentations (a talk or briefing clicked through slide by slide, with one diagram that changes on each click, speaker notes and an overview) delivered as a single HTML file like a Claude artifact. Use this skill whenever the user wants an interactive lesson, course, primer, explainer, explorable explanation, animated diagram walkthrough, visual tutorial, step-by-step concept visualisation, 3D how-it-works demo, an interactive or animated HTML presentation or slide deck with moving diagrams (not PowerPoint, Google Slides or a static deck), or a learning site "like dilum.dev primers / Algo Lab / Brilliant", and also when they ask to teach or explain a topic visually with animation or motion graphics, even if they do not name a format. Covers the design approach, UI shell, motion rules, content schema, working starter templates for lessons, 3D benches and presentations, and a script that packs the result into one HTML file.
---

# Interactive Primer

Build learning sites in which **one picture stays on screen and changes state** while short text, and a third symbolic view, stay in step with it. The method comes from a study of eight production sites; the full findings are in `references/`.

## What you are making

Seven properties define the format. Check the finished work against them.

1. **One stage, one metaphor** per lesson. Steps or controls change the scene; they never swap in a different picture.
2. **State in, motion out.** Lesson data describes what the scene looks like now. The engine diffs by id and animates the difference. Do not write per-step animation scripts.
3. **One accent colour means "look here".** Everything else is neutral and may fade back.
4. **Three views agree:** the picture, the words, and a symbolic view (code, numbers, formula, schematic, diff).
5. **Labels sit on the picture**, attached to what they name.
6. **Small named steps** (5–14), whose labels read as a storyline and feed the "Next: …" button.
7. **An app, not a page:** fixed frame, course tree or lesson strip, keyboard stepping, a URL per step, progress saved locally.

## Workflow

Work in this order. Each stage has a reference file; read it when you reach that stage, not before.

### 1. Get the brief

Read `references/content-brief.md` (§5.7 is a fill-in template, with a short form for a single lesson). You need: subject and audience, an outline, and one lesson's worth of real content. If the user asks how to brief you, or what a good request looks like, show them `references/example-prompts.md`. If the user gave only a topic, draft the missing parts yourself, state your assumptions in a few lines, and continue; ask a question only when the choice would change the whole build (subject scope, 2D versus 3D, their brand), plus the one question about reference pictures when the subject is a real thing (see step 2).

**No numbers given:** use round example figures in named constants, say so on screen in one short line (under the table or the big number), and list them in your report. **Content only the user knows** (their team's plan, their prices, a promise or a date): write your best guess, mark it as a guess in the report and in any speaker notes, and keep invented dates and commitments off the screen. A presentation is said aloud to a room, so flag its guesses more strongly than a lesson's.

Build what was asked for. A request for one or two lessons gets exactly those, with no placeholder lessons or empty chapters; the lesson and chapter counts in the references describe full courses. With one lesson, the starter's last step offers "Start again from step 1" instead of a next lesson.

### 2. Decide shape, stage and skin

Read `references/design-approach.md`.

| Decide | Options |
|---|---|
| Lesson shape | **walkthrough** (press Next), **playback** (timed events), **live bench** (change values), **procedure film** (stages of actions) |
| Stage | **2.5D isometric SVG** for abstract things; **a flat drawing** (same 2D starter: from the front, from the side or cut open) for a real thing you step through; **3D** only when real shape and spatial relation are the lesson |
| Third view | pseudocode, facts table, what-changed, formula with live numbers, schematic, log. For a non-technical audience use a table or a formula in words, never code |
| Skin | the user's brand, or a style family from the "Reusable style names" table at the end of `references/pattern.md` §1.4. Closest presets: paper & coral = `data-skin="ember"` (2D), blueprint = `data-skin="blueprint"` (2D), warm parchment = `data-skin="field"` (2D), workbench = the 3D starter's own tokens |

**The person asking will usually not know these terms and should not need to.** Work the choice out from their subject, then tell them what you chose by describing the picture:

| The subject is about | Picture | Build |
|---|---|---|
| things that pass something between abstract parties (requests between servers, orders between departments, money between accounts, approvals) | labelled blocks joined by arrows, dots travelling along the arrows | 2D walkthrough, declarative diagram |
| anything with a real, recognisable form, or a flow through one (blood through the body, water through a plant or a house, air through an engine, people through a building, how an eye or a volcano works) | a realistic drawing of that form, with any flow travelling along its real routes (vessels, pipes, corridors); the view zooms in for detail | 2D walkthrough as a flat drawing (`js/engine/draw.js`: measured outline, painted form, pipes on real routes, labels, camera stops), or 3D when turning it helps |
| items being ordered, searched, stacked, grouped or counted | a row, stack, tree or grid of blocks on a platform, one lifted and tinted | 2D walkthrough, scene builder |
| an object whose shape or position is the explanation, with values to change | a 3D model on a workbench with labels and controls | 3D live bench |
| a physical job done in stages (assemble, wire, tie, repair) | a 3D model built up stage by stage | 3D procedure |
| a talk, pitch or briefing someone will present | full-window slides: big headline, one number, the picture changing on each click | presentation (`deck.html`), with a picture from the first two rows |

**Realistic first; boxes last.** Before choosing a picture, ask: does this subject, or anything in it, have a real form people would recognise (a body, an organ, an animal, a plant, a machine, a tool, a vehicle, a building, a room, a landscape, a planet)? If yes, draw that form, realistically: correct proportions, correct positions, correct structure, at the level of a good textbook or encyclopedia illustration, in clean outlined shapes with shading where it helps. Run any flow along its real routes (vessels, pipes, roads, corridors). Boxes and blocks are only for things with no form of their own (a server, a department, a bank account, a number in a list). Never turn organs, rooms, people or machine parts into labelled boxes, and never draw a cartoon or toy version of a real thing: simplified means fewer details, not wrong shapes. A mixed subject gets both: real things drawn as themselves, abstract parties as boxes.

**Ask for reference pictures.** When the picture will show a real thing, look first for images the user already gave (attached to the request, or in the folder they named). If there are none, ask once, in plain words, before you draw: "Do you have a picture or diagram of this that shows the look you want? If not, I'll draw it from what I know." If nobody can answer (an unattended run), go on without, and say in your report that you drew from your own knowledge and that a reference picture would improve it. Use references to set the level of realism, the layout and the anatomy or mechanics. Draw your own version in code: do not trace, embed or link them, and do not reuse their labels, logos or wording unless the user says the images are theirs to use. Check every label and fact against what you know; reference images are often wrong in their text.

**How to draw it realistically.** A first try at a real thing usually comes out as a toy. These five habits are what turned a rejected figure into an accepted one:

- **Measure, don't eyeball.** Take the thing's real proportions (for a body: the heights and widths of head, shoulders, chest, waist, hips, knees and ankles from standard measurements; for a machine or building: its real dimensions) and write the landmarks down as numbers. Draw the outline as one smooth curve through those points.
- **No mannequins.** Hands have fingers, feet have toes, faces have features, limbs taper and bend at joints, and the pose is the natural or standard one for the subject. Tube limbs, mitten hands and a blank head read as a toy.
- **Paint the form.** A flat fill inside an outline looks like a paper cut-out. Add soft light on the bulges and soft shade in the grooves (blurred shapes clipped to the outline) that follow the real surface: muscles, panels, folds.
- **Inner structure by name.** Vessels, pipes, wiring, bones, gears: draw each named part on its real route, with its real branches, in the right order and on the right side. Name them in the code. Then check the list against a reliable source before you call the drawing accurate, and say in your report what you checked and what you left out.
- **Quiet flow.** On a realistic drawing, show movement with thin streaks inside the path and small arrowheads for direction. The large beads belong to box-and-arrow diagrams; on a body or a machine they hide the drawing.

**Check the likeness.** Screenshot the drawn subject and compare it critically with the references, or with a typical textbook figure of it: proportions, positions, left and right, what connects to what. Zoom in on hands, faces, joints and the ends of things, where a drawing most easily turns toy-like. Redraw what looks schematic, toy-like or odd before writing the lesson around it, and expect to do this more than once.

The 2D starter has the parts for this in `js/engine/draw.js`: a smooth curve through measured points, a painted outline, inner regions, tubes with quiet flow marks, side labels that keep their size and camera stops that make room for them. `references/stage-2d.md` §6 "Flat drawing of a real thing" shows how they fit together, and how to choose the view (front, side or cut open). They give the technique, not the likeness: the measuring, the named routes and the checking are still yours.

`assets/example-fridge/` is a complete lesson made this way: a refrigerator cut open and seen from the side, nine steps. Read its `fridge-art.js` (measurements first, then outlines and tube routes) and `fridge.js` (camera stops, labels, what lights up in each step) before you draw your own subject. Its README says how to run it.

Say it in one plain sentence ("I'll draw this as boxes and arrows with requests moving between them, and you step through it with Next"). Do not use the internal names (walkthrough, bench, declarative diagram, or the names of the reference sites) in anything the user reads: questions, plans, reports.

Ask only when the subject fits two rows equally well, and ask by describing the two pictures, for example: "Should this be a flat diagram of boxes and arrows you step through, or a 3D model of the device you can turn and adjust?" Otherwise choose, say what you chose, and build.

Then write down the **picture vocabulary**: the nouns (primitives), containers, links, states and what moves. If a chapter cannot be drawn with that vocabulary, change the metaphor before writing code.

### 3. Start from a starter

Copy one of the bundled templates into the project and get it running before changing anything.

| Starter | For | Engine reference |
|---|---|---|
| `assets/starter-2d/` | walkthrough lessons on an isometric SVG stage, or on a flat drawing of a real thing (`js/engine/draw.js`); light and dark themes; three-column shell with step rail. Playback (timed events with play / pause) is not built in: build it from the recipe in the reference, or treat each message as its own walkthrough step | `references/stage-2d.md` |
| `assets/starter-3d/` | live-bench or procedure lessons on an outlined three.js stage; tabs, controls, callouts, lesson strip | `references/stage-3d.md` |
| `assets/starter-2d/deck.html` | presentations: the same 2D engine in a full-window slide frame with overview, speaker notes, clicker keys and a print handout. It lives in the 2D starter and shares its engine | `references/deck.md` |

```
python <skill>/scripts/serve.py <project-folder> 4173
```

Use that server, not `file://` (ES modules will not load) and not `python -m http.server` (it caches modules, so edits seem not to apply). Both starters are plain ES modules with no build step; they drop into a Vite vanilla project unchanged when the user wants a production build.

Both starters are complete working examples. Replace their lessons, names and tokens, and build on their engines. `assets/example-fridge/` is a third worked example, for a real thing drawn flat; it holds only one lesson's own files and runs laid over a copy of the 2D starter. If an engine falls short for your scene, fix or extend it in your copy and say so in your report; do not work around it in every lesson.

In the 2D starter, set the site's storage prefix once, as `data-storage` on `<html>` in `index.html` (or `deck.html`), and the page `<title>`. The tab icon takes the accent colour by itself.

Delete what you do not ship. A lesson site does not need `deck.html`, `css/deck.css` or `js/deck/`; a presentation does not need `index.html`, `js/main.js`, `js/course.js`, `js/cards.js` or `js/lessons/`. Each entry page loads only its own files, so removing the other set breaks nothing.

**One HTML file.** When the user wants a single file (the usual case for a presentation, and whenever they say "like a Claude artifact", "one file", "something I can send"), build and test in the folder as normal, then pack it:

```
python <skill>/scripts/bundle.py <project-folder> --entry deck.html --out <project-folder>/dist/<name>.html
```

**Output folder.** When the user names one, always use this layout, even if they did not ask for a single file: the project in `<folder>/source/` and the packed file at `<folder>/<name>.html`. Most people cannot run a dev server, so the packed file is the thing they will open. Open the packed file once to confirm it runs, and hand over that file. `--entry index.html` packs a lesson site or the 3D starter the same way. `references/deck.md` §7 lists the few coding rules that keep a project packable.

What the starters deliberately leave out, so add only if the brief needs it: search (`Ctrl K` finder), translations, a metric strip, a goals checklist, a what-changed list, play / pause for timed events, in-scene clicking in 3D, rendered lesson thumbnails. The component anatomy for each is in `references/ui-ux.md` §3.5 and the engine references have recipes. A site with four good lessons and none of these is a better result than a site with all of them and thin lessons.

### 4. Skin it through tokens

Change colours, fonts, radii and the backdrop in the token block only (`css/tokens.css` in 2D, the `:root` blocks of `css/app.css` in 3D). Paper is never pure white, ink never pure black, and there is exactly one action colour. In dark mode keep the objects light and darken the floor and chrome. `references/ui-ux.md` has the component anatomy and the type scale.

Both starters switch theme through `js/theme.js`: the new theme opens as a circle growing out of the toggle button, with a colour cross-fade as the fallback. Keep it. A theme that flips instantly is the most abrupt moment an interface can have, and it undoes the calm the rest of the motion builds.

### 5. Build the key screen first

Make **one lesson complete** before starting a second: every region of the shell filled with real content, the scene mid-lesson with one object in the accent state, two or three labels on it, the third view highlighting the matching line or row. Screenshot it at about 1440 × 900 and judge it before writing a second lesson: layout problems found now are fixed once, found later they are fixed in every lesson. A weak key screen is not rescued by more lessons.

### 6. Extend the picture vocabulary

Add the parts your subject needs, following the engine reference: in 2D, functions that return SVG markup built from `prism()` and token-backed classes; in 3D, functions that return a `Group` built from primitives in real units. Colour comes from tokens or a small named palette, never from scattered hex values.

Make every solid soft, because rounded chrome around sharp objects looks like two products. In 2D, draw actors with `pillow()` (every outline corner rounded, no inner edge lines, a highlight along the top's front edge) and countable units with `prism()` and an `r`. In 3D, build from `plate`, `raised`, `profile`, `rbox` and `rcyl`, which round the outline and bevel the edges; raw boxes and cylinders give uneven ink lines and a CAD look. Keep a hard edge only where sharpness is the point. For node-and-link subjects in 2D, use the declarative diagram scene and write no scene code at all. None of this rounding applies to a realistic drawing of a real thing: there the outline follows the thing itself (previous section).

### 7. Write the lessons

Follow the schema in the engine reference and the writing rules in `references/content-brief.md` §5.6: second person, present tense, one idea per step, name what is visible, concrete numbers before the general rule, at most one callout per step. Keep ids stable across steps so things glide instead of blinking. Put each lesson's numbers in named constants at the top of its file and derive every tag, sentence and table value from them (the starter's `caching.js` shows the pattern). The usual arc is Problem or Concept → Steps → Result → Cost or Recap.

For motion, read `references/motion.md`. The short version: old things leave, survivors move, new things arrive in sequence, links draw after their ends land, labels pop last; then the scene is still unless something truly flows.

### 8. Verify in a browser

Do not hand over without running it.

**Start with the check page.** `scripts/serve.py` serves it at `http://localhost:<port>/__check` (add `?entry=deck.html` for a presentation). It opens the project at four window sizes at once, walks every step of every lesson, and lists what is wrong: script and loading errors, labels off the picture or over each other, the right-hand column not fitting, a Next label that wraps, sideways scroll, a step that looks different when reached backwards, by quick presses or from a link. Open it, wait until the page title starts with "Check done" (`window.__check.done`), read the report (the page's text, or `window.__check.text`), fix every problem, look at every note, and run it again until it is clean. It takes about a minute.

Then look, because the check page measures and does not see. `/__check?sheet` lays every step out side by side: one screenshot of it shows the whole lesson. Take it in light, with `&theme=dark`, and with `&size=390x844`, and open single steps full size where something looks off. `references/stage-2d.md` §10 has the details.

What the check page does not cover is still yours:

- Reload the page fully after each edit (a change of `#hash` alone does not reload modules, so you would be testing old code).
- Console is free of errors on load and while stepping.
- Step through every step of every lesson with the arrow keys; go backwards too.
- Each step changes something visible, and exactly one thing is in the accent state.
- At 1440 × 900 the right-hand column fits without scrolling on every step (step card, code and table together). If it does not, cut words, code lines or table rows; do not shrink the type.
- The numbers in the picture, the text and the third view match.
- Deep link to a middle step loads correctly; the last step's button leads to the next lesson.
- For a hands-on 3D lesson (controls instead of steps): every value of every control; the formulas, readouts and labels agree for each; any action button (such as Lift) at both ends of its motion; no label covers another while parts move; a label whose part is missing for some values still points somewhere sensible.
- For a presentation: every slide with the arrow keys and with Page Down, the overview (`O`), the notes (`N`), and the packed single file opened on its own (`references/deck.md` §8).
- Light and dark themes, and the switch between them: it should sweep or fade, not flip (wait a second after clicking before judging colours).
- A narrow window: under 900 px the picture stays on screen while text and controls scroll (both starters do this). For a presentation, a phone check only needs no sideways scroll and nothing broken: it is made for a big screen.
- With reduced motion on, the scene still reaches the right state.

The engine references list selectors and a console handle for checking these by script. If the browser pane or tab is hidden, animations are throttled and screenshots catch them mid-flight; use a foreground or headless browser for timing-sensitive checks (in Playwright, `await page.bringToFront()` first), and wait for the final state (poll the value you are checking) rather than a fixed delay: a covered window slows animation and fixed waits then fail.

Fix what you find, then report what you built, what you assumed, and anything left out. Write the report for someone who has never seen this skill: describe what is on screen, not which starter or engine produced it.

## Rules worth keeping

- **No framework, no animation library.** The shell is template strings and delegated events; the stage owns its own `requestAnimationFrame` loop. This keeps the output small and the moving parts few. Add three.js only for 3D.
- **Everything procedural.** No image or model files for the scene; text on objects is drawn to a canvas. It stays themeable and reviewable. Realism comes from drawing well in code (accurate outlines, gradients for round and muscular forms, real branching), not from pasting pictures in.
- **Realistic before schematic.** Anything with a real form is drawn as that form, to textbook-illustration standard, with reference pictures asked for when it matters. Boxes are for abstractions only.
- **Closed-form over simulation.** Give each lesson a small `solve()` or scripted behaviour whose result is known to be right, and derive every displayed number and any code listing from the same parameters.
- **Honest scope.** Show unbuilt sections only if they say so when clicked. Say in the UI what the model simplifies.
- **Original work.** The reference sites are for learning the method. Give each build its own subject treatment, text, artwork and skin; do not reproduce their lessons, illustrations or branding. The bundled examples (binary search, caching, a queue under a sale spike, a lever, a refrigerator) are demonstrations: a request on the same topic still gets its own cast, text and layout.

## Reference files

| File | Read when |
|---|---|
| `references/pattern.md` | you need the style families, the invariants in depth, or want to explain the approach |
| `references/design-approach.md` | choosing shape, stage, metaphor, third view, skin; scoping |
| `references/ui-ux.md` | building or changing shell components, labels, type, responsive behaviour, accessibility |
| `references/motion.md` | timing, easing, choreography, flow, camera, reduced motion |
| `references/content-brief.md` | gathering inputs, lesson schemas per shape, writing rules, review checklist |
| `references/example-prompts.md` | the user asks how to request a site, or you need to see what a complete request contains |
| `references/stage-2d.md` | working in `assets/starter-2d` |
| `assets/example-fridge/` | drawing a real thing flat: a complete lesson to read as the model (start with its `README.md`) |
| `references/deck.md` | building a presentation, or packing anything into one HTML file |
| `references/stage-3d.md` | working in `assets/starter-3d` |
