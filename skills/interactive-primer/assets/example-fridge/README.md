# Worked example: a refrigerator, cut open

A nine-step lesson on a flat drawing of a real thing: a household refrigerator
cut through the middle and seen from the side, with the refrigerant going round
its loop. Use it as the model when the subject is a body, a machine or a
building. `references/stage-2d.md` §6 explains the parts it uses.

This folder holds only the lesson's own files. It runs on the 2D starter:

```
cp -r assets/starter-2d  <project>
cp -r assets/example-fridge/.  <project>
python scripts/serve.py <project> 4173      # then open http://localhost:4173
```

`http://localhost:4173/__check` then walks all nine steps at four window sizes
and should report no problems; `/__check?sheet` shows them side by side.

| File | What to read it for |
|---|---|
| `js/lessons/fridge-art.js` | measurements written down first, then outlines, tube routes and small fittings built from them |
| `js/lessons/fridge.js` | the model of numbers, camera stops, labels in screen px, what lights up in each step, the steps |
| `css/lesson.css` | material colours as tokens for both themes, and one rule per material |
| `js/course.js`, `index.html` | the two places a project names itself and links its stylesheet |

Take the method, not the picture: a new subject gets its own measurements,
outline and text. One licence is taken and said on screen: the two coils are
drawn turned side-on. The temperatures and pressures are example figures.
