# 4. Animation and motion-graphics guide

How the reference sites move, why, and the numbers to reuse.

## 4.1 Principles

1. **Motion is the explanation.** The learner should be able to say what changed by watching. If a transition would look the same played backwards, it is decoration.
2. **Derive, do not script.** A step declares a state. The engine works out who enters, who moves, who leaves. Authors never write timelines for ordinary steps.
3. **Sequence tells cause.** Old things leave → survivors move → new things arrive → connections draw → traffic starts → labels appear. Keep that order.
4. **Settle, then be still.** After a transition the scene stops, unless something is *supposed* to flow (traffic, current, fire). Idle loops are reserved for things that are continuous in the real system.
5. **Movement in JavaScript, colour in CSS.** Positions, sizes and paths are tweened numbers. Fills, strokes and opacity states are classes with a CSS transition.
6. **Fast in the UI, slower on the stage.** Chrome reacts in 150–350 ms. Scene changes take 0.5–1.3 s so the eye can follow.

## 4.2 The engine model

One `requestAnimationFrame` loop owns all scene motion. No animation library is needed.

- Every drawable is a **keyed actor** with numeric props (`x, y, z, scale, opacity`, plus custom ones such as `t` for draw progress or `w` for width).
- `set(targets)` gives each actor a **segment**: `{from, to, delay, dur, ease}`.
- Diff rule: in targets and visible → tween from where it is. In targets and hidden → place at its start pose and enter. Visible and not in targets → leave.
- The loop **sleeps** when nothing is tweening. 3D stages render on demand.
- Clamp frame delta to ~50 ms so a background tab does not cause jumps.
- A **reduced-motion flag** makes `set()` apply final values immediately.

## 4.3 Easing set

Six curves cover everything.

```js
linear: t => t
in:     t => t * t                                  // leaving
out:    t => 1 - (1 - t) ** 3                       // arriving, lifting
inOut:  t => t < .5 ? 4*t*t*t : 1 - (-2*t + 2) ** 3 / 2   // the default
back:   t => 1 + 2.7*(t-1)**3 + 1.7*(t-1)**2        // pop with overshoot
drop:   t => t ** 2.3                               // falling under gravity
```

CSS house curves: `cubic-bezier(.2,.7,.2,1)` for anything that settles into place; `cubic-bezier(.34,1.56,.64,1)` for small springy pops (ticks, badges).

## 4.4 Timing table

| Motion | Duration | Ease | Extra |
|---|---|---|---|
| Move / re-layout | 560 ms (dense scenes) to 820 ms (sparse) | inOut | |
| Enter: solid drops in | 420–600 ms | drop | from 100–140 px above; squash on landing |
| Enter: 3D part | 720 ms | out (position), back (scale 0→1) | from ~46 units above |
| Enter: label pops | 320–400 ms | back | from scale 0.3 |
| Exit: solid | 220–420 ms | in | rise or sink 20–70 px while fading |
| Exit: label | 130–180 ms | in | to scale 0.3 |
| Lift for inspection | 300 ms | out | 16 px up |
| Swap two things | 760 ms | inOut | along a raised arc |
| Link / wire draws | 560–620 ms | inOut | after both ends have landed |
| Camera re-frame | 620–860 ms (2D), 1100–1300 ms (3D) | inOut | zoom out *before* content that will not fit |
| Quarter turn (3D) | 620 ms | inOut | |
| Stagger between siblings | 70–150 ms | | 130 ms is a safe default |
| Callouts after a scene change | start 1000 ms later, 60 ms apart | | |
| Step text out / in | 150 ms / 320–360 ms after 110–130 ms | CSS settle | ±24–36 px in the direction of travel |
| Colour / state change | 300–400 ms | CSS | |
| Hover | 150 ms | CSS | |
| Number counting up | 900 ms | out | |

## 4.5 Step-transition choreography

For a step that removes, changes and adds things at once (values from the System Design engine):

| Order | What | Starts at | Lasts |
|---|---|---|---|
| 1 | removed things sink and fade | 0 | 420 ms |
| 2 | camera starts to re-frame | ~170 ms | 820 ms |
| 3 | surviving things glide and morph | ~230 ms | 820 ms |
| 4 | new things drop in, back to front | ~850 ms, then +130 ms each | 680 ms |
| 5 | new links draw | 60 ms after both ends land, +90 ms each | 560 ms |
| 6 | traffic starts; changed things get a floor pulse | when all tweens end | pulse 1.5 s |

If nothing is removed or changed, later phases start immediately. The whole transition should finish within about 2.5 s; if it does not, the step is doing too much.

