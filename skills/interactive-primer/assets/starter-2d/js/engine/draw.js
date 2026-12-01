// Front-view drawing parts: for a real thing drawn realistically (a body, an
// organ, a machine, a building) instead of blocks on an isometric floor.
//
// The isometric parts in parts.js draw solids around a floor point. These draw
// a FLAT VIEW: markup is written in plain screen coordinates (x right, y down)
// and every actor sits at the origin, so the camera can move from the whole
// drawing into one region and everything stays where it is. Sizes are in world
// units, so a pipe looks like a tube at any zoom; only its flow marks keep a
// readable size on screen.
//
//   createPlate()  a stage for such a drawing: no floor grid, clear corners, a phone label
//   through()      a smooth curve through measured points; mirror() for the other side
//   form()         the subject's outline, painted: soft rim, light, grooves, shade
//   shape()        an inner region (an organ, a tank, a room) with accent states
//   pipe()         a shaded tube along any path; when flowing it shows small
//                  arrowheads and thin moving streaks; `fade` shades it from one colour to another
//   callout()      a label beside the drawing with a leader to its part
//   view()         an invisible box the camera frames (one per camera stop)
//   flat()         the stage position of a screen point (for callouts and views)
//   local()        place markup drawn at another scale (an enlarged detail)
//
// Colour only through tokens (css/tokens.css, "Front-view drawing"); no hex
// values in markup. See references/stage-2d.md §6 "Front-view drawing".

import { CX, SY } from './iso.js';
import { createStage } from './stage.js';

const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const f = (n) => +n.toFixed(1);
let uid = 0;

/**
 * A stage for a front-view drawing. Same options and API as createStage, plus
 * `stage.say(text)`: on a narrow screen the side labels are hidden (they would
 * run off the stage) and this text is shown as a chip over the picture.
 */
export function createPlate(host, opts) {
  const panel = host.closest('.stage') || host.parentElement;
  panel.classList.add('is-plate');
  const chip = document.createElement('div');
  chip.className = 'stage__say';
  chip.setAttribute('aria-hidden', 'true');
  panel.append(chip);
  const stage = createStage(host, opts);
  const destroy = stage.destroy;
  stage.say = (text = '') => { chip.textContent = text; };
  stage.destroy = () => { chip.remove(); panel.classList.remove('is-plate'); destroy(); };
  return stage;
}

/** The stage position whose projection is the screen point (sx, sy). */
export const flat = (sx, sy) => ({ x: (sx / CX + sy / SY) / 2, y: (sy / SY - sx / CX) / 2, z: 0 });

/** Wrap markup drawn in its own frame (a detail drawn larger than life) into world coordinates. */
export const local = (markup, { at = [0, 0], scale = 1 } = {}) => `<g transform="translate(${at[0]} ${at[1]}) scale(${scale})">${markup}</g>`;

/** An invisible camera stop: the stage frames this box (half width, height above its point). */
export const view = (halfWidth, heightAbove) => ({ layer: 0, size: [halfWidth, heightAbove], cls: 'view', markup: '' });

/**
 * A smooth cubic path through points, without overshoot when the spacing is
 * uneven. Write the subject's measured landmarks as points and let this draw
 * the outline. `[x, y, 1]` marks a sharp corner. `move: false` leaves out the
 * leading M, to continue a path.
 */
