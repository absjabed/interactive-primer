# 5. Content brief: what to provide for a new site

Everything a builder (a person or an agent) needs from you to produce a site in this style. Fill in the template in §5.7; the rest of this guide explains each part.

## 5.1 The minimum

A site can be started from five things:

1. **Subject and audience** in two sentences.
2. **Lesson shape** (walkthrough, playback, live bench, or procedure film).
3. **Course outline**: chapters and lesson titles.
4. **One lesson written in full** against the schema for that shape.
5. **A skin choice**: one of the four style families, or brand colours and fonts.

Everything else can be drafted by the builder and corrected by you. The fully written lesson matters most: it fixes the voice, the step size and the picture vocabulary for all the others.

## 5.2 Course-level content

| Item | Format | Example |
|---|---|---|
| Site name and mark | 1–2 words, plus an optional highlighted word | Algo **Lab** |
| Tagline | three verbs or one clause | Discover · Experiment · Build |
| One-paragraph description | 30–50 words, says what the learner does | "Watch the internet work, packet by packet…" |
| Audience and prior knowledge | one sentence each | "Beginners; no electronics background." |
| Chapters | 3–14, each `NN. Title` | 01. Foundations |
| Lessons per chapter | 3–13 titles, 1–4 words each | Big-O Notation · Memory & Pointers · Recursion |
| Lesson meta (optional) | minutes, level | 10 min · Beginner |
| Picture vocabulary | the primitives and their states (see design approach §2.4) | block, tray, tag; active / found / ruled out |
| Glossary of role colours (if any) | role → colour | cache = green, database = lilac |
| Languages | list; English is the source | en, es, bn |

## 5.3 A walkthrough lesson

Per lesson:

| Field | Rule |
|---|---|
| `id` | kebab-case, used in the URL |
| `title` | 1–4 words |
| `summary` | one line: what the learner will find out |
| `goals` (optional) | 4–6 outcomes, each tied to the step that delivers it. Needs a goals card (not in the starter) |
| `code` (optional) | pseudocode as plain indented text, 6–14 lines |
| `steps` | 5–14 |

Per step:

| Field | Rule | Example |
|---|---|---|
| `label` | 1–4 words; appears in the rail and on the Next button | Double the input |
| `kind` | one of your 5–7 kinds | Concept |
| `title` | optional longer heading; defaults to the label | |
| `body` | 1–2 paragraphs, each 1–3 sentences; say what changed in the picture | "Give them 4 items instead of 2. One platform has not changed…" |
| `note` | optional, one per step: `{title, text}` | Notice — "On small inputs almost anything is fast." |
| `state` | the scene at this step, in the scene's own vocabulary | `{ n: 4 }` or `{ nodes: {…}, links: {…} }` |
| `facts` | optional rows `{label, detail?, value, active?}` + footnote | O(n²) · quadratic · 16 |
| `lines` | optional pseudocode lines to light | `[4, 5]` |
| `changes` | optional diff list: `+ added`, `~ changed`, `− removed`. Needs a what-changed card (not in the starter) | `+ DNS resolver` |
| `metrics` | optional values for the metric strip. Needs a metric-strip component (not in the starter) | `{ dns: 20, total: 80 }` |

The usual arc: **Concept or Problem → several Steps → Result → Cost or Recap.**

## 5.4 A live-bench lesson

| Field | Rule | Example |
|---|---|---|
| `id`, `title`, `cardTitle` | card title may be numbered | "3. Series circuit" |
| `heading` | a plain-language claim, not a topic | "Current needs a loop" |
| `lede` | 1–2 sentences | |
| `features` | three icon bullets; at least one says what to click | "Click the switch to open or close it" |
| `params` | 1–3 controls: `{key, label, type: choice / range / toggle, value, min, max, step, unit, options}` | R1: 100 / 220 / 470 / 1k Ω |
| `solve(values)` | the relationship in closed form, returning the numbers every view needs | `I = V / (R1 + R2)` |
| `parts(values)` | what is on the bench: `{id, key, build, at}` | battery, r1, r2, led |
| `callouts` | 3–6: `{anchor, title, body}`; state behaviour, not just names | "PULL-DOWN — 10 kΩ keeps pin 2 LOW when released." |
| `components(values)` | parts list with live values | Resistor R1 · 220 Ω |
| `maths(values, solved)` | the formula with this scene's numbers substituted, then one sentence of meaning | `I = 3.0 V ÷ 10 Ω = 300 mA` |
| `code` + `sim` (if programmable) | the listing with `{{param}}` placeholders, and a scripted behaviour that uses the same params | `delay({{rate}})` |

