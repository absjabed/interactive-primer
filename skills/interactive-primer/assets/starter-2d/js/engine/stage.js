// Retained-mode stage: keyed actors, tweened numeric props, auto-framing camera.
//
// The contract that makes lessons cheap to write:
//   stage.add(id, {...})      register an actor once, hidden
//   stage.set(targets)        describe where every visible actor should be NOW
// Anything visible that is missing from `targets` fades out. Anything hidden
// that appears in `targets` enters. Everything else tweens from where it is.
// A step is therefore a full snapshot, never a list of animation commands.

import { project, floorTile } from './iso.js';

const NS = 'http://www.w3.org/2000/svg';

export const EASE = {
  linear: (t) => t,
  in: (t) => t * t,
  out: (t) => 1 - (1 - t) ** 3,
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  back: (t) => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, // overshoot, for pops
  drop: (t) => t ** 2.3, // gravity, for things falling into place
};

/** Motion presets. Use these names in scene planners instead of raw numbers. */
export const MOTION = {
  move: { dur: 560, ease: 'inOut' },
  dropIn: { dur: 460, ease: 'drop', enter: { z: 120 }, land: 0.12 },
  popIn: { dur: 360, ease: 'back', from: { s: 0.3 } },
  popOut: { o: 0, s: 0.3, dur: 160, ease: 'in' },
  lift: { dur: 300, ease: 'out' },
  leave: { o: 0, dur: 260, ease: 'in' },
  stagger: 80,
  camera: 720,
};

// `arc` (px) lifts z by arc·sin(πt) during a move, so a
// solid hops over its neighbours instead of sliding through them (motion.md §4.6).
const RESERVED = new Set(['delay', 'dur', 'ease', 'enter', 'from', 'land', 'cls', 'text', 'arc']);
const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));