export function through(pts, { closed = false, move = true } = {}) {
  const n = pts.length;
  const P = (i) => (closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  const unit = (x, y) => { const l = Math.hypot(x, y) || 1; return [x / l, y / l]; };
  const tangent = (i, chord) => {
    if (P(i)[2]) return chord;
    const a = P(i - 1), b = P(i + 1);
    return unit(b[0] - a[0], b[1] - a[1]);
  };
  let d = move ? `M${f(pts[0][0])} ${f(pts[0][1])}` : '';
  for (let i = 0; i < (closed ? n : n - 1); i++) {
    const p = P(i), q = P(i + 1);
    const chord = unit(q[0] - p[0], q[1] - p[1]);
    const len = Math.hypot(q[0] - p[0], q[1] - p[1]) / 3;
    const t1 = tangent(i, chord), t2 = tangent(i + 1, chord);
    d += `C${f(p[0] + t1[0] * len)} ${f(p[1] + t1[1] * len)} ${f(q[0] - t2[0] * len)} ${f(q[1] - t2[1] * len)} ${f(q[0])} ${f(q[1])}`;
  }
  return d + (closed ? 'Z' : '');
}

/** The same points on the other side of the centre line x = 0. */
export const mirror = (pts) => pts.map(([x, y, c]) => [-x, y, c]);

/**
 * The subject's outline `d`, painted so it has volume instead of looking like
 * a paper cut-out: soft bands of shade just inside the edge, then
 *   light    closed paths over the parts that bulge towards the viewer
 *   groove   open paths along the lines between bulges
 *   shadow   closed paths where shade pools
 * all blurred and clipped to the outline. `detail` is crisp surface lines.
 * The band widths and blurs suit a drawing about 700 world units tall; pass
 * `scale` = its height / 700 for another size. The camera ignores it (size: null).
 */
export function form(d, { detail = '', light = '', groove = '', shadow = '', scale = 1 } = {}) {
  const id = `form${++uid}`;
  const rim = [56, 38, 24, 13, 6].map((w) => `<path class="form__rim" d="${d}" style="stroke-width:${f(w * scale)}px"/>`).join('');
  const blur = (name, sd) => `<filter id="${id}${name}" x="-10%" y="-5%" width="120%" height="110%"><feGaussianBlur stdDeviation="${(sd * scale).toFixed(2)}"/></filter>`;
  return {
    layer: 0, size: null, cls: 'form',
    markup: `<defs><clipPath id="${id}"><path d="${d}"/></clipPath>${blur('a', 3.4)}${blur('b', 1.9)}</defs>
      <path class="form__fill" d="${d}"/>
      <g clip-path="url(#${id})">${rim}
        ${light ? `<g filter="url(#${id}a)"><path class="form__light" d="${light}"/></g>` : ''}
        ${groove || shadow ? `<g filter="url(#${id}b)"><path class="form__groove" d="${groove}" style="stroke-width:${f(3.6 * scale)}px"/><path class="form__shadow" d="${shadow}"/></g>` : ''}
      </g>
      ${detail ? `<path class="form__detail" d="${detail}"/>` : ''}<path class="form__edge" d="${d}"/>`,
  };
}

/**
 * An inner region: fill, optional detail lines, outline, and an accent ring
 * and halo for the states. Give it a class of your own in `cls` and set
 * --shape-fill / --shape-line for that class in the stylesheet. `wrap` places
 * markup drawn in a local frame; `extra` is more markup inside the outline.
 * States: is-active (accent ring), is-found (ring + soft accent halo).
 */
export function shape({ d, cls = '', detail = '', layer = 1, wrap = (m) => m, extra = '' } = {}) {
  return {
    layer, size: null, cls: `shape ${cls}`,
    markup: wrap(`
      <path class="shape__halo" d="${d}"/>
      <path class="shape__fill" d="${d}"/>
      ${detail ? `<path class="shape__detail" d="${detail}"/>` : ''}
      ${extra}
      <path class="shape__edge" d="${d}"/>
      <path class="shape__ring" d="${d}"/>`),
  };
}

// Small arrowheads set along a path, pointing the way it is drawn (the way the flow goes).
function arrowsAlong(d, w, unit) {
  try {
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', d);
    const len = p.getTotalLength();
    if (!(len > 18 * unit)) return '';
    const size = Math.min(9.5 * unit, Math.max(4.6 * unit, w * 1.5));
    const n = Math.max(1, Math.round(len / (58 * unit)));
    let out = '';
    for (let i = 0; i < n; i++) {
      const at = (len * (i + 0.5)) / n;
      const p0 = p.getPointAtLength(at - 0.5 * unit), p1 = p.getPointAtLength(at + 0.5 * unit);
      const deg = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;
      out += `<path class="pipe__arrow" d="M-0.62 -0.5L0.56 0L-0.62 0.5L-0.3 0Z" transform="translate(${((p0.x + p1.x) / 2).toFixed(1)} ${((p0.y + p1.y) / 2).toFixed(1)}) rotate(${deg.toFixed(1)}) scale(${size.toFixed(2)})"/>`;
    }
    return out;
  } catch { return ''; }
}

/**
 * Something that carries a flow along path `d`: a vessel, a pipe, a duct, a
 * wire. Draw the path in the direction of the flow.
 *   tone   names its colour: the tokens --pipe-<tone> and --pipe-<tone>-edge.
 *          'warm' and 'cool' are defined; add your own pair for other names
 *   w      tube width in the path's units
 *   fade   [x1, y1, x2, y2]: a thin tube that shades from `tone` to `to`
 *          between these points (where one kind of flow turns into another)
 *   tube   false draws the flow marks only (for a path inside a drawn part)
 *   unit   the path's units per world unit when `wrap` scales it (1 = world)
 * State `is-flowing` shows the flow: small arrowheads along the tube and thin
 * light streaks travelling inside it. The streaks keep a fine, readable size
 * on screen at any zoom, so they never hide the drawing.
 */
export function pipe(d, { tone = 'warm', to = 'cool', w = 3, fade = null, tube = true, layer = 1, unit = 1, wrap = (m) => m } = {}) {
  const id = fade ? `pg${++uid}` : '';
  const grad = fade ? `<defs>
      <linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="${fade[0]}" y1="${fade[1]}" x2="${fade[2]}" y2="${fade[3]}">
        <stop offset="0" style="stop-color:var(--pipe-${tone})"/><stop offset="1" style="stop-color:var(--pipe-${to})"/></linearGradient></defs>` : '';
  const tubes = !tube ? '' : fade
    ? `<path class="pipe__cap" d="${d}" style="stroke-width:${w}px;stroke:url(#${id})"/>`
    : `<path class="pipe__edge" d="${d}" style="stroke-width:${w}px"/>
       <path class="pipe__body" d="${d}" style="stroke-width:${w * 0.68}px"/>
       <path class="pipe__shine" d="${d}" style="stroke-width:${Math.max(0.3, w * 0.2)}px"/>`;
  let lastK = 0;
  return {
    layer, size: null,
    cls: `pipe pipe--${tone}${fade ? ' pipe--cap' : ''}`,
    markup: wrap(`<g style="--p-body:var(--pipe-${tone});--p-edge:var(--pipe-${tone}-edge,var(--pipe-${tone}))">${grad}${tubes}<path class="pipe__streak" d="${d}"/>${tube && !fade ? arrowsAlong(d, w, unit) : ''}</g>`),
    draw(actor) {
      const streak = actor.g.querySelector('.pipe__streak');
      const k = streak?.getScreenCTM?.()?.a || 1; // screen px per unit of this path
      if (Math.abs(k - lastK) / k < 0.01) return;
      lastK = k;
      const width = Math.min(3, Math.max(1.1, w * k * 0.36));
      actor.g.style.setProperty('--streak-w', `${(width / k).toFixed(3)}px`);
      actor.g.style.setProperty('--streak-len', `${(7 / k).toFixed(3)}px`);
      actor.g.style.setProperty('--streak-gap', `${(22 / k).toFixed(3)}px`);
    },
  };
}

let ctx;
function textWidth(text, font) {
  ctx ??= document.createElement('canvas').getContext('2d');
  const family = getComputedStyle(document.documentElement).getPropertyValue('--font-sans').trim() || 'sans-serif';
  ctx.font = `${font} ${family}`;
  return ctx.measureText(text).width;
}

/**
 * A label beside the drawing: a dot on the part, a leader running sideways
 * (with an elbow to `dy`), and a pill starting `reach` units from the dot.
 * Place it with flat(x, y) of the point it names. Labels are drawn in world
 * units, so each camera stop needs its own `scale` (about the stop's width /
 * the stage's width in px): make one callout per stop.
 *   tone   '' dark, 'accent' (this step's subject), 'quiet' (context)
 */
export function callout(text, { side = 'right', reach = 120, dy = 0, tone = '', scale = 1 } = {}) {
  const s = side === 'left' ? -1 : 1;
  const w = Math.max(48, textWidth(text, '600 14.5px') + 24) * scale;
  const h = 30 * scale;
  const knee = s * Math.min(18 * scale, reach * 0.3);
  const x0 = s * reach, px = s > 0 ? x0 : x0 - w;
  return {
    layer: 3, size: null,
    cls: `callout ${tone ? 'callout--' + tone : ''}`,
    markup: `
      <path class="callout__lead" d="M0 0L${knee} ${dy}L${x0} ${dy}" style="stroke-width:${1.4 * scale}px"/>
      <circle class="callout__dot" r="${3.4 * scale}" style="stroke-width:${1.4 * scale}px"/>
      <rect class="callout__pill" x="${px}" y="${dy - h / 2}" width="${w}" height="${h}" rx="${10 * scale}" style="stroke-width:${scale}px"/>
      <text class="t-callout" x="${px + w / 2}" y="${dy}" style="font-size:${14.5 * scale}px">${esc(text)}</text>`,
  };
}
