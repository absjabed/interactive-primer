// Example lesson with a hand-written scene builder ("row of values").
// Copy this file to start a lesson whose picture is not a node-and-link diagram.

import { createStage, MOTION } from '../engine/stage.js';
import { block, slab, tag } from '../engine/parts.js';
import { StepCard, CodeCard, FactsCard } from '../cards.js';

const VALUES = [3, 8, 12, 17, 21, 26, 30, 34];
const PITCH = 70;
const SLAB_H = 16;
const xOf = (i) => (i - (VALUES.length - 1) / 2) * PITCH;

function rowScene(host) {
  const stage = createStage(host, { label: 'A row of eight sorted numbered blocks on a shelf' });
  stage.add('shelf', slab({ w: VALUES.length * PITCH + 30, d: 96, h: SLAB_H, caption: 'sorted' }));
  VALUES.forEach((v, i) => stage.add(`v${i}`, block({ text: v })));
  // One accent tag carries the single spoken callout of a step.
  const says = ['Find 30', '17 < 30', '4 left', '26 < 30', 'Found it', '3 looks, not 7'];
  says.forEach((s) => stage.add(`say:${s}`, tag(s, { tone: 'accent' })));

  let first = true;
  /** state: { lo, hi, mid?, found?, say?: { at, text } } */
  function show(state, { animate = true } = {}) {
    const t = { shelf: { x: 0, y: 0, z: 0, ...(first ? { ...MOTION.dropIn, land: 0.05 } : {}) } };
    VALUES.forEach((_, i) => {
      const out = i < state.lo || i > state.hi;
      const isMid = i === state.mid;
      const cls = i === state.found ? 'is-found' : isMid ? 'is-active' : out ? 'is-out' : '';
      const z = SLAB_H + (isMid ? 16 : 0); // the same on first paint: a link straight to a step must show it as stepping does
      t[`v${i}`] = first
        ? { x: xOf(i), y: 0, z, cls, ...MOTION.dropIn, delay: 380 + i * MOTION.stagger }
        : { x: xOf(i), y: 0, z, cls, ...MOTION.lift };
    });
    if (state.say) {
      t[`say:${state.say.text}`] = { x: xOf(state.say.at), y: 0, z: SLAB_H + 44 + (state.say.at === state.mid ? 16 : 0), ...MOTION.popIn, delay: first ? 1100 : 260 };
    }
    first = false;
    stage.set(t, { animate });
  }
  return { show, destroy: stage.destroy };
}

const facts = (looks, left, active) => ({
  rows: [
    { label: 'Looks so far', value: looks, active: active === 'looks' },
    { label: 'Still possible', detail: 'blocks', value: left, active: active === 'left' },
    { label: 'Checking one by one', detail: 'worst case', value: 7 },
  ],
  note: 'Each look throws away half of what is left.',
});

export default {
  id: 'binary-search',
  title: 'Binary Search',
  summary: 'Find a value in a sorted row by halving, not scanning.',
  createScene: rowScene,
  cards: [StepCard, CodeCard(), FactsCard('The work')],
  code: `
search(row, target):
    lo = first, hi = last
    while lo <= hi:
        mid = middle of lo..hi
        if row[mid] is target: return mid
        if row[mid] < target: lo = mid + 1
        else: hi = mid - 1
    return not found`,
  steps: [
    {
      label: 'The problem', kind: 'Problem',
      body: ['Eight numbers, already <strong>sorted</strong>. We want to know where 30 is.',
        'Checking from the left would take seven looks. The order lets us do better.'],
      state: { lo: 0, hi: 7, say: { at: 6, text: 'Find 30' } },
      facts: facts(0, 8), lines: [1, 2],
    },
    {
      label: 'Look in the middle', kind: 'Step',
      body: ['Lift the middle block: <strong>17</strong>. It is smaller than 30.',
        'Because the row is sorted, everything to its left is smaller too.'],
      note: { title: 'Notice', text: 'One look told us about four blocks, not one.' },
      state: { lo: 0, hi: 7, mid: 3, say: { at: 3, text: '17 < 30' } },
      facts: facts(1, 8, 'looks'), lines: [4, 5, 6],
    },
    {
      label: 'Throw away half', kind: 'Step',
      body: ['Rule out the left half. Only four blocks can still hold 30.'],
      state: { lo: 4, hi: 7, say: { at: 5, text: '4 left' } },
      facts: facts(1, 4, 'left'), lines: [6],
    },
    {
      label: 'Middle again', kind: 'Step',
      body: ['Middle of what is left: <strong>26</strong>. Still smaller than 30, so rule out it and everything before it.'],
      state: { lo: 4, hi: 7, mid: 5, say: { at: 5, text: '26 < 30' } },
      facts: facts(2, 4, 'looks'), lines: [4, 5, 6],
    },
    {
      label: 'Found', kind: 'Result',
      body: ['Two blocks remain. The middle one is <strong>30</strong>.'],
      state: { lo: 6, hi: 7, mid: 6, found: 6, say: { at: 6, text: 'Found it' } },
      facts: facts(3, 1, 'looks'), lines: [5],
    },
    {
      label: 'What it cost', kind: 'Cost',
      body: ['Three looks for eight blocks. Double the row to sixteen and it takes four.',
        'The work grows with the number of halvings: <code>log₂ n</code>.'],
      note: { title: 'Rule of thumb', text: 'A million sorted items need about twenty looks.' },
      state: { lo: 6, hi: 6, found: 6, say: { at: 6, text: '3 looks, not 7' } },
      facts: facts(3, 1),
    },
  ],
};