## 4.6 Secondary motion

Small physical touches that make blocks feel like objects. Use sparingly.

| Effect | Formula / value | Where |
|---|---|---|
| Squash on landing | 460 ms; `k = e^(−4.5t)·sin(3.5πt)·1.5·(1−t)`; `scaleY *= 1 − amp·k`, `scaleX *= 1 + amp·k/2`; amp 0.04 (big) to 0.14 (small) | anything that drops |
| Arc | add `height·sin(πt)` to z during a move | hops between containers; the 2D engine's `arc` target key |
| Bob | sine float, period 3.4 s, amplitude ~3 px | an object being held up for inspection |
| Shake | `dx = amp·sin(6πt)·(1−t)` | a rejected or failed action |
| Shadow response | shadow stays on the floor; fades as the object rises | all solids |
| Floor ring | scale .78→1.38, opacity 0→1→0, 1.4 s | where something just landed or was touched |

## 4.7 Flow: showing that something travels

| Technique | How | Reads as |
|---|---|---|
| **Beads on a path** | spawn at a rate (0.8–5 per second), move at a constant ~150 px/s using `getPointAtLength`, colour by kind, small pop ring on arrival. Make them **big enough to follow**: System Design draws a request as a filled circle of radius 4.3 with an ink outline (about 10–11 px across), stopping 16 px short of the arrowhead; replies travel back in a second colour | requests, messages |
| **Marching dashes** | `stroke-dasharray` + animated `stroke-dashoffset`, 0.65–0.7 s linear loop. Thin dashes read as "this line is live", not as things travelling; for traffic use beads | an active link, a walked path |
| **Instanced dashes along a 3D polyline** | capsules repositioned every frame; speed `1 + 14·√(I / 20 mA)` so more current looks faster | electric current |
| **A single tagged packet** | one dot with a label card attached, moving at constant speed along lanes | one message you can open |
| **Self-drawing line** | dash-offset from length to 0, or `geometry.setDrawRange` on a tube | a new connection, a wire being plugged in |
| **Bounce** | the bead reaches the end, changes colour, retraces the route | request then response |

Give every flow colour a legend entry. Provide Pause and Replay when anything loops.

## 4.8 Camera as a teaching device

- **Auto-frame.** After planning a step, fit all visible actors with padding and tween the view. Reuse the previous framing when the new content still fits and has drifted less than about 12%, so small additions do not make the picture jitter.
- **Reveal by pulling back.** Start tight on one actor; widen as others join.
- **Zoom out first.** When the next layout is wider, widen the view over ~380 ms before moving the actors.
- **3D drafting angle.** Orthographic, elevation 41–43°, azimuth 36° or 45°, for a model with depth. A subject that lives in one upright plane (gears, a clock face, a lever seen from the side) is hidden by that angle: face the plane instead, about azimuth 20° and elevation 25°, and make that the lesson's home view. Rotation in quarter turns keeps every view "designed". A top-down view is a second fixed stop.
- **Shots in a procedure.** Each stage has an authored framing (wide for gathering, close for the delicate action).

## 4.9 Motion in the 3D look

- **Parts arrive one by one**, 130 ms apart: fall while scaling up with a little overshoot.
- **Wires and ropes draw themselves** end to end; plug ends pop before and after.
- **State shows on the object:** an LED's emissive intensity and a glow sprite scale with the solved value; a switch blade rotates; a button cap dips 1.3 units in 90 ms; a beam tilts with a slight overshoot.
- **Assembly:** parts lift from a flat layout and fly along curved paths to their mounts; fasteners spin in.
- **Ambient loops only where real:** flame flicker, smoke puffs, a spinning wheel.
- **Hover** changes the cursor and shows a tooltip; **selection** draws a ring on the surface beneath the part.

## 4.10 UI motion

| Element | Motion |
|---|---|
| Lesson open | side cards rise 8 px and fade in, 500 ms, staggered 80 / 180 / 280 ms |
| Step rail | line fills to the current dot; dot colour 250 ms |
| Step number and kind chip | rise 5 px, 300 ms |
| Changed value chip | scale .9→1 and fade, 450 ms after 300 ms |
| Accordion | `grid-template-rows: 0fr → 1fr`, 340–360 ms |
| Popover / search | fade + 8 px + scale .985→1, 180–200 ms |
| Toast | drops in with a slight overshoot, 320 ms; out 200 ms |
| Theme switch | never an instant flip. System Design: the new theme **opens as a circle growing out of the toggle button**, 560 ms, `cubic-bezier(0.4, 0, 0.2, 1)`. Algo Lab: a whole-page cross-fade. Details below |
| Theme button | icon turns −18° on hover with a springy ease (`cubic-bezier(.34, 1.56, .64, 1)`, 450 ms); moon and sun swap |
| Lesson card done | hops 5 px, 700 ms; tick badge springs in |
| Loader | progress bar with a moving sheen; label counts the real work ("Drawing the lessons · 18 / 68") |