## 5.5 A procedure lesson

| Level | Fields |
|---|---|
| Lesson | title, 4–10 **stages** |
| Stage | card title (2–3 words), title, one-sentence description, `explanation` (2 short paragraphs: why it works), `tips` (2–3 warnings or alternatives), 3–4 **actions** |
| Action | label (imperative, 3–5 words), the object it concerns, the one label to show on the scene, optional camera shot |
| Build guide extras | bill of materials (quantity, name), tools, "you'll need" per step, pin map, safety note, variants (`{boardA, boardB}`) |

Include at least one **mistake shown in the scene** per lesson, labelled ("Hidden from the air").

## 5.6 Writing rules

Observed in every reference lesson:

- **Second person, present tense, short declaratives.** "Lift the middle block. It is smaller than 30."
- **Name what is on screen.** Use the numbers and labels visible in the picture.
- **One idea per step.** If a step needs "and then", split it.
- **Concrete before general.** Show it with 8 items, then say `log₂ n`.
- **Callouts carry the rule; body carries the event.**
- **Plain words.** Introduce a term in bold once, with its meaning in the same sentence.
- **No exclamation marks, no jokes that need tone of voice, no "simply" or "just".**
- **Say what is simplified** where a careful reader would object.
- Typographic characters: `−` for minus, `×` for times, `→` for "becomes", curly quotes.

Length budget per walkthrough step: title ≤ 6 words, body ≤ 60 words, callout ≤ 30 words. Step labels ≤ 18 characters: they appear on the Next button ("Next: <label>") and under the rail dots, and from about 20 the button wraps to two lines. A lesson title of 15 characters or fewer keeps "Next lesson: <title>" on one line; up to 24 it wraps to a second line inside the same button, which is acceptable.

**One model, many views.** Put the lesson's numbers in a few named constants at the top of the lesson file and build tags, body text and table values from them. Numbers typed separately in three places will disagree after the first edit.

**Derived numbers are estimates.** A figure you work out from the given ones (2,400 ms ÷ 40 ms = 60 queries) is a model, and the model is an assumption. Use it in a tag, a note or speaker notes, keep the headline figures to numbers the user gave, and list every derived number in your report. If the user gave no numbers at all, every figure is an example: use round ones, say so on screen in one short line, and list them in the report.

## 5.7 Brief template

Copy, fill in, and hand over.

```markdown
# Site brief

## Identity
- Name / mark:
- Tagline:
- Description (30–50 words):
- Audience and assumed knowledge:
- Languages:

## Shape and stage
- Lesson shape: walkthrough | playback | live bench | procedure film
- Stage: 2.5D isometric SVG | flat drawing of a real thing (front, side or cut open) | 3D
- Third view beside picture and words: pseudocode | facts | what-changed | schematic | maths | bytes | serial log | bill of materials

## Skin
- Style family: paper & coral | sticker mono | blueprint | workbench | custom
- Paper colour / ink colour / action colour:
- Fonts (UI, mono, optional display):
- Backdrop motif:
- Light only, or light + dark:

## Reference pictures (for real things)
- Images or diagrams that show the look and level of detail you want (files or links):
- Are they yours to reuse, or for reference only?

## Picture vocabulary
- Nouns (primitives):
- Containers:
- Relationships (links):
- States and how each looks:
- What moves:

## Outline
01. Chapter
   - Lesson — one-line "the learner can see why ___"
   - …

## Kinds and callout labels
- Step kinds (5–7):
- Callout labels (3–5):

## One lesson in full
(use the schema for the chosen shape; real text, real numbers)

## Out of scope for the first release
- …
```

### Short form for one lesson

Most requests are for a single lesson. This is all that is needed:

```markdown
# One-lesson brief
- Subject, and the sentence the learner should be able to say afterwards:
- Audience and what they already know:
- Step labels (5–14), in order:
- The things in the picture, and their numbers:
- Beside the picture: code | table | formula | none
- Look: main colour, fonts, light only or light + dark
```

The site name and the chapter title default to the subject. No course outline is needed.

## 5.8 Review checklist for a finished lesson

- Do the step labels read as a story in the rail?
- Does each step change exactly one thing a viewer can point to?
- Is there one accent-state object and at most one accent tag per step?
- Do the picture, the text and the third view show the same numbers?
- Does the last step state the cost, rule or takeaway?
- Does the Next button on the last step lead somewhere?
- Is anything on screen unlabelled that the text refers to?
