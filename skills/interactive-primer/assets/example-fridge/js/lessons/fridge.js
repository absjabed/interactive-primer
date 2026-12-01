// How a refrigerator keeps food cold: one cutaway drawing, nine steps.
//
// The skill's worked example of a flat drawing of a real thing. Read it with
// references/stage-2d.md §6. The drawing itself (measurements, outlines, tube
// routes, fittings) is in fridge-art.js; its colours are in css/lesson.css.
// This file is the lesson: the numbers, the camera stops, the labels, what is
// lit in each step, and the text.
//
// Every number the learner sees (labels on the drawing, sentences, the table)
// comes from the model below, so the three views cannot disagree.

import { createPlate, form, shape, pipe, callout, view, flat } from '../engine/draw.js';
import { MOTION } from '../engine/stage.js';
import { StepCard, FactsCard } from '../cards.js';
import * as ART from './fridge-art.js';

// ---------- The model: EXAMPLE figures for a typical household fridge (isobutane, R-600a) ----------
const ROOM_C = 22;        // kitchen air
const FRESH_C = 4;        // fresh-food space
const FREEZER_C = -18;    // freezer
const HOT_GAS_C = 70;     // refrigerant leaving the compressor
const LIQUID_C = 35;      // leaving the back coils as liquid
const BOIL_C = -25;       // boiling in the freezer coil (isobutane boils at -25 °C at 0.58 bar)
const COLD_GAS_C = -20;   // leaving the freezer coil as gas
const LOW_BAR = 0.6;      // pressure from the thin tube to the compressor
const HIGH_BAR = 5;       // pressure from the compressor to the thin tube (isobutane condenses at 40 °C at 5.3 bar)
const ON_C = 5;           // thermostat switches the compressor on
const OFF_C = 3;          // and off
const HEAT_MOVED = 2;     // parts of heat carried out per ...
const WORK = 1;           // ... part of electricity (derived example, not a measurement)
const HEAT_OUT = HEAT_MOVED + WORK;

// A number and its unit stay on one line: the space between them does not break.
const deg = (c) => `${c < 0 ? '−' : ''}${Math.abs(c)} °C`;
const bar = (b) => `${b} bar`;

// ---------- Camera stops: bottom-centre point, half width, height above it ----------
// Each frames the part of the drawing a step is about, and nothing else. Labels
// need no room here: the camera zooms out just enough to seat the step's labels,
// and on a phone (labels hidden) the picture fills the stage.
const STOPS = {
  whole: { at: [12, 0], hw: 236, h: 722 },
  comp: { at: [100, 0], hw: 92, h: 150 },
  back: { at: [172, -150], hw: 110, h: 440 },
  cap: { at: [142, -70], hw: 60, h: 110 },
  evap: { at: [76, -490], hw: 72, h: 190 },
  ctl: { at: [15, 0], hw: 176, h: 520 },
};

// A label on the drawing: text, the point it names, side, reach and drop (screen px), tone.
const L = (text, at, side, reach, dy = 0, tone = 'quiet') => ({ text, at, side, reach, dy, tone });
const labelId = (l) => `label:${l.text}:${l.tone}:${l.side}${l.reach}:${l.dy}`;

const HEAT = {
  in: [[-208, -590, 82, 0], [-208, -440, 82, 0], [-208, -290, 82, 0], [-208, -190, 82, 0], [30, -716, 60, 90]],
  out: [[190, -530, 62, -32], [190, -450, 62, -32], [190, -370, 62, -32], [190, -240, 62, -32]],
};
const HEAT_BOIL = [[33, -598, 66, 0, 5, 0.46], [33, -562, 66, 0, 5, 0.46], [33, -532, 66, 0, 5, 0.46]];

