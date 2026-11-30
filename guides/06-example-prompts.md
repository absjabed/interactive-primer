# 6. Example prompts and directions

How to ask for a site, with prompts you can copy. You do not need to know any design terms: say what you want to teach and to whom, and the builder works out what the picture should be.

## 6.1 The shortest prompt that works

```text
Use the interactive-primer skill.
Teach: how a CDN makes a far-away website fast.
For: people who know what a web server is.
One lesson. Put it in D:\work\cdn-primer.
```

From this the builder picks the kind of picture, drafts the steps and the numbers, tells you in one plain sentence what it chose ("I'll draw this as boxes and arrows with requests moving between them") and lists what it assumed. That is a fair first draft to react to. Everything below is about getting closer on the first try.

## 6.2 One skill, three kinds of picture, two ways to show it

There is **one** skill, `interactive-primer`. It holds both templates and chooses the picture from your subject. You never have to name a style.

| If your subject is about… | Examples | The picture you get |
|---|---|---|
| **things that pass something between them** | a request going through servers, an order going through departments, a message through a network, money through accounts | labelled blocks joined by arrows, with dots travelling along the arrows; blocks appear, light up and grey out step by step |
| **a real thing, or a flow through one** | blood through the heart and lungs, water through a plant, how an eye works, people through a building | a realistic drawing of that thing, at textbook-illustration level, with any flow travelling along its real routes; never boxes or cartoon shapes standing in for organs, rooms or machines |
| **items being arranged** | sorting, searching, a queue, a stack, a family tree, a calendar, a seating plan | a row, stack, tree or grid of blocks on a platform; the one being looked at lifts and changes colour; code or a count beside it |
| **an object you could hold or build** | a lever, a circuit, a pulley, a camera, a piece of furniture being assembled | a 3D model on a workbench that you can turn, with labels on its parts and controls that change it while the numbers update |

The picture can be shown in two ways:

| You want | You get |
|---|---|
| **a lesson** someone works through alone | a site with a list of lessons, numbered steps, a text card with Back and Next, and a small table or code beside the picture |
| **a presentation** someone gives to a room | full-window slides: a big headline, one sentence, one big number, the picture changing on each click; speaker notes, an overview of all slides, clicker keys. Delivered as **one HTML file** |

Say "lesson" or "presentation". If you say neither, you get a lesson.

If your subject fits two rows, the builder asks you one question, describing the pictures in plain words. You can also settle it up front by saying what you imagine on screen (see "The picture" below).

## 6.3 What to put in a prompt

**Required.** Four things.

| Direction | Say | Example |
|---|---|---|
| What it teaches | the subject, as a sentence | "How DNS finds the address of a website." |
| Who it is for | the audience and what they already know | "New web developers who know what a URL is." |
| Which lessons | exact titles, and "build exactly these" | "Two lessons: Too Many Requests, Where to Put It." |
| Where to put it | a folder | `D:\work\rate-limit-primer` |

**Worth adding.** Each one removes a guess.

| Direction | Say | Why |
|---|---|---|
| Reference pictures | attach or point to images of the real thing: a textbook diagram, a photo, your own sketch | for bodies, machines, buildings and other real things the builder draws realistically and uses your pictures to match the look and get the details right. If you give none, it asks once, then draws from what it knows |
| The picture | what you imagine on screen, in your own words | "a box for each machine, arrows between them, dots moving along the arrows" settles the kind of picture at once |
| The steps | 5–14 short labels per lesson, in order | they are the storyline and the text on the Next buttons |
| The things in the picture | the boxes and what each is called, or the items and their values | fixes what gets drawn before any code is written |
| Colours for roles | "clients yellow, servers blue" | a thing keeps its colour in every lesson |
| Real numbers | the figures to show | picture, text and table are all worked out from them |
| What moves | what travels, from where to where; what comes back | replies run the other way in a second colour |
| Beside the picture | code, a table of numbers, a formula, a list of what changed | otherwise you get a small table of numbers |
| Look | one main colour, fonts, light only or light and dark | otherwise teal, Inter, light and dark |
| Extras | name each one you want (list below) | none are built unless asked for |
| One file | "give me a single HTML file" | opens by double-click with no setup, can be sent to anyone, can be published as a Claude artifact. Presentations come this way by default |
| Speaker notes | "notes for every slide" (presentations) | what to say goes in the notes, not on the slide |
| Leave out | what not to build | stops the job growing |

