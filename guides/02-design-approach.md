# 2. Design approach

How to decide what to build before drawing anything. Follow the order; each decision narrows the next.

## 2.1 Start from the learner's question

Write one sentence per lesson in the form **"After this, the learner can see why ___."** If the blank is a definition ("what a cache is"), the lesson will be dull. If it is a consequence ("why most reads never reach the database"), there is something to watch.

A course is 10–90 such sentences grouped into chapters of 3–13. Order them so each lesson reuses the picture vocabulary of the one before.

## 2.2 Choose the lesson shape

Four shapes were found. Pick one per site; mixing them breaks the shell.

| Shape | The learner does | Scene changes by | Use when the subject is | Seen in |
|---|---|---|---|---|
| **Walkthrough** | presses Next | authored steps (5–14) | an argument or a process with a fixed order | Algo Lab, System Design |
| **Playback** | presses Play, opens what flows | timed events inside each step | things travelling between places over time | Protocol Explorer |
| **Live bench** | changes values, flips parts | parameters → `solve()` → scene | a relationship between quantities; a device to operate | Electronics 101, ESP32, Arduino |
| **Procedure film** | watches, scrubs, replays | stages → actions on a timeline | a physical skill or an assembly | Backcountry 101, RoverKit |

Rules of thumb:

- If the order of ideas matters more than the values, use a Walkthrough.
- If the learner should discover a relationship, use a Live bench with 1–3 controls, not a Walkthrough with ten steps of numbers.
- If the subject is "how to do X with your hands", use a Procedure film and end with something to operate.

## 2.3 Choose the stage: 2.5D SVG or 3D

| Question | 2.5D isometric SVG | 3D (three.js) |
|---|---|---|
| Are the things abstract (values, servers, messages)? | yes | no |
| Does the learner need to look around or behind an object? | no | yes |
| Must it be crisp at any zoom, light to load, easy to theme light/dark? | yes | harder |
| Is the object's real shape the point (a board, a tool, a mechanism)? | no | yes |
| Budget per lesson | hours | a day or more per new part |
| First load | ~100 kB of JS | ~600–800 kB with three.js |

Default to SVG. Go 3D only when shape and spatial relationship are what is being taught.

## 2.4 Find the metaphor and its primitives

A lesson needs one metaphor built from a handful of repeatable primitives. List them before designing.

1. **Name the nouns.** What are the countable things? (blocks of work, servers, packets, parts.) Each becomes a primitive.
2. **Name the containers.** What groups them? (a tray, a zone, a board, a mat.)
3. **Name the relationships.** What connects them? (pointer, link, wire, rope.)
4. **Name the states** a thing can be in, and give each a visual: active, done/found, ruled out, broken, hot, selected. Keep to five or fewer.
5. **Name what moves.** Traffic along links, a pointer walking a row, current through a wire, a part flying to its mount.

Test: can every lesson in the first chapter be drawn with those primitives alone? If a lesson needs a new one-off drawing, change the metaphor or drop the lesson.

Examples from the research:

| Subject | Nouns | Container | Relationship | Moves |
|---|---|---|---|---|
| Big-O | unit blocks of work | platform per algorithm | none | blocks dropping in as n grows |
| Merge sort | numbered blocks | trays | comparison tag | blocks hopping between trays |
| Request lifecycle | laptop, resolver, server | none | arrows | beads along arrows |
| Open and closed circuit | battery, bulb, switch | bench | wires | dashes along wires, bulb glow |
| Lighting a fire | logs, kindling, tinder, match | fire ring | none | hands-on actions, flame, smoke |

## 2.5 Decide the three synchronised views

Every lesson shows the same state three ways. Choose the second and third views to suit the subject.

| View | Options |
|---|---|
| 1. The picture | the stage |
| 2. The words | step card (title, 1–2 short paragraphs, one callout) or overview tab |
| 3. The symbolic view | pseudocode with lit lines · a facts table · a "what changed" diff · a schematic · a formula with live numbers · a packet's bytes · a serial log · a bill of materials |

If you cannot name the third view, the subject may be too thin for this format.

**Realistic first.** If the subject has a real form (a body, a machine, a building, a plant), the metaphor is the thing itself, drawn realistically to textbook-illustration standard, with reference pictures requested from whoever asked. Blocks, trays and nodes are metaphors for things that have no form: use them only there.

## 2.6 Pick a skin

Choose one of the four style families in `01-pattern-and-lineage.md` §1.4, or define your own with this checklist:

- **Paper:** an off-white with a little warmth (or a cool near-white for a technical feel). Never pure white.
- **Ink:** a dark blue-black or brown-black. Never pure black.
- **One action colour.** It is used for the primary button, the current step, focus rings, progress, and the "look here" state in the picture. A second colour is allowed only for a second meaning (success, danger).
- **Role colours** (only if the picture has named actors): define up to six pastels, each with a lighter top and darker side; use no more than four in one scene, and keep a role's colour the same in every lesson. Avoid a neutral grey role: it reads as "switched off". Skip any role colour close to the accent's hue: with a blue accent, a light-blue role reads as "look here".
- **Corner softness:** one radius per size class, applied to objects in the scene as well as to cards and buttons (see UI/UX guide §3.8).
- **Type:** one family for UI, one monospace for code and numbers. Optionally a condensed uppercase face for labels on "workbench" skins.
- **Backdrop motif:** a quiet pattern that says what world we are in: diamond grid, graph paper, topographic contours, cutting mat, circuit traces.
- **Surface rule:** choose one and keep it: hairline + soft shadow, or thick outline + hard shadow, or square 1 px rules.

Dark theme: keep the objects light and darken only the floor and chrome. It preserves contrast and halves the design work.

## 2.7 Design the key screen first

Before any code, produce one image or one static HTML page of the busiest moment of a typical lesson at 1440 × 900, with real content. It must show:

- the shell with every region filled,
- the scene mid-lesson with one thing in the accent state,
- two or three labels on the scene,
- the symbolic view with its highlight,
- the primary button reading "Next: …".

Everything else is derived from this screen. If it does not look good, more features will not fix it.

## 2.8 Scope honestly

The reference sites ship without quizzes, accounts, a backend or analytics, and three of them ship with empty tabs. What they do not cut: every lesson has a finished scene, steps are deep-linkable, keyboard works, and the last step leads to the next lesson. Cut features, not finish.

A sensible first release of a course: one chapter, 4–6 lessons, one shell, one theme, English only. If the request is for one or two lessons, build exactly those and nothing around them: no placeholder lessons, no empty chapters. The counts in these guides describe courses, not minimums.
