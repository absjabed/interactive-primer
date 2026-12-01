// Example "live bench" lesson: one scene, a few controls, and three views of
// the same state (3D model, parts list, the maths with live numbers).
//
// A lesson is data plus four small functions:
//   solve(values)            the physics, in closed form. No general simulator.
//   parts(values)            what is on the bench (diffed by id + key)
//   apply(stage, v, solved)  changes inside parts that should animate, not rebuild
//   maths(values, solved)    the formula with this scene's numbers plugged in

import { mat, plate, rbox, rcyl, cyl, wedge, anchor, group, decal } from '../engine/kit.js';

const LOAD_KG = 4;
const LOAD_AT = 40; // cm from the pivot
const PIVOT_Y = 13; // height of the fulcrum's tip
const BEAM_H = 3.2;
const DISC_H = 3.4;
const WOOD = '#d3a56c', WOOD_DARK = '#a8743f', CRATE = '#4a86e8', CRATE_TRIM = '#2f62bd', IRON = '#454b5b', STEEL = '#aeb4bf';

// Every solid here is soft-edged: a rounded base under a rounded wedge, a beam
// with rounded ends, a crate with fat corners, weights with rounded shoulders.
function fulcrum() {
  const block = wedge(18, PIVOT_Y - 1.8, 21, mat(WOOD, 0.75), { r: 1.6, bevel: 0.6 });
  block.position.y = 1.8;
  return group(plate(28, 1.8, 28, mat(WOOD_DARK, 0.8), 0, 0, 0, { r: 5 }), block, anchor('tip', 0, PIVOT_Y, 0));
}

function lever() {
  const pivot = group();
  pivot.name = 'pivot';
  pivot.position.y = PIVOT_Y - 0.4; // the beam rests just over the rounded tip
  pivot.add(plate(126, BEAM_H, 12, mat(WOOD, 0.7), 0, 0, 0, { r: 5 }));

  // Load: a crate with a darker lid, 40 cm out.
  pivot.add(
    rbox(15, 11, 12.4, mat(CRATE, 0.6), -LOAD_AT, BEAM_H, 0, 2.2),
    plate(15.8, 2.4, 13.2, mat(CRATE_TRIM, 0.55), -LOAD_AT, BEAM_H + 10.2, 0, { r: 2.4 }),
    anchor('load', -LOAD_AT, BEAM_H + 13.5, 0),
  );

  // Effort: up to four weights on a peg. They slide as one group.
  const effort = group();
  effort.name = 'effort';
  effort.add(cyl(0.9, 4 * DISC_H + 2.4, mat(STEEL, 0.35, 0.7), 0, BEAM_H, 0));
  for (let i = 0; i < 4; i++) {
    const disc = rcyl(5.6, DISC_H, mat(i % 2 ? STEEL : IRON, 0.42, i % 2 ? 0.55 : 0.25), 0, BEAM_H + i * DISC_H, 0, { edge: 1.1 });
    disc.name = `disc${i}`;
    effort.add(disc);
  }
  effort.add(anchor('top', 0, BEAM_H + 4 * DISC_H + 3, 0));
  pivot.add(effort);
  return group(pivot);
}

// The ruler is painted on the floor, so its colour comes from the page's
// tokens and it is repainted when the theme changes (the `theme` hook below).
function ruler() {
  return decal(124, 9, (ctx, w, h) => {
    ctx.strokeStyle = ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--muted').trim() || '#7a7469';
    ctx.lineWidth = 0.25;
    ctx.font = '600 3px sans-serif';
    ctx.textAlign = 'center';
    for (let cm = -60; cm <= 60; cm += 5) {
      const x = w / 2 + cm;
      const long = cm % 10 === 0;
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, long ? 3 : 1.6); ctx.stroke();
      if (long && cm) ctx.fillText(Math.abs(cm), x, 7);
    }
  });
}

export default {
  id: 'lever',
  title: 'The lever',
  cardTitle: '1. The lever',
  heading: 'A small push, far away',
  lede: 'A lever turns about a pivot. The further from the pivot you push, the more turning effect the same push has.',
  features: [
    ['↔', 'Slide the weights along the beam'],
    ['＋', 'Add or remove weights'],
    ['＝', 'It balances when both turning effects match'],
  ],
  params: [
    { key: 'weights', label: 'Effort', type: 'choice', value: 2, unit: 'kg', options: [1, 2, 3, 4] },
    { key: 'distance', label: 'Distance from pivot', type: 'range', value: 55, min: 10, max: 55, step: 5, unit: 'cm' },
  ],

  solve(v) {
    const load = LOAD_KG * LOAD_AT;
    const effort = v.weights * v.distance;
    return { load, effort, balanced: load === effort, tilt: Math.max(-1, Math.min(1, (effort - load) / 120)) * 10 };
  },

  parts: () => [
    { id: 'ruler', build: ruler, at: [0, 0.05, 14] },
    { id: 'fulcrum', build: fulcrum, at: [0, 0, 0] },
    { id: 'lever', build: lever, at: [0, 0, 0] },
  ],

  apply(stage, v, s) {
    const pivot = stage.part('lever').getObjectByName('pivot');
    const effort = pivot.getObjectByName('effort');
    const from = { rot: pivot.rotation.z, x: effort.position.x };
    const rot = (-s.tilt * Math.PI) / 180; // effort side heavier: +x end goes down
    stage.tween({ dur: 700, ease: 'back', update: (e) => { pivot.rotation.z = from.rot + (rot - from.rot) * e; } });
    stage.tween({ dur: 500, update: (e) => { effort.position.x = from.x + (v.distance - from.x) * e; } });
    for (let i = 0; i < 4; i++) effort.getObjectByName(`disc${i}`).visible = i < v.weights;
    effort.getObjectByName('top').position.y = BEAM_H + v.weights * DISC_H + 1.5;
  },

  theme(stage) { stage.part('ruler')?.userData.redraw(); },

  callouts: (v, s) => [
    { anchor: 'fulcrum.tip', title: 'Pivot', body: 'Everything turns about this edge.', dx: -150, dy: 120 },
    { anchor: 'lever.load', title: 'Load', body: `${LOAD_KG} kg, ${LOAD_AT} cm out.`, dx: -120, dy: -110 },
    { anchor: 'lever.top', title: 'Effort', body: 'Click the controls to change it.', dx: 110, dy: -120 },
    { anchor: 'fulcrum.tip', pill: true, title: s.balanced ? 'balanced' : `${Math.abs(s.effort - s.load)} off`, dx: 0, dy: -64 },
  ],
  readout: (v, s) => [3, s.balanced ? 'balanced' : `${Math.abs(s.effort - s.load)} off`],

  components: (v) => [
    ['Beam', '124 cm'],
    ['Pivot', 'at the centre'],
    ['Load', `${LOAD_KG} kg at ${LOAD_AT} cm`],
    ['Effort', `${v.weights} kg at ${v.distance} cm`],
  ],

  maths: (v, s) => `
    <p>The turning effect of a force is its size times its distance from the pivot.</p>
    <div class="eq">load = ${LOAD_KG} kg × ${LOAD_AT} cm = <b>${s.load}</b></div>
    <div class="eq">effort = ${v.weights} kg × ${v.distance} cm = <b>${s.effort}</b></div>
    <p class="note">${s.balanced ? 'Equal on both sides: the beam is level.' : s.effort > s.load ? 'The effort side wins and goes down.' : 'The load side wins and goes down.'}</p>
    <p>That is why a long handle lets a small push lift a heavy thing.</p>`,
};