**Extras you can ask for.** Each is built on request and is new code to check: a strip of headline numbers above the picture, a "What changed" list, a "You'll learn" checklist, a key explaining dot colours, Play / Pause / Replay, icons on boxes, a drum shape for databases, arrows that bend round corners, search, translations, lesson thumbnails, clicking parts of a 3D model.

**If you say nothing else**, you get: the lessons you named and no others, light and dark themes with a smooth switch between them, soft rounded shapes, one main colour, a text card with Back and Next, a row of numbered steps, a small table of numbers, arrow-key stepping, a web address for every step, and progress remembered in the browser.

## 6.4 Prompt A: things that pass something between them

```text
Use the interactive-primer skill to build a lesson site in D:\work\rate-limit-primer.

Teach: how a rate limiter protects an API.
For: junior backend developers who know HTTP but have never run a service under load.

The picture: one soft rounded box for each machine, arrows between them, dots running along
the arrows to show requests, small labels attached to the boxes. Light and dark themes.

Build exactly these two lessons.

1. "Too Many Requests", 8 steps:
   The problem · One greedy client · Add a limiter · Count per client · Over the limit ·
   Token bucket · Burst, then refill · What it costs
2. "Where to Put It", 6 steps:
   At the edge · In the gateway · In each service · Shared counters · When the store is down · Recap

The boxes, same colour in every step:
Clients (yellow), Limiter (green), API server (blue), Database (purple), Counter store (orange).

Numbers to use everywhere: the limit is 100 requests a minute per client. The greedy client
sends 600. The server can handle 1,000 a minute in total.

What moves: requests go client → limiter → server → database. Rejected requests go back from
the limiter to the client in a second colour.

Beside the picture: a table "Requests this minute" with rows Allowed, Rejected (429) and
Reaching the database.

Extras: a strip of headline numbers above the picture (Allowed / Rejected / Server load), a
key for the two dot colours, and a "What changed" list on each step.
Leave out: search, translations, quizzes.

Look: main colour #2f6fed, Inter for text, JetBrains Mono for numbers.

When it is built: run it, go through every step in both themes, fix what you find, and tell
me what you assumed.
```

## 6.5 Prompt B: items being arranged

```text
Use the interactive-primer skill to build a lesson site in D:\work\two-pointers.

Teach: the two-pointer technique on a sorted list.
For: students who can write a loop and know what a list is.

The picture: a row of numbered blocks sitting on a platform. The block being looked at lifts
and changes colour, blocks that are ruled out go grey, and small labels above the blocks say
"left" and "right". Light and dark themes.

Build exactly one lesson, "Pair With a Target Sum", 9 steps:
The problem · Try every pair · Sorted helps · Start at both ends · Too big: move right in ·
Too small: move left in · Found · Why nothing was missed · What it cost

The items: 8 blocks holding 2, 5, 8, 11, 14, 17, 21, 26. Target sum 25.
"left" and "right" start at the two ends. The answer is 8 + 17.

Beside the picture:
- the method as 8–10 lines of plain pseudocode, with the lines for the current step lit up;
- a table "The work" with rows Pairs checked, Pairs possible (28) and Steps taken.

Every number in the text, the labels and the table must come from one set of values at the
top of the lesson file, so they cannot disagree.

Look: warm paper background, coral #e2705a as the main colour, Inter and JetBrains Mono.
Leave out: quizzes, challenges, search.

When it is built: run it, go forwards and backwards through all 9 steps in both themes, and
tell me what you assumed.
```

## 6.6 Prompt C: an object you could hold or build

```text
Use the interactive-primer skill to build a hands-on lesson in D:\work\pulley-bench.

Teach: how a pulley system reduces the effort needed to lift a load.
For: secondary-school students; nothing assumed beyond "heavier is harder to lift".

The picture: a 3D model on a workbench that I can turn round. Rounded, friendly shapes with a
dark outline. Labels attached to the parts. Controls I can change, with the numbers updating
as I change them. Light and dark themes.

One lesson, "Share the Load".
The model: a frame, a 12 kg crate, a rope, and 1 to 4 pulley wheels.
Controls: number of rope sections holding the crate (1, 2, 3, 4); load (6, 12, 18 kg).
The sums: effort = load ÷ sections; rope pulled = lift height × sections. Show both with the
current numbers, then one sentence on what you trade for the easier pull.
What moves: when I press "Lift" the crate rises 20 cm and the rope end travels the correct,
longer distance. A small readout on the model shows the effort in kg.
Labels: Load, Fixed pulley, Moving pulley, Effort.

Draw everything in code. No image or model files.

When it is built: run it, try every control value, check the sums match the readout each
time, in both themes, and tell me what you simplified.
```

## 6.7 Prompt D: a presentation

