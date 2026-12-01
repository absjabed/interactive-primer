# Interactive Primer

A Claude Code skill that builds **interactive visual lessons and click-through presentations**: one picture stays on screen and changes as you go, with short text beside it and every number in step.

<table>
  <tr>
    <td width="33%" valign="top">
      <a href="https://absjabed.github.io/interactive-primer/examples/moon-phases.html"><img src="docs/previews/moon-phases.jpg" alt="Phases of the Moon: a lamp, the Earth and the Moon on a turntable, with the Moon as seen from Earth in a corner window"></a>
      <br><b>Phases of the Moon</b><br><sub>Hands-on 3D. Slide through the month or press Play; turn the model.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://absjabed.github.io/interactive-primer/examples/blood-journey.html"><img src="docs/previews/blood-journey.jpg" alt="Blood's Journey: a see-through human figure with arteries and veins, labelled on both sides"></a>
      <br><b>Blood's Journey</b><br><sub>Lesson. One drop of blood round the body, through the heart and lungs.</sub>
    </td>
    <td width="33%" valign="top">
      <a href="https://absjabed.github.io/interactive-primer/examples/where-your-5-goes.html"><img src="docs/previews/where-your-5-goes.jpg" alt="Where Your $5 Goes: a slide with a big number on the left and coins stacked on five trays on the right"></a>
      <br><b>Where Your $5 Goes</b><br><sub>Presentation. Fifty coins hop onto trays to show who gets what.</sub>
    </td>
  </tr>
</table>

Click a picture to open it. **[All 13 examples →](https://absjabed.github.io/interactive-primer/)**

Each result is a single HTML file: soft, rounded diagrams, dots travelling along arrows, 3D models you can turn, light and dark themes with a smooth switch, keyboard stepping, and a link for every step.

## What it builds

You describe what to teach and who it is for. The skill picks the picture from the subject:

| Your subject is about | You get |
|---|---|
| things that pass something along (requests, messages, orders, approvals) | labelled boxes joined by arrows, with dots travelling along them |
| a real thing, or a flow through one (a heart, a plant, a machine, a building) | a realistic drawing of it, at textbook-illustration level, with any flow on its real routes. The skill asks for reference pictures if you have them |
| items being sorted, searched, stacked or counted | a row, stack or grid of blocks on a platform, with code or a table beside it |
| an object whose shape is the point | a 3D model you can turn, with controls that change it while the numbers update |

Shown in one of two ways:

- **a lesson** someone works through on their own: numbered steps, Back and Next, a text card and a small table or code panel;
- **a presentation** someone gives to a room: full-window slides with one headline and one big number, speaker notes (`N`), an overview of all slides (`O`), clicker keys and a print handout.

## Install

**As a plugin** (gets updates). In Claude Code:

```
/plugin marketplace add absjabed/interactive-primer
/plugin install interactive-primer@interactive-primer
```

**By hand.** Copy the skill folder into your personal skills folder:

```bash
git clone https://github.com/absjabed/interactive-primer
cp -r interactive-primer/skills/interactive-primer ~/.claude/skills/
```

```powershell
git clone https://github.com/absjabed/interactive-primer
Copy-Item -Recurse interactive-primer\skills\interactive-primer $HOME\.claude\skills\
```

Use one method, not both, or the skill is loaded twice.

You need Python 3 (for the small preview server and the packing script). Nothing else: no Node, no build step.

## Use

Four lines are enough:

```
Use the interactive-primer skill.
Teach: how a CDN makes a far-away website fast.
For: people who know what a web server is.
One lesson. Put it in ./cdn-primer
```

Claude chooses the kind of picture, drafts the steps and numbers, builds it, checks it in a browser and tells you what it assumed. The folder you name gets the editable project in `source/` and one packed `.html` file you can double-click or send.

For presentations, 3D lessons, whole courses and follow-up requests, see **[guides/06-example-prompts.md](guides/06-example-prompts.md)**: copy-and-edit prompts in plain words, and the list of details that get a good first result.

## What is in this repo

```
.claude-plugin/          plugin and marketplace manifests
skills/interactive-primer/
  SKILL.md               what Claude follows
  references/            design approach, UI, motion, content rules, engine APIs, presentations
  assets/starter-2d/     diagram lessons (index.html) and presentations (deck.html), one shared engine
  assets/starter-3d/     3D hands-on lessons (three.js)
  assets/example-fridge/ a worked lesson on a realistic drawing (a refrigerator cut open); runs on starter-2d
  scripts/serve.py       no-cache preview server; also serves the check page at /__check
  scripts/check.html     the check page: walks every step at four window sizes and lists what is wrong
  scripts/bundle.py      packs a project into one HTML file
guides/                  the readable source of the skill's references, numbered 01–06
docs/                    the GitHub Pages site: gallery, packed examples, previews
tools/                   maintenance scripts (below)
```

The guides explain the method in full:

1. [Pattern and lineage](guides/01-pattern-and-lineage.md): the seven properties that define the format, and style families.
2. [Design approach](guides/02-design-approach.md): choosing the lesson shape, the picture, the third view and the look.
3. [UI and UX](guides/03-ui-ux-guide.md): the page frame, components, labels, soft shapes, responsive behaviour.
4. [Motion](guides/04-motion-guide.md): easing, timing, choreography, traffic, camera, the theme switch.
5. [Content brief](guides/05-content-brief.md): what to provide, lesson formats, writing rules, a brief template.
6. [Example prompts](guides/06-example-prompts.md): how to ask.

## How it was tested

Three rounds of fresh Claude agents, each given only the installed skill and a plain request, built seven projects: a hash-table lesson, a two-lesson course on email, a 3D pulley lesson, and three presentations. All ran without console errors and passed their own browser checks; each round's findings were folded back into the skill. Five of those builds are in the [gallery](https://absjabed.github.io/interactive-primer/).

A later round gave a fresh agent one line ("Make me an interactive lesson that shows how a refrigerator keeps food cold"). What it had to work around became version 1.3.0, and the lesson, rebuilt on that version, ships with the skill as the worked example of a realistic drawing.

Known limits: text inside diagram boxes is small on phones (the formats are made for laptops and big screens); 3D files load three.js from a CDN, so they need a network; tested in Chromium only.

## Maintaining

- Edit the guides, then run `python tools/sync_skill.py` to copy them into the skill's `references/` (cross-references are rewritten). `--check` reports drift; `--install` also refreshes a hand-installed copy.
- After changing a starter or the fridge example, run `python tools/build_examples.py` to repack the examples on the Pages site that ship with the skill. `--assemble <folder>` also writes the fridge example there as a runnable project.
- Bump `version` in `.claude-plugin/plugin.json` when you publish a change, so plugin users get it.

## Credits

The visual teaching style is inspired by the [Primers](https://dilum.dev/primers) by Dilum Sanjaya. Everything here (engines, starters, lessons, artwork and text) is an original implementation; the reference sites' content and branding belong to their author.

## License

[MIT](LICENSE). Sites and presentations you build with the skill are yours.