// What lights up in each step: actor id and the state class it takes.
const LIT = {
  fresh: ['fresh', 'is-active'], comp: ['zone:comp', 'is-active'], cond: ['zone:cond', 'is-active'],
  cap: ['drier', 'is-active'], evap: ['zone:evap', 'is-active'], fan: ['fan', 'is-active'], thermo: ['thermo', 'is-active'],
};
// Steps about a stretch of tube: the tube itself glows.
const GLOW = { loop: ART.LOOP_ORDER, cap: ['capillary'] };

function fridgeScene(host, steps) {
  const stage = createPlate(host, {
    label: 'Side view of a refrigerator cut through the middle: freezer on top, fresh-food space below, compressor at the bottom rear, coils on the back, and a loop of tube joining them',
    pad: { x: 8, top: 8, bottom: 8 }, maxZoom: 5, vignette: false,
  });
  for (const [id, s] of Object.entries(STOPS)) stage.add(`view:${id}`, view(s.hw, s.h));

  const custom = (cls, markup, layer) => ({ layer, size: null, cls, markup });
  const cabinet = form(ART.CABINET, { scale: 0.45, cls: 'fr-cabinet' });
  const defs = `<defs>
    <linearGradient id="fr-depth-back" x1="0" y1="0" x2="1" y2="0"><stop offset="0.4" class="fr-depth-stop" stop-opacity="0"/><stop offset="1" class="fr-depth-stop" stop-opacity="0.2"/></linearGradient>
    <linearGradient id="fr-depth-top" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="fr-depth-stop" stop-opacity="0.17"/><stop offset="0.22" class="fr-depth-stop" stop-opacity="0"/></linearGradient></defs>`;
  stage.add('cabinet', { ...cabinet, markup: defs + cabinet.markup });
  stage.add('doors', form(`${ART.DOOR_FREEZER} ${ART.DOOR_FRESH}`, { scale: 0.3, cls: 'fr-door' }));
  // Depth inside the two spaces: shade gathers towards the back wall and under the ceiling.
  const depth = (d) => `<path class="fr-depth fr-depth--back" d="${d}"/><path class="fr-depth fr-depth--top" d="${d}"/>`;
  stage.add('freezer', shape({ d: ART.FREEZER, cls: 'fr-freezer', layer: 0.2, extra: depth(ART.FREEZER) }));
  stage.add('fresh', shape({ d: ART.FRESH, cls: 'fr-fresh', layer: 0.2, extra: depth(ART.FRESH) }));
  stage.add('fittings', custom('fittings', ART.fittings(), 0.3));
  stage.add('food', custom('food', ART.food(), 0.4));
  stage.add('air:freezer', pipe(ART.AIR.freezer, { tone: 'air', w: 7, layer: 0.5 }));
  stage.add('air:fresh', pipe(ART.AIR.fresh, { tone: 'air', w: 7, layer: 0.5 }));
  stage.add('can', form(ART.CAN, { light: ART.CAN_LIGHT, shadow: ART.CAN_SHADE, detail: ART.CAN_DETAIL, scale: 0.1, cls: 'fr-can', layer: 0.6 }));
  stage.add('drier', shape({ d: ART.DRIER, cls: 'fr-drier', layer: 1.2 }));
  stage.add('fan', shape({ d: ART.FAN, cls: 'fr-fan', layer: 0.6 }));
  stage.add('thermo', shape({ d: ART.THERMO, cls: 'fr-thermo', layer: 0.6, extra: '<circle class="dial" cx="-19" cy="-467" r="5.6"/><path class="dial__hand" d="M-19 -467l3.2 -3.4"/>' }));
  stage.add('wire', custom('wire', `<path class="fr-wire" d="${ART.WIRE}"/>`, 0.7));

  // A ring round a region that is not one shape of its own.
  stage.add('zone:comp', shape({ d: ART.CAN, cls: 'is-zone', layer: 0.9 }));
  stage.add('zone:cond', shape({ d: ART.COND_ZONE, cls: 'is-zone', layer: 0.9 }));
  stage.add('zone:evap', shape({ d: ART.EVAP_ZONE, cls: 'is-zone', layer: 0.9 }));

  // The loop. Each path is written the way the refrigerant travels.
  const P = ART.PIPES;
  stage.add('pipe:discharge', pipe(P.discharge, { tone: 'hot', w: 3.2 }));
  stage.add('pipe:condenser', pipe(P.condenser, { tone: 'hot', to: 'mild', fade: [149, -566, 149, -260], w: 3.2 }));
  stage.add('pipe:liquid', pipe(P.liquid, { tone: 'mild', w: 2.8 }));
  stage.add('pipe:capillary', pipe(P.capillary, { tone: 'mild', to: 'cold', fade: [112, -110, 112, -500], thin: true, w: 1.3 }));
  stage.add('pipe:evaporator', pipe(P.evaporator, { tone: 'cold', to: 'chill', fade: [79, -512, 79, -622], w: 3 }));
  stage.add('pipe:suction', pipe(P.suction, { tone: 'chill', w: 3.4 }));

  stage.add('heat:in', ART.heat(HEAT.in));
  stage.add('heat:out', ART.heat(HEAT.out));
  stage.add('heat:boil', ART.heat(HEAT_BOIL));

  // One callout per label; it keeps its size on screen at every stop.
  for (const s of steps) for (const l of s.state.labels) if (!stage.has(labelId(l))) stage.add(labelId(l), callout(l.text, l));

  let first = true, loopWasOn = false;
  function targets(state, withLabels) {
    const here = { x: 0, y: 0, z: 0 };
    const t = { [`view:${state.stop}`]: flat(...STOPS[state.stop].at) };
    for (const id of ['cabinet', 'doors', 'freezer', 'fittings', 'food', 'can', 'drier']) t[id] = here;
    for (const [key, [id, cls]] of Object.entries(LIT)) t[id] = { ...here, cls: state.lit === key ? cls : '' };
    // Before the loop is introduced it is only hinted at; then it comes up stretch by stretch, in flow order.
    ART.LOOP_ORDER.forEach((id, i) => {
      const cls = `${state.flow ? 'is-flowing' : ''} ${GLOW[state.lit]?.includes(id) ? 'is-active' : ''}`;
      t[`pipe:${id}`] = { ...here, o: state.loop ? 1 : 0.22, cls, delay: state.loop && !loopWasOn ? i * 150 : 0 };
    });
    if (state.air) { t['air:freezer'] = { ...here, cls: 'is-flowing', delay: 200 }; t['air:fresh'] = { ...here, cls: 'is-flowing', delay: 520 }; }
    if (state.wire) t.wire = { ...here, delay: 300 };
    for (const k of state.heat || []) t[`heat:${k}`] = { ...here, delay: 520 };
    if (withLabels) state.labels.forEach((l, i) => { t[labelId(l)] = { ...flat(...l.at), ...MOTION.popIn, delay: 820 + i * 70 }; });
    return t;
  }
  function show(state, { animate = true } = {}) {
    // First paint: the drawing is simply there; only its labels pop in.
    if (first) stage.set(targets(state, false), { animate: false });
    stage.set(targets(state, true), { animate });
    stage.say(state.say);
    first = false;
    loopWasOn = !!state.loop;
  }
  return { show, destroy: stage.destroy };
}

