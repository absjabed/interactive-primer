// App shell: router, sidebar, lesson frame, step rail, keyboard, persistence.
// Rendering is template strings + delegated listeners. No framework: the DOM
// is small and the moving part is the stage, which manages itself.

import { COURSE, allLessons } from './course.js';
import { switchTheme, paintToggle, paintFavicon } from './theme.js';

const store = {
  get(key, fallback) { try { return JSON.parse(localStorage.getItem(`${COURSE.storage}:${key}`)) ?? fallback; } catch { return fallback; } },
  set(key, value) { try { localStorage.setItem(`${COURSE.storage}:${key}`, JSON.stringify(value)); } catch { /* private mode */ } },
};

const state = { lesson: null, index: 0, scene: null, cards: [], token: 0 };
const app = document.getElementById('app');

app.innerHTML = `
  <header class="topbar">
    <button class="icon-btn menu-btn" data-menu aria-label="Course menu">☰</button>
    <div class="brand">${COURSE.name}<mark>${COURSE.mark}</mark></div>
    <div class="topbar__spacer"></div>
    <button class="icon-btn theme-btn" data-theme-toggle></button>
  </header>
  <div class="workspace">
    <aside class="side" aria-label="Course">
      <div class="side__head"><b>Course</b><span>${allLessons().length} lesson${allLessons().length === 1 ? '' : 's'}</span></div>
      <nav class="tree"></nav>
      <div class="panel progress" role="status"><span>Progress</span><div class="meter"><i></i></div><span data-progress></span></div>
    </aside>
    <main class="card lesson">
      <header class="lesson__head"><div><h1></h1><p></p></div><div class="lesson__trail"><b data-chapter></b><div class="eyebrow" data-nth></div></div></header>
      <section class="panel stage" aria-label="Diagram"><div class="stage__host"></div><div class="stage__legend"></div></section>
      <section class="panel steps" aria-label="Steps in this lesson">
        <div class="steps__head"><span class="eyebrow">In this lesson</span><span class="eyebrow"><span class="steps__hint"><kbd>←</kbd> <kbd>→</kbd> to step · </span><span data-step-count></span></span></div>
        <div class="steps__list"></div>
      </section>
    </main>
    <aside class="rail" aria-label="Lesson notes"></aside>
  </div>`;

const $ = (sel) => app.querySelector(sel);

// ---------- Sidebar ----------
function renderTree() {
  const done = new Set(store.get('done', []));
  $('.tree').innerHTML = COURSE.chapters.map((c, i) => `
    <details open>
      <summary>${String(i + 1).padStart(2, '0')}. ${c.title}<span>${c.lessons.filter((l) => done.has(l.id)).length}/${c.lessons.length}</span></summary>
      ${c.lessons.map((l) => `<a href="#/${l.id}" class="${done.has(l.id) ? 'is-done' : ''}" ${l.id === state.lesson?.id ? 'aria-current="page"' : ''}>${l.title}</a>`).join('')}
    </details>`).join('');
  const total = allLessons().length;
  $('[data-progress]').textContent = `${done.size} / ${total}`;
  $('.meter i').style.width = `${(done.size / total) * 100}%`;
}

// ---------- Lesson ----------
async function open(id, step = 0) {
  const entry = allLessons().find((l) => l.id === id) || allLessons()[0];
  const token = ++state.token; // ignore out-of-order loads
  const lesson = (await entry.load()).default;
  if (token !== state.token) return;

  state.scene?.destroy();
  state.lesson = lesson;
  document.title = `${lesson.title} · ${COURSE.name} ${COURSE.mark}`;
  const chapter = COURSE.chapters.find((c) => c.lessons.includes(entry));
  $('.lesson__head h1').textContent = lesson.title;
  $('.lesson__head p').textContent = lesson.summary || '';
  $('[data-chapter]').textContent = chapter.title;
  $('[data-nth]').textContent = `Lesson ${chapter.lessons.indexOf(entry) + 1} of ${chapter.lessons.length}`;

  $('.steps__list').innerHTML = lesson.steps.map((s, i) => `<button class="steps__item" data-go="${i}"><i>${i + 1}</i>${s.label}</button>`).join('');

  const ctx = { next, back, nextLessonLabel };
  state.cards = lesson.cards.map((make) => make(lesson, ctx));
  $('.rail').replaceChildren(...state.cards.map((c) => c.el));
  for (const el of [$('.steps'), ...$('.rail').children]) { el.classList.remove('is-fresh'); void el.offsetWidth; el.classList.add('is-fresh'); }

  // Optional colour key under the picture: lesson.legend = { items: [{ tone, text }], note }.
  // `tone` is a pipe tone (draw.js), so the dot is the colour of that flow. For
  // a mark that is not a pipe, give `swatch`: the name of a colour token ('--heat').
  const key = lesson.legend;
  $('.stage__legend').innerHTML = key
    ? key.items.map((it) => `<span class="legend__item"><i class="legend__dot" style="background:var(${it.swatch || `--pipe-${it.tone}`})"></i>${it.text}</span>`).join('') + (key.note ? `<span class="legend__note">${key.note}</span>` : '')
    : '';

  state.scene = lesson.createScene($('.stage__host'));
  state.index = -1;
  go(Math.min(Math.max(step, 0), lesson.steps.length - 1), { intro: true });
  // Web fonts can arrive after this first layout and widen the step labels,
  // which leaves a deep-linked late step off the end of the rail. Centre again.
  document.fonts?.ready.then(() => { const el = $('.steps__item.is-active'); if (el && token === state.token) centreInRail(el); });
  renderTree();
  $('.side').classList.remove('is-open');
}