export function createStage(host, { label = '', pad = { x: 70, top: 110, bottom: 60 }, maxZoom = 1.5 } = {}) {
  const tile = floorTile();
  host.innerHTML = `
    <svg class="scene" role="img" aria-label="${label}">
      <defs>
        <filter id="st-soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
        <!-- Light and shade for soft solids. White and black at low opacity, so
             they sit on any role colour and need no per-colour gradients. -->
        <linearGradient id="st-sheen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stop-color="#fff" stop-opacity="0.5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="st-shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.35" stop-color="#2a1c08" stop-opacity="0"/><stop offset="1" stop-color="#2a1c08" stop-opacity="0.16"/>
        </linearGradient>
        <pattern id="st-hatch" width="5" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <rect class="p-accent" width="2.6" height="8"/>
        </pattern>
        <pattern id="st-grid" width="${tile.w}" height="${tile.h}" patternUnits="userSpaceOnUse">
          <path class="s-grid" d="${tile.d}"/>
        </pattern>
        <marker id="st-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path class="f-ink" d="M0 0L10 5L0 10z"/>
        </marker>
      </defs>
      <rect class="floor" x="-4000" y="-4000" width="8000" height="8000" fill="url(#st-grid)"/>
      <g class="actors"></g>
    </svg>`;
  const svg = host.querySelector('svg');
  const layer = svg.querySelector('.actors');
  const actors = new Map();
  let raf = 0;
  let cam = { x: -300, y: -200, w: 600, h: 400 };
  let camTween = null;
  let lastTargets = {};
  let labelScale = 1;

  /**
   * @param id      unique key; the diff is by id
   * @param markup  SVG string drawn around the actor's local origin
   * @param layer   0 ground, 1 solids, 2 links, 3 labels (labels always on top)
   * @param size    [halfWidth, heightAbove] in screen px, used only by the camera;
   *                null = drawn in place, the camera ignores it (draw.js)
   * @param draw    optional (actor, stage) => void, called every frame while live
   *                (for links and anything that follows other actors)
   */
  function add(id, { markup = '', cls = '', layer: z = 1, size = [40, 60], draw = null } = {}) {
    const g = document.createElementNS(NS, 'g');
    g.dataset.actor = id;
    g.setAttribute('class', `actor ${cls}`);
    g.innerHTML = markup;
    g.style.display = 'none';
    layer.appendChild(g);
    actors.set(id, { id, g, cls, layer: z, size, draw, p: { x: 0, y: 0, z: 0, s: 1, o: 0 }, seg: null, fx: null, order: 0 });
  }

  function set(targets, { animate = true } = {}) {
    lastTargets = targets;
    const now = performance.now();
    const instant = !animate || reducedMotion();
    for (const a of actors.values()) {
      let t = targets[a.id];
      const wasVisible = a.p.o > 0 || (a.seg && a.seg.to.o > 0);
      if (!t) {
        if (!wasVisible) continue;
        t = MOTION.leave;
      }
      const to = { ...a.p, o: 1 };
      for (const k in t) if (!RESERVED.has(k)) to[k] = t[k];
      let from = { ...a.p };
      if (!wasVisible && to.o > 0) {
        from = { ...to, o: 0, ...(t.from || {}) };
        if (t.enter) for (const k in t.enter) from[k] = (to[k] ?? 0) + t.enter[k];
        a.p = { ...from };
      }
      for (const k in to) if (!(k in from)) from[k] = to[k];
      a.seg = {
        from, to,
        t0: now + (instant ? 0 : t.delay || 0),
        dur: instant ? 0 : t.dur ?? MOTION.move.dur,
        ease: EASE[t.ease || 'inOut'],
        land: instant ? 0 : t.land || 0,
        arc: instant ? 0 : t.arc || 0,
        dress: { cls: t.cls, text: t.text },
        started: false,
      };
      if (to.o > 0) a.g.style.display = '';
    }
    sortDepth(targets);
    frame(targets, instant);
    if (!raf) raf = requestAnimationFrame(tick);
  }

  function dress(a, { cls, text }) {
    if (cls !== undefined) a.g.setAttribute('class', `actor ${a.cls} ${cls}`);
    if (text !== undefined) {
      const el = a.g.querySelector('[data-text]');
      if (el) el.textContent = text;
    }
  }

  function tick(now) {
    let live = false;
    for (const a of actors.values()) {
      const s = a.seg;
      if (s) {
        if (now < s.t0) { live = true; }
        else {
          if (!s.started) { s.started = true; dress(a, s.dress); }
          const k = s.dur ? clamp((now - s.t0) / s.dur, 0, 1) : 1;
          const e = s.ease(k);
          for (const key in s.to) a.p[key] = s.from[key] + (s.to[key] - s.from[key]) * e;
          if (s.arc) a.p.z += s.arc * Math.sin(Math.PI * clamp(e, 0, 1));
          // Fade in early so the object is solid while it is still moving.
          if (s.to.o > s.from.o) a.p.o = s.from.o + (s.to.o - s.from.o) * Math.min(1, k / 0.4);
          if (k >= 1) {
            if (s.land) a.fx = { t0: now, amp: s.land };
            a.seg = null;
            if (a.p.o <= 0) a.g.style.display = 'none';
          } else live = true;
        }
      }
      let sx = a.p.s;
      let sy = a.p.s;
      if (a.fx) {
        const k = (now - a.fx.t0) / 460;
        if (k >= 1) a.fx = null;
        else {
          const wob = Math.exp(-4.5 * k) * Math.sin(3.5 * Math.PI * k) * 1.5 * (1 - k);
          sy *= 1 - a.fx.amp * wob;
          sx *= 1 + a.fx.amp * 0.5 * wob;
          live = true;
        }
      }
      paint(a, sx, sy);
    }
    for (const a of actors.values()) if (a.draw && a.p.o > 0) a.draw(a, api);
    if (camTween) {
      const k = clamp((now - camTween.t0) / camTween.dur, 0, 1);
      const e = EASE.inOut(k);
      for (const key of ['x', 'y', 'w', 'h']) cam[key] = camTween.from[key] + (camTween.to[key] - camTween.from[key]) * e;
      svg.setAttribute('viewBox', `${cam.x} ${cam.y} ${cam.w} ${cam.h}`);
      if (k >= 1) camTween = null; else live = true;
    }
    raf = live ? requestAnimationFrame(tick) : 0; // sleep when nothing moves
  }

  function paint(a, sx, sy) {
    if (a.draw) { a.g.style.opacity = a.p.o; return; }
    const [px, py] = project(a.p.x, a.p.y, a.p.z);
    if (a.layer === 3) { sx *= labelScale; sy *= labelScale; }
    a.g.setAttribute('transform', `translate(${px} ${py}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    a.g.style.opacity = a.p.o;
    const shadow = a.g.querySelector('.shadow');
    if (shadow) {
      // The shadow stays on the ground while the object rises, and fades with
      // height. Its base strength is the stylesheet's fill-opacity (--cast-strength).
      shadow.setAttribute('transform', `translate(0 ${a.p.z})`);
      shadow.style.opacity = 1 - Math.min(1, a.p.z / 170) * 0.7;
    }
  }

  // Painter's algorithm: lower layers first, then back to front.
  function sortDepth(targets) {
    const list = [...actors.values()];
    for (const a of list) {
      const t = targets[a.id] || a.p;
      const x = t.x ?? a.p.x, y = t.y ?? a.p.y, z = t.z ?? a.p.z;
      a.order = a.layer * 1e6 + (x + y) * 100 + z;
    }
    list.sort((p, q) => p.order - q.order);
    let changed = false;
    list.forEach((a, i) => { if (layer.children[i] !== a.g) changed = true; });
    if (changed) for (const a of list) layer.appendChild(a.g);
  }

  // Fit every visible actor, padded, to the host's aspect ratio.
  // The view is HELD when the new content still fits and is not much smaller,
  // so a label coming or going does not make the whole picture breathe. When a
  // newcomer does not fit but the zoom would barely change, pan and keep the
  // zoom. A resize always refits.
  let framed = null;
  function frame(targets, instant, refit = false) {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const a of actors.values()) {
      const t = targets[a.id];
      if (!t || t.o === 0 || a.draw || !a.size) continue;
      const [px, py] = project(t.x ?? 0, t.y ?? 0, t.z ?? 0);
      x0 = Math.min(x0, px - a.size[0]); x1 = Math.max(x1, px + a.size[0]);
      y0 = Math.min(y0, py - a.size[1]); y1 = Math.max(y1, py + 24);
    }
    if (!isFinite(x0)) return;
    x0 -= pad.x; x1 += pad.x; y0 -= pad.top; y1 += pad.bottom;
    const hw = host.clientWidth || 800, hh = host.clientHeight || 500;
    const aspect = hw / hh;
    let w = Math.max(x1 - x0, hw / maxZoom), h = Math.max(y1 - y0, hh / maxZoom);
    if (w / h < aspect) w = h * aspect; else h = w / aspect;
    if (!refit && framed && w <= framed.w && w >= framed.w * 0.88) {
      const e = 0.5; // tolerance: the same content must not count as "outside" by a rounding hair
      if (x0 >= framed.x - e && x1 <= framed.x + framed.w + e && y0 >= framed.y - e && y1 <= framed.y + framed.h + e) return;
      w = framed.w; h = framed.h;
    }
    const to = { x: (x0 + x1) / 2 - w / 2, y: (y0 + y1) / 2 - h / 2, w, h };
    framed = to;
    if (instant) { cam = to; camTween = null; svg.setAttribute('viewBox', `${cam.x} ${cam.y} ${cam.w} ${cam.h}`); }
    else camTween = { from: { ...cam }, to, t0: performance.now(), dur: MOTION.camera };
  }

  const ro = new ResizeObserver(() => {
    // On a narrow stage the picture is drawn small; enlarge labels so they stay readable.
    labelScale = clamp(660 / (host.clientWidth || 660), 1, 1.8);
    frame(lastTargets, true, true);
    if (!raf) raf = requestAnimationFrame(tick);
  });
  ro.observe(host);

  const api = {
    add, set,
    get: (id) => actors.get(id),
    has: (id) => actors.has(id),
    svg,
    destroy() { cancelAnimationFrame(raf); raf = 0; ro.disconnect(); host.innerHTML = ''; actors.clear(); },
  };
  return api;
}

/** Turn a list of ids into staggered targets. */
export function stagger(ids, make, step = MOTION.stagger, start = 0) {
  const out = {};
  ids.forEach((id, i) => { out[id] = { ...make(id, i), delay: start + i * step }; });
  return out;
}