// ---------- The table: the same rows on every step, so a changed value is easy to spot ----------
const RANGE_C = `${deg(BOIL_C).replace(' °C', '')} to ${deg(HOT_GAS_C)}`;
const RANGE_BAR = `${LOW_BAR} to ${bar(HIGH_BAR)}`;
const facts = ({ form: state = '', temp = '—', pressure = '—', active }) => ({
  rows: [
    { label: 'Kitchen air', value: deg(ROOM_C), active: active === 'room' },
    { label: 'Fresh-food space', value: deg(FRESH_C), active: active === 'fresh' },
    { label: 'Freezer', value: deg(FREEZER_C), active: active === 'freezer' },
    { label: 'Refrigerant', detail: state, value: temp, active: active === 'temp' },
    { label: 'Its pressure', value: pressure, active: active === 'pressure' },
  ],
  note: 'Example figures. 1 bar = normal air pressure.',
});

const steps = [
  {
    label: 'Heat leaks in', kind: 'Problem', title: 'Heat always leaks in',
    body: [`This fridge is cut in half and seen from the side: door on the left, back on the right. The fresh-food space is kept at ${deg(FRESH_C)}, the freezer at ${deg(FREEZER_C)}.`,
      `The kitchen is ${deg(ROOM_C)}, and heat flows from warm to cold. It seeps in through the walls and rushes in when the door opens.`],
    note: { title: 'The problem', text: 'Thick foam walls slow the leak. Something still has to carry that heat back out.' },
    state: {
      stop: 'whole', lit: 'fresh', loop: false, flow: false, heat: ['in'], say: `Fresh food: ${deg(FRESH_C)}`,
      labels: [
        L(`Fresh food · ${deg(FRESH_C)}`, [36, -366], 'left', 174, 0, 'accent'),
        L(`Freezer · ${deg(FREEZER_C)}`, [-40, -622], 'left', 121),
        L('Foam insulation', [70, -679], 'right', 103),
        L(`Kitchen · ${deg(ROOM_C)}`, [226, -110], 'right', 21),
      ],
    },
    facts: facts({ active: 'fresh' }),
  },
  {
    label: 'One sealed loop', kind: 'Concept', title: 'One sealed loop of tube',
    body: ['A metal tube runs in a closed loop: through a pump at the bottom, down the coils on the back, and up into the freezer.',
      `Sealed inside is a little <b>refrigerant</b>, a fluid that boils at a very low temperature. On its way round it swings between ${deg(BOIL_C)} and ${deg(HOT_GAS_C)}.`],
    note: { title: 'Key idea', text: 'Nothing is used up. The same refrigerant goes round and round, picking heat up inside and dropping it outside.' },
    state: {
      stop: 'whole', lit: 'loop', loop: true, flow: true, say: 'The refrigerant loop',
      labels: [
        L('Refrigerant loop', [180, -420], 'right', 30, 0, 'accent'),
        L('Freezer coil', [80, -622], 'right', 90, -22),
        L('Back coils', [168, -302], 'right', 39),
        L('Thin tube', [154, -112], 'right', 48, -23),
        L('Compressor', [100, -58], 'right', 86),
      ],
    },
    facts: facts({ form: 'round the loop', temp: RANGE_C, pressure: RANGE_BAR, active: 'temp' }),
  },
  {
    label: 'Squeeze the gas', kind: 'Step', title: 'Squeezing the gas hot',
    body: [`The <b>compressor</b> is a pump in a sealed steel can. It squeezes cold gas from ${bar(LOW_BAR)} up to ${bar(HIGH_BAR)}.`,
      `Squeezing a gas heats it, as a bicycle pump warms in your hand. The gas leaves at about ${deg(HOT_GAS_C)}.`],
    note: { title: 'Why make it hot?', text: `To give its heat to a ${deg(ROOM_C)} kitchen, the refrigerant must be hotter than the kitchen.` },
    state: {
      stop: 'comp', lit: 'comp', loop: true, flow: true, say: `Compressor: ${bar(LOW_BAR)} in, ${bar(HIGH_BAR)} out`,
      labels: [
        L('Compressor', [88, -56], 'right', 226, 0, 'accent'),
        L(`Hot gas out · ${bar(HIGH_BAR)}`, [140, -36], 'right', 17, 106),
        L(`Cold gas in · ${bar(LOW_BAR)}`, [72, -90], 'left', 4, -62),
      ],
    },
    facts: facts({ form: 'hot gas', temp: deg(HOT_GAS_C), pressure: bar(HIGH_BAR), active: 'pressure' }),
  },
  {
    label: 'Heat out the back', kind: 'Step', title: 'The back coils give off heat',
    body: ['The hot gas climbs the back of the fridge and runs down a long zigzag of tube, the <b>condenser</b>. The kitchen air cools it.',
      `As it gives up heat, the gas turns into liquid, still at ${bar(HIGH_BAR)}. It leaves the coils at about ${deg(LIQUID_C)}. That is why the back of a fridge feels warm.`],
    state: {
      stop: 'back', lit: 'cond', loop: true, flow: true, heat: ['out'], say: `Back coils: ${deg(HOT_GAS_C)} gas in, ${deg(LIQUID_C)} liquid out`,
      labels: [
        L('Back coils (condenser)', [168, -318], 'right', 104, 0, 'accent'),
        L(`Hot gas in · ${deg(HOT_GAS_C)}`, [180, -560], 'right', 44, -20),
        L(`Liquid out · ${deg(LIQUID_C)}`, [166, -176], 'right', 51),
      ],
    },
    facts: facts({ form: 'warm liquid', temp: deg(LIQUID_C), pressure: bar(HIGH_BAR), active: 'temp' }),
  },
  {
    label: 'Into a thin tube', kind: 'Step', title: 'A thin tube drops the pressure',
    body: ['The warm liquid passes a filter and enters the <b>capillary tube</b>: metres of tube as fine inside as a pencil lead, coiled to save space.',
      `Forcing its way through, the liquid loses its pressure: ${bar(HIGH_BAR)} at one end, ${bar(LOW_BAR)} at the other.`],
    note: { title: 'Pressure sets the boiling point', text: `At lower pressure a liquid boils at a lower temperature: this one at ${deg(BOIL_C)} when it is at ${bar(LOW_BAR)}.` },
    state: {
      stop: 'cap', lit: 'cap', loop: true, flow: true, say: `Thin tube: ${bar(HIGH_BAR)} down to ${bar(LOW_BAR)}`,
      labels: [
        L('Capillary tube', [166, -99], 'right', 73, 0, 'accent'),
        L('Filter', [171, -133], 'right', 57),
        L(`Liquid in · ${bar(HIGH_BAR)}`, [166, -163], 'right', 73),
        L(`To the freezer · ${bar(LOW_BAR)}`, [112, -152], 'left', 73),
      ],
    },
    facts: facts({ form: 'cold liquid', temp: deg(BOIL_C), pressure: bar(LOW_BAR), active: 'pressure' }),
  },
  {
    label: 'Soak up the heat', kind: 'Step', title: 'It boils inside the freezer',
    body: [`The cold liquid enters the <b>evaporator</b>, a finned coil behind the back panel of the freezer. At ${deg(BOIL_C)} it is colder than the ${deg(FREEZER_C)} air around it.`,
      'So heat flows from the air into the tube, and the liquid boils into gas. Boiling soaks up a lot of heat. This coil is the only cold-making part of the fridge.'],
    state: {
      stop: 'evap', lit: 'evap', loop: true, flow: true, heat: ['boil'], say: `Freezer coil: boiling at ${deg(BOIL_C)}`,
      labels: [
        L('Freezer coil (evaporator)', [67.5, -597], 'left', 67, -67, 'accent'),
        L(`Cold liquid in · ${deg(BOIL_C)}`, [93, -512], 'left', 29, 53),
        L(`Cold gas out · ${deg(COLD_GAS_C)}`, [96, -656], 'left', 58, -51),
      ],
    },
    facts: facts({ form: 'cold gas', temp: deg(COLD_GAS_C), pressure: bar(LOW_BAR), active: 'temp' }),
  },
  {
    label: 'Share the cold', kind: 'Step', title: 'A fan shares the cold air',
    body: ['A small <b>fan</b> pulls freezer air through the cold coil and blows it back out. Some of it drops through an opening into the fresh-food space.',
      `There it takes heat from the food, warms, and rises back to the coil. Just enough cold air goes down to hold ${deg(FRESH_C)}.`],
    note: { title: 'Simplified', text: 'This is a frost-free fridge. Simpler ones have no fan, only a cold plate in each space.' },
    state: {
      stop: 'whole', lit: 'fan', loop: true, flow: true, air: true, say: 'The fan moves the cold air',
      labels: [
        L('Fan', [61, -648], 'right', 103, -19, 'accent'),
        L('Cold air falls', [92, -330], 'right', 81),
        L('Warmer air returns', [-78, -300], 'left', 77),
      ],
    },
    facts: facts({ form: 'round the loop', temp: RANGE_C, pressure: RANGE_BAR, active: 'fresh' }),
  },
  {
    label: 'Thermostat decides', kind: 'Control', title: 'The thermostat switches it',
    body: [`A <b>thermostat</b> watches the temperature inside. Above ${deg(ON_C)} it switches the compressor on. At ${deg(OFF_C)} it switches it off, and the refrigerant stops moving.`,
      'That is the hum you hear starting and stopping. Each time the door opens, warm air gets in and the next run comes sooner.'],
    state: {
      stop: 'ctl', lit: 'thermo', loop: true, flow: false, wire: true, say: `Thermostat: on above ${deg(ON_C)}, off at ${deg(OFF_C)}`,
      labels: [
        L(`Thermostat · off at ${deg(OFF_C)}`, [-30, -467], 'left', 143, 0, 'accent'),
        L('Control wire', [116, -330], 'right', 80),
        L('Compressor · off', [100, -58], 'right', 95),
      ],
    },
    facts: facts({ form: 'compressor off', temp: 'at rest', pressure: '—', active: 'fresh' }),
  },
  {
    label: 'Heat is only moved', kind: 'Recap', title: 'It moves heat, it makes no cold',
    body: ['Round the loop once more: gas is squeezed hot, sheds heat at the back, turns liquid, loses pressure, and boils in the freezer.',
      `A fridge makes no cold; it moves heat out. In this example, ${WORK} part of electricity moves ${HEAT_MOVED} parts of heat, so ${HEAT_OUT} parts leave at the back.`],
    note: { title: 'The rule', text: 'Heat out = heat from the food + the compressor’s work. So an open fridge door warms the kitchen.' },
    state: {
      stop: 'whole', lit: 'loop', loop: true, flow: true, air: true, heat: ['in', 'out'], say: `Heat in ${HEAT_MOVED} + work ${WORK} = heat out ${HEAT_OUT}`,
      labels: [
        L(`Heat out · ${HEAT_OUT} parts`, [168, -398], 'right', 69, 0, 'accent'),
        L(`Heat in · ${HEAT_MOVED} parts`, [36, -366], 'left', 174),
        L(`Electricity · ${WORK} part`, [100, -58], 'right', 86),
      ],
    },
    facts: facts({ form: 'round the loop', temp: RANGE_C, pressure: RANGE_BAR }),
  },
];

export default {
  id: 'keeping-cold',
  title: 'Keeping Food Cold',
  summary: 'A fridge does not make cold. Watch it carry heat out of the box.',
  createScene: (el) => fridgeScene(el, steps),
  cards: [StepCard, FactsCard('The numbers')],
  steps,
  legend: {
    items: [
      { tone: 'hot', text: 'Hot gas' }, { tone: 'mild', text: 'Warm liquid' },
      { tone: 'cold', text: 'Cold liquid' }, { tone: 'chill', text: 'Cold gas' }, { tone: 'air', text: 'Cold air' }, { swatch: '--heat', text: 'Heat' },
    ],
    note: 'Side view, cut in half. Coils turned side-on; not to scale.',
  },
};