function go(i, { intro = false } = {}) {
  const { lesson } = state;
  if (i < 0 || i >= lesson.steps.length) return;
  const dir = i >= state.index ? 1 : -1;
  state.index = i;
  state.scene.show(lesson.steps[i].state, { animate: true, intro });
  [...$('.steps__list').children].forEach((el, k) => {
    el.classList.toggle('is-done', k < i);
    el.classList.toggle('is-active', k === i);
    if (k === i) { el.setAttribute('aria-current', 'step'); centreInRail(el); }
    else el.removeAttribute('aria-current');
  });
  $('[data-step-count]').textContent = `Step ${i + 1} of ${lesson.steps.length}`;
  state.cards.forEach((c) => c.update(i, dir));
  if (i === lesson.steps.length - 1 && !intro) {
    const done = new Set(store.get('done', []));
    if (!done.has(lesson.id)) { done.add(lesson.id); store.set('done', [...done]); renderTree(); }
  }
  try { history.replaceState(null, '', `#/${lesson.id}/${i + 1}`); } catch { /* sandboxed frame */ } // stepping does not pile up history
}

// Scroll the step rail sideways only. (scrollIntoView would also scroll the
// PAGE in the single-column layout and push the lesson title off screen.)
function centreInRail(el) {
  const list = el.parentElement;
  const a = list.getBoundingClientRect(), b = el.getBoundingClientRect();
  const smooth = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.scrollTo({ left: list.scrollLeft + b.left - a.left - (a.width - b.width) / 2, behavior: smooth ? 'smooth' : 'auto' });
}

function following() {
  const list = allLessons();
  return list[(list.findIndex((l) => l.id === state.lesson.id) + 1) % list.length];
}
// With a single lesson, "the next lesson" is this one: say "Start again" and
// go to step 1 directly. (Setting the hash to the same lesson id is ignored by
// route(), so the starter's button did nothing on a one-lesson site.)
const nextLessonLabel = () => (following().id === state.lesson.id ? 'Start again from step 1' : `Next lesson: ${following().title}`);
function next() {
  if (state.index < state.lesson.steps.length - 1) go(state.index + 1);
  else if (following().id === state.lesson.id) go(0);
  else location.hash = `#/${following().id}`;
}
const back = () => go(state.index - 1);

// ---------- Routing and input ----------
function route() {
  const [, id, step] = location.hash.split('/');
  if (state.lesson && id === state.lesson.id) { if (step && +step - 1 !== state.index) go(+step - 1); return; }
  open(id, step ? +step - 1 : 0);
}
addEventListener('hashchange', route);

app.addEventListener('click', (e) => {
  const goBtn = e.target.closest('[data-go]');
  if (goBtn) return go(+goBtn.dataset.go);
  if (e.target.closest('[data-menu]')) return $('.side').classList.toggle('is-open');
  const themeBtn = e.target.closest('[data-theme-toggle]');
  if (themeBtn) store.set('theme', switchTheme(themeBtn));
});
paintToggle($('[data-theme-toggle]'));
paintFavicon();

addEventListener('keydown', (e) => {
  if (e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); back(); }
  if (e.key === 'Escape') $('.side').classList.remove('is-open');
});

route();

// Handle for checking a build from the console or a test script:
//   __primer.state.index   __primer.go(3)   __primer.next()   __primer.back()
window.__primer = { state, go, next, back };
