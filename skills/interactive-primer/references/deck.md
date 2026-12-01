# Presentation mode (`assets/starter-2d/deck.html`)

A presentation built the same way as a lesson: one picture stays on screen and each click changes it. Read this before building a talk, a pitch, a briefing or any "click through it in a meeting" page.

## Contents
1. What changes from a lesson
2. File map
3. Deck format
4. Writing slides
5. Frame and controls
6. Pictures
7. One HTML file
8. Checking a build
9. Pitfalls

## 1. What changes from a lesson

The engine, the shapes, the motion and the theme switch are the lesson site's. The frame and the writing are different, because the reader is now an audience listening to a speaker.

| | Lesson | Presentation |
|---|---|---|
| Who reads | one learner, at their own pace | a room, at the speaker's pace |
| Words on screen | 1–2 short paragraphs per step | one headline, one sentence, one number |
| Where the detail goes | in the step text | in the speaker notes |
| Frame | course tree, step rail, cards | the slide fills the window; a thin bar at the bottom |
| The picture | one per lesson | one per **section**; word-only slides between sections |
| Moving on | Next button, arrow keys | arrow keys, Space, a clicker (Page Up / Page Down), swipe |
| Finding your place | the step rail | the overview (`O`): every slide as a card |
| The third view | code, a table, a formula | the big number (`figure`), backed by the accent tag on the picture |
| Delivered as | a folder of files | one HTML file |

The seven properties in `SKILL.md` still hold. Read "lesson" as "section".

## 2. File map

```
starter-2d/
  deck.html            the presentation page (lessons use index.html)
  css/deck.css         presentation frame; loads after tokens.css and app.css
  js/deck/main.js      frame: slides, keys, overview, notes, timer, print handout
  js/deck/slides.js    THE DECK: replace this with the talk
  js/theme.js          theme switch (shared)
  js/engine/*          stage, parts, diagram (shared with the lesson site)
```

`index.html`, `js/main.js`, `js/course.js`, `js/cards.js` and `js/lessons/` belong to the lesson site. Delete them from a project that is only a presentation, or leave them; `deck.html` does not load them. Set `<title>` and `data-storage` in `deck.html`; the tab icon takes the accent colour by itself.

Run with `python scripts/serve.py <project-folder> 4173` and open `/deck.html`.

## 3. Deck format

`js/deck/slides.js` exports one object:

```js
export const DECK = {
  title: 'Surviving the Spike',
  sections: [
    { title: '', slides: [ /* word-only slides */ ] },
    {
      title: 'The spike',
      createScene: (el, slides) => createDiagramScene(el, slides, { label: '…', pad: { x: 46, top: 96, bottom: 44 }, maxZoom: 2.2 }),
      slides: [ /* each with a `state` */ ],
    },
  ],
};
```

A section **with** `createScene` keeps one picture for all its slides. A section **without** it is words only.

| Slide field | Meaning |
|---|---|
| `title` | the headline. Required. Under about 40 characters |
| `text` | one sentence under it. May contain `<b>` |
| `points` | up to three short lines |
| `figure` | `{ value, label, unit?, prefix?, decimals? }`: the one number the slide is about. `unit` is set smaller beside the number. For money give `prefix: '$'` and `decimals: 2` ($1.50, also while it rolls); without `decimals` the number is shown whole. A numeric `value` rolls from the previous slide's number when both have the same unit; otherwise it simply appears. `roll: false` stops the roll when two numbers share a unit but count different things |
| `state` | the whole picture at this slide (sections with a scene). Leave it out to keep the previous slide's picture |
| `kind` | for word-only slides: `'title'`, `'statement'` (one big sentence) or `'list'` |
| `eyebrow` | small label above the headline; defaults to the section title |
| `byline` | small line under a title slide |
| `notes` | what the speaker plans to say: shown in the notes sheet and on the printed handout |
| `caveat` | a small line under the figure ("Round example numbers"). Set it on a section and it applies to every figure in that section |

`createScene(el, slides)` returns `{ show(state), destroy() }`, exactly as a lesson's does, so the declarative diagram and any scene builder work unchanged. `state` uses the same format as lesson steps (`stage-2d.md` §6).

Put the talk's numbers in constants at the top of `slides.js` and build every figure, tag, sentence and note from them. The example does this.

## 4. Writing slides

- **One idea, one click.** If a slide needs "and", it is two slides.
- **The headline is a claim or an event**, not a topic: "What breaks", "Then it drains", not "Failure modes".
- **At most about 20 words of text**: one sentence, or two short ones. The speaker says the rest; write that in `notes`.
- **One number per slide**, in `figure`, with a label that says what it counts. The picture's accent tag should show the same number or its cause.
- **Big figures are the user's numbers.** If the user gave none, use round example numbers and set the section's `caveat` to say so. A number you work out (a count, a ratio, an average) goes in a tag or the notes, and your report lists it as an estimate.
- **One thing in the accent state**, as in lessons.
- **Open with words, close with words.** A title, then one sentence that sets the stake; after the picture, one sentence to remember and a list of at most three points.
- **A section is 4–8 slides.** More than that and the picture has too much on it by the end; start a new section with a fresh picture.
- **About one slide per 40–60 seconds** for picture slides; a word-only slide takes 10–20 s. In a talk under about 6 minutes keep one opening slide (the title, with the stake in its subtitle) and one or two closing ones.
- **Notes are for speaking**: two short sentences, or the sum behind the number.

## 5. Frame and controls

Layout: headline and number on the left (37%), picture on the right. Word-only slides use the full width. On a narrow or upright screen the picture goes on top and the words underneath. Text sizes follow the window width, so the same file works on a laptop and a projector.

