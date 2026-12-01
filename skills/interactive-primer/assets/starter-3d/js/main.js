// Shell for "live bench" lessons: 3D stage, tabbed info panel, controls,
// lesson strip. One scene per lesson; the learner changes values, not steps.
//
// Optional lesson hooks beyond params / solve / parts / apply (stage-3d.md §5):
//   - a param with `rebuild: true` re-runs parts() and callouts() when it changes
//     (for controls that add, remove or swap parts);
//   - `theme(stage)` runs on a theme change: repaint decals that use page colours;
//   - `action: { label(values, solved), run(stage, values, solved) }` draws one
//     primary button under the controls (Lift, Run, Drop), also on the L key;
//   - `sums(values, solved)` is shown live on the Overview tab;
//   - `readout` may return one [index, title, body?] or a list of them;
//   - `components(values, solved)` receives the solved numbers too.
// window.bench exposes the state for scripted checks.

import { createStage3D } from './engine/stage3d.js';
import { switchTheme, paintToggle, paintFavicon } from './theme.js';

const STORAGE = document.documentElement.dataset.storage || 'bench'; // prefix for everything saved in the browser
const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(`${STORAGE}:${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`${STORAGE}:${key}`, JSON.stringify(value)); } catch { /* private mode */ } },
};

const SITE = { name: 'Bench', tagline: 'Look · Change · Understand' };
const LESSONS = [
  { id: 'lever', title: '1. The lever', load: () => import('./lessons/lever.js') },
  // Add lessons here. Parts that keep the same id (and key) between lessons
  // stay on the bench and glide to their new place.
];
const TABS = ['Overview', 'Parts', 'Maths'];

const app = document.getElementById('app');
app.innerHTML = `
  <header class="head">
    <div class="brand"><b>${SITE.name}</b><span>${SITE.tagline}</span></div>
    <div class="status" role="status"><span data-done>0</span> / ${LESSONS.length} lesson${LESSONS.length > 1 ? 's' : ''}</div>
    <button class="theme-btn" data-theme-toggle></button>
  </header>
  <section class="stage" aria-label="3D model">
    <div class="stage__host"></div>
    <div class="viewbar" role="toolbar" aria-label="View">
      <button data-view="left" aria-label="Turn left">↺</button><button data-view="right" aria-label="Turn right">↻</button>
      <button data-view="out" aria-label="Zoom out">−</button><button data-view="in" aria-label="Zoom in">＋</button>
      <button data-view="home" aria-label="Reset view">⌂</button>
    </div>
    <p class="hint">Drag to pan · Q / E to turn · Scroll to zoom</p>
  </section>
  <aside class="panel" aria-label="Lesson">
    <div class="tabs" role="tablist">${TABS.map((t, i) => `<button role="tab" data-tab="${i}" aria-selected="${i === 0}">${t}</button>`).join('')}</div>
    <div class="panel__body" aria-live="polite"></div>
    <div class="controls"><h3>Try it</h3><div data-controls></div><button class="primary" data-action title="Shortcut: L" hidden></button></div>
  </aside>
  <nav class="strip" aria-label="Lessons">${LESSONS.map((l) => `<a href="#${l.id}" data-lesson="${l.id}">${l.title}</a>`).join('')}</nav>`;

const $ = (s) => app.querySelector(s);

// The model's ink line and shadow come from CSS tokens, so they follow the theme.
function look() {
  const css = getComputedStyle(document.documentElement);
  const token = (name) => css.getPropertyValue(name).trim();
  return { ink: token('--ink3d'), shadow: token('--shadow3d'), shadowOpacity: +token('--shadow3d-strength') };
}
const stage = createStage3D($('.stage__host'), look());
paintToggle($('[data-theme-toggle]'));
paintFavicon();
let lesson, values, solved, tab = 0;

function tabHtml() {
  return [
    () => `<h2>${lesson.heading}</h2><p class="lede">${lesson.lede}</p>${lesson.sums ? `<div class="sums">${lesson.sums(values, solved)}</div>` : ''}<ul class="features">${lesson.features.map(([i, t]) => `<li><i>${i}</i><span>${t}</span></li>`).join('')}</ul>`,
    () => `<h2>Parts</h2><dl class="parts">${lesson.components(values, solved).map(([n, d]) => `<div><dt>${n}</dt><dd>${d}</dd></div>`).join('')}</dl>`,
    () => `<h2>The maths</h2>${lesson.maths(values, solved)}`,
  ][tab]();
}

/** fade: a short cross-fade for a tab or lesson change; live number updates swap in place. */
function renderTab(fade = true) {
  const body = $('.panel__body');
  if (!fade) { body.innerHTML = tabHtml(); return; }
  body.classList.add('is-out'); // short fade so content swaps do not flash
  setTimeout(() => { body.innerHTML = tabHtml(); body.classList.remove('is-out'); }, 120);
}

function renderControls() {
  $('[data-controls]').innerHTML = lesson.params.map((p) => p.type === 'choice'
    ? `<div class="control"><label>${p.label}</label><div class="seg" role="group" aria-label="${p.label}">${p.options.map((o) => `<button data-param="${p.key}" data-value="${o}" aria-pressed="${values[p.key] === o}">${o}${p.unit ? ` ${p.unit}` : ''}</button>`).join('')}</div></div>`
    : `<div class="control"><label for="p-${p.key}">${p.label}<output>${values[p.key]} ${p.unit || ''}</output></label><input id="p-${p.key}" type="range" data-param="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${values[p.key]}"></div>`).join('');
  renderAction();
}

/** Show the current values on the controls that are already there. Rebuilding
 *  them would drop keyboard focus and break a slider drag in progress. */
function syncControls() {
  for (const el of app.querySelectorAll('[data-controls] [data-param]')) {
    const value = values[el.dataset.param];
    if (el.matches('button')) { el.setAttribute('aria-pressed', +el.dataset.value === value); continue; }
    if (+el.value !== value) el.value = value;
    el.previousElementSibling.querySelector('output').textContent = `${value} ${lesson.params.find((x) => x.key === el.dataset.param).unit || ''}`;
  }
}

function renderAction() {
  const btn = $('[data-action]');
  btn.hidden = !lesson.action;
  if (lesson.action) btn.textContent = lesson.action.label(values, solved);
}

/** One place where state turns into scene, readouts and text. */
function update({ structural = false, rebuild = false } = {}) {
  solved = lesson.solve(values);
  if (structural || rebuild) stage.setParts(lesson.parts(values));
  lesson.apply(stage, values, solved);
  if (structural || rebuild) stage.setCallouts(lesson.callouts(values, solved)); // the same cards on the same anchors are updated in place
  if (lesson.readout) { // every time, the first included, so live labels are never empty
    const r = lesson.readout(values, solved);
    for (const item of Array.isArray(r[0]) ? r : [r]) stage.setCalloutText(...item);
  }
  renderTab(structural);
  renderAction();
  if (!structural) markDone(lesson.id); // a lesson counts once the learner has changed something
}

function markDone(id) {
  const done = store.get('done', []);
  if (id && !done.includes(id)) { done.push(id); store.set('done', done); }
  $('[data-done]').textContent = done.length;
}
markDone();

function setParam(key, value) {
  if (values[key] === value) return;
  values[key] = value;
  syncControls();
  update({ rebuild: !!lesson.params.find((x) => x.key === key)?.rebuild });
}

function runAction() {
  if (!lesson?.action) return;
  lesson.action.run(stage, values, solved);
  renderAction();
  markDone(lesson.id);
}

async function open(id) {
  const entry = LESSONS.find((l) => l.id === id) || LESSONS[0];
  lesson = (await entry.load()).default;
  values = Object.fromEntries(lesson.params.map((p) => [p.key, p.value]));
  document.title = `${lesson.title} · ${SITE.name}`;
  app.querySelectorAll('[data-lesson]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.lesson === lesson.id));
  renderControls();
  update({ structural: true });
  stage.home(lesson.view);
}

app.addEventListener('click', (e) => {
  const themeBtn = e.target.closest('[data-theme-toggle]');
  if (themeBtn) return store.set('theme', switchTheme(themeBtn, { onApply: () => { lesson?.theme?.(stage); stage.setLook(look()); } }));
  const t = e.target.closest('[data-tab]');
  if (t) { tab = +t.dataset.tab; app.querySelectorAll('[data-tab]').forEach((b) => b.setAttribute('aria-selected', b === t)); return renderTab(); }
  const p = e.target.closest('button[data-param]');
  if (p) return setParam(p.dataset.param, +p.dataset.value);
  if (e.target.closest('[data-action]')) return runAction();
  const v = e.target.closest('[data-view]')?.dataset.view;
  if (v) ({ left: () => stage.turn(-1), right: () => stage.turn(1), in: () => stage.zoomBy(1.3), out: () => stage.zoomBy(1 / 1.3), home: () => stage.home(lesson.view) })[v]();
});
app.addEventListener('input', (e) => {
  const p = e.target.closest('input[data-param]');
  if (!p) return;
  values[p.dataset.param] = +p.value;
  syncControls();
  update({ rebuild: !!lesson.params.find((x) => x.key === p.dataset.param)?.rebuild });
});
addEventListener('keydown', (e) => {
  // Typing fields keep their letters. A slider does not use them, so the
  // shortcuts still work right after the learner has dragged one.
  if (e.target.closest('textarea, select, input:not([type="range"])') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === 'q' || e.key === 'Q') stage.turn(-1);
  if (e.key === 'e' || e.key === 'E') stage.turn(1);
  if (e.key === 'l' || e.key === 'L') runAction();
});
addEventListener('hashchange', () => open(location.hash.slice(1)));
open(location.hash.slice(1));

// For scripted checks in the browser console.
window.bench = {
  stage,
  get lesson() { return lesson; },
  get values() { return { ...values }; },
  get solved() { return { ...solved }; },
  set: setParam,
  act: runAction,
};