### The theme change

Changing theme repaints every pixel at once, so an unanimated switch is the single most abrupt event in the interface. Both newer sites soften it with the View Transitions API, which keeps a picture of the old page on screen while the new one appears.

| | System Design | Algo Lab |
|---|---|---|
| Effect | circular reveal from the toggle button | cross-fade |
| How | `document.startViewTransition(apply)`, then animate `clip-path: circle(0 at x y)` → `circle(R at x y)` on `::view-transition-new(root)`, where `(x, y)` is the button centre and `R` reaches the farthest window corner | `document.startViewTransition(apply)` with the browser's default animation |
| Timing | 560 ms, `cubic-bezier(0.4, 0, 0.2, 1)` | browser default (about 250 ms) |
| CSS needed | `::view-transition-old(root), ::view-transition-new(root) { animation: none; mix-blend-mode: normal; }` so only the reveal plays | none |
| Scene | SVG is rebuilt in the new palette inside the transition callback | scene colours are CSS variables; fills also carry `transition: fill .4s` |

Rules: apply the theme inside the transition callback so the browser captures the finished new state; anything that does not follow CSS (a WebGL scene's ink colour) must be redrawn synchronously in that callback; with reduced motion on, or without the API, change at once or fall back to a short colour cross-fade.

## 4.11 Reduced motion

One switch, three effects:

1. The scene engine applies final states with no tween (or runs tweens 20× faster to keep ordering).
2. Loops are off: no beads, no marching dashes, no bob, no ambient effects.
3. CSS: `animation: none; transition: none` (or durations of 0.01 ms) under `@media (prefers-reduced-motion: reduce)`.

Offer the same switch in settings so it can be set by hand.

## 4.12 What makes it look smooth

The motion on the reference sites feels fluid for specific, repeatable reasons.

| Cause | Detail |
|---|---|
| Every position is eased | Cubic in-out for moves, cubic-out for arrivals. Nothing that changes place uses linear timing; linear is reserved for things that flow at constant speed (beads, dashes) |
| Tweens start from where the object IS | A new step interrupts cleanly: the next tween begins from the current interpolated value, so rapid stepping never snaps |
| Sub-pixel values | Positions are kept as fractions (rounded to 2 decimals for SVG) and applied as transforms, so slow moves do not stair-step |
| Overlap, not sequence | Neighbours start 70–150 ms apart while the previous one is still moving. The eye reads one gesture |
| Early opacity | A thing fading in is fully opaque after the first 40% of its move, so it is solid while it travels instead of ghosting |
| Follow-through | A small squash on landing, a hop on a move, an overshoot on a pop: 5–15% amplitude, under half a second |
| Shadows move too | The ground shadow stays put and fades as the object rises, which sells height without any extra animation |
| Colour changes are cross-fades | State changes use a 300–400 ms CSS transition on fill and stroke, never an instant swap. The biggest colour change of all, the theme switch, gets a full-page reveal (§4.10) |
| The camera eases and mostly holds | View changes are tweened like everything else, and the view is kept still when the new content fits |
| One clock | A single `requestAnimationFrame` loop drives all scene motion, with frame time clamped (50–64 ms) so a hiccup cannot cause a jump |
| Clean pixels | Vector SVG in 2D. In 3D: pixel ratio of at least 1.5, a multisampled colour pass, and an outline that thins with zoom |
| Nothing fights | Movement belongs to the engine and colour to CSS. Mixing the two on one property produces stutter |

If a build feels jerky, check these in order: a linear ease on position; a tween restarting from its start value instead of the current one; two systems animating the same property; whole SVG subtrees being rebuilt each frame when only a transform needed to change.

## 4.13 Review checklist

- Can you tell what changed with the text hidden?
- Does anything move that did not change?
- Is there exactly one thing in the accent state?
- Do new things arrive in a readable order, with links after their ends?
- Does the scene come to rest? If something loops, is it a real flow, and can it be paused?
- Does the camera hold still when the content still fits?
- Does any position change use a linear ease, or snap when you step quickly?
- Is the step still clear with reduced motion on?