| Key | Does |
|---|---|
| `→` `↓` `Space` `Enter` `Page Down` | next slide |
| `←` `↑` `Backspace` `Page Up` | previous slide |
| `Home` / `End` | first / last |
| `O` | overview: all slides as cards, grouped by section; click one to jump |
| `N` | speaker notes sheet: notes, next slide's title, elapsed time |
| `T` | theme, with the circular reveal |
| `F` | full screen |
| `Esc` | close notes or overview |

Also: swipe left and right on a touch screen; buttons for everything at the bottom right; a progress line along the bottom edge; the slide number in the address (`#/7`), so a slide can be linked and a reload stays put. Printing gives a text handout: every slide's headline, text, number and notes.

Not built in: a second presenter window, slide thumbnails in the overview, auto-advance, drawing on slides, export to PowerPoint or PDF slides.

## 6. Pictures

- Pass `pad` and `maxZoom` as in the example so the picture fills the stage; a room reads it from a distance.
- Five or six boxes is the most a slide can carry. In-box labels are small on a phone; nothing can be done about that except fewer boxes.
- Keep ids stable across the section so things glide. To make room for a newcomer, move an existing box (the example's shop steps back when the queue arrives).
- Do not stand one box directly in front of another that carries a tag: the tag will cover it.
- Traffic (`flow: true`) makes a slide feel alive while the speaker talks. Turn it off on the slide where something is being introduced, so the newcomer has the attention, unless the newcomer's effect on the traffic is the point of the slide.
- Skip any role colour close to the accent's hue. With a blue brand, leave out tone a (light blue): only the accent may mean "look here".
- **3D in a presentation** is not in the starter. To add it, give a section a `createScene` that builds a `createStage3D` in the host and returns `{ show(state), destroy() }`, where `show` calls `setParts`, `setCallouts` and `flyTo`; copy `js/engine/stage3d.js` and `kit.js` from `starter-3d` and add its import map to `deck.html`. Treat it as new work to verify.

## 7. One HTML file

A presentation is normally handed over as a single file: it opens by double-click, travels by e-mail or chat, and can be published as a Claude artifact.

```
python <skill>/scripts/bundle.py <project-folder> --entry deck.html --out <project-folder>/dist/<name>.html
```

When the user named an output folder, keep the project in `<folder>/source/` and pack to `<folder>/<name>.html`.

`bundle.py` inlines the local stylesheets and every module into the page. It works on the lesson site and the 3D starter too (`--entry index.html`). It prints what the file still fetches from the network:

| Starter | Still fetched | Without a network |
|---|---|---|
| presentation, 2D lessons | web fonts | works; falls back to system fonts |
| 3D bench | web fonts and three.js from a CDN | the model does not load |

Rules that keep the single file valid, including as an artifact:

- Only relative `import … from './x.js'`, `import('./x.js')` with a literal path, and plain `export` forms. No `export … from`, no `import.meta`, no circular imports. The script stops and says which file broke the rule.
- No local images or fonts referenced from CSS: they would not be inlined. Draw everything in code.
- External scripts only from a well-known CDN with an exact version; the 2D output has none.
- Every `localStorage` and `history` call stays inside `try / catch`; a sandboxed frame may refuse them, and the page must still work.
- Keep the page title to a few words.

Develop and test from the folder with `serve.py`; bundle last, then open the single file once to confirm it runs.

## 8. Checking a build

`window.__deck` exposes `{ cur, slides, go(i), next(), prev() }`. Useful selectors: `#deck[data-layout]` (`scene` or `text`), `.page h1`, `[data-figure]`, `[data-count]`, `.overview__card`, `.notes`, plus the scene selectors in `stage-2d.md` §10.

Run the check page first: `http://localhost:<port>/__check?entry=deck.html` walks every slide at four window sizes and reports script errors, text running off a slide, labels off the picture or over each other, sideways scroll, and any slide that looks different when reached backwards or from a link; `/__check?sheet&entry=deck.html&cols=4` shows all slides side by side (`stage-2d.md` §10). It does not open the notes, the overview or the print handout, and it does not read the big number.

Those are for a scripted pass of your own: for each slide press `→`, wait about 2.5 s, and check that the address is `#/<n>`, the headline matches the deck, a picture slide has exactly one actor in `is-active` or `is-found` and at most one accent tag, and the figure shows the expected number. Then: `O` shows one card per slide and clicking a card jumps; `N` shows that slide's notes; `T` changes theme (wait a second before judging colours); a 390 px wide window has no sideways scroll; print media shows the handout. Run the same pass once on the bundled file.

In a background or hidden browser tab, the fade-in of the notes sheet and the overview may not run and they look blank: check them by their `hidden` attribute and text, or bring the tab forward, or wait about 2 s before a screenshot.

A phone-width check of a presentation needs only: no sideways scroll and nothing broken. Labels grow on narrow stages and may cover a box; that is accepted, since a talk is shown on a big screen. To list the boxes on screen, use the visible-actors snippet in `stage-2d.md` §10.

## 9. Pitfalls

- Long headlines wrap to three lines and push the number off a short screen. Shorten the headline; do not shrink the type.
- A slide with `figure.value` as text ("9 in 10") is shown as written and does not roll.
- The first slide of a picture section must have a `state`.
- The audience sees the title slide: keep keyboard hints off it (the `byline` is for a name and date).
- Titles are escaped; `text` and `points` are inserted as HTML so `<b>` works. Never put untrusted text in them.
- `Space` and `Enter` advance the deck unless a button has focus, in which case they press the button.
- Full screen can be refused inside an embedded frame; the button then does nothing, which is fine.