```text
Use the interactive-primer skill to build a presentation as a single HTML file in
D:\work\cache-talk.

The talk: why we are adding a cache in front of the product database.
For: our product managers. They know what a database is, not how it is queried.
Length: about 8 minutes, 12 slides at most.

The picture: one soft rounded box for each part of the system, arrows between them, dots
moving along the arrows. Keep the same picture on screen and change it slide by slide.

Slides, in order:
Title · "Product pages took 2.4 seconds last month" · Where the time goes ·
The same question, asked 9 times in 10 · Put a cache beside the app · First visit: a miss ·
After that: hits · What it costs us · "Faster for 9 in 10. Stale for up to 60 seconds." ·
What we need from you

One big number on every slide that has the picture.
Numbers to use: 2,400 ms now; 90% of questions are repeats; 40 ms from the database, 3 ms
from the cache; a cached answer lives 60 seconds.

Speaker notes for every slide: two sentences on what to say.
Look: our brand blue #2f6fed, Inter. Light and dark.

When it is built: run it, click through every slide in both themes, open the overview and
the notes, then give me the single HTML file and tell me what you assumed.
```

What you can do in the finished file: arrow keys, Space or a clicker to move; `O` for all slides; `N` for your notes and a timer; `T` for light or dark; `F` for full screen; print it for a text handout.

It is a web page, not a PowerPoint or Google Slides file, and cannot be edited in those.

## 6.8 Prompt E: a whole course

For more than two or three lessons, fill in the template in `05-content-brief.md` §5.7 first. Writing one lesson in full there fixes the voice and the step size for the rest.

```text
Use the interactive-primer skill to build the course described in the attached brief
(brief.md) in D:\work\queues-course.

Work in this order and stop for my review after step 2:
1. Set up the page frame and the look from the brief.
2. Build the lesson that is written in full in the brief. Show me a screenshot at 1440 × 900.
3. After I approve it, build the remaining lessons in outline order, in the same voice and
   step size, drafting the text yourself.

Do not add lessons, chapters or features that are not in the brief.
```

## 6.9 Follow-up prompts

Once a site exists, short prompts are enough because the picture is already settled.

| You want | Prompt |
|---|---|
| Another lesson | "Add a lesson 'Cache Invalidation' after 'Caching', 7 steps, same boxes and colours. Draft the steps and show me the list before building." |
| A new look | "Change the look to our brand: main colour #7a3cff, Space Grotesk for headings. Colours and fonts only; do not move anything." |
| Something extra | "Add a strip of headline numbers above the picture showing Requests, Hits and Response time for each step." |
| Bigger or slower dots | "Make the dots on the arrows larger and slower." |
| A fix to the picture | "In step 4 the label covers the word Cache. Move the label, not the box." |
| A smaller step | "Step 5 does two things. Split it." |
| A presentation from a lesson | "Turn the Caching lesson into an 8-minute presentation for managers: same picture, one headline and one number per slide, the rest in speaker notes. One HTML file." |
| One file | "Pack this into a single HTML file I can send." |
| A check | "Go through every lesson in both themes on a wide screen and on a phone-width screen and list anything that overlaps or is cut off." |

Describe what you see, on which step and in which theme. "It looks off" gets a guess; "the dots on the arrows are too small in the caching lesson" gets the fix.

## 6.10 What not to ask for

- A copy of another site's lessons, text, illustrations or name. Bring your own subject. Reference pictures you supply are used to match the look; the builder draws its own version and does not paste them in.
- "Everything that site has." Name the parts your lesson needs.
- A lesson with no numbers. Without real figures the builder invents them, and invented figures are the first thing a subject expert will object to.

## 6.11 Before you accept the result

Use the checklist in `05-content-brief.md` §5.8, and open the site yourself: go through once with the arrow keys, switch the theme, and narrow the window. The builder's report says what it assumed; read that first.

## 6.12 For whoever maintains the skill

The plain descriptions above map to the names used in the other guides:

| Plain description | Name in the guides | Built with |
|---|---|---|
| things that pass something between them | walkthrough on a declarative diagram ("System Design" look) | `starter-2d`, `createDiagramScene` |
| items being arranged | walkthrough on a scene builder ("Algo Lab" look) | `starter-2d`, hand-written scene |
| an object you could hold; values to change | live bench | `starter-3d` |
| an object you could build, stage by stage | procedure film | `starter-3d`, steps recipe |
| a presentation | deck | `starter-2d/deck.html`, packed with `scripts/bundle.py` |

People asking for a site should never need these names. Keep them out of prompts, questions and reports.
