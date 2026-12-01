// Example presentation. Replace everything here with your own talk.
//
// A deck is a list of sections. A section WITH `createScene` keeps one picture
// on screen for all its slides; each slide's `state` is the whole picture at
// that moment and the stage animates the difference. A section WITHOUT it is
// words only: a title, one big sentence, a short list.
//
// Slide fields:
//   title    the headline (required). Keep it under about 40 characters.
//   text     one sentence. May contain <b>.
//   points   up to three short lines, instead of or after `text`
//   figure   { value, label, unit?, prefix?, decimals? }  the one number this
//            slide is about (money: prefix '$', decimals 2)
//   state    the picture (only in a section with a scene)
//   kind     'title' | 'statement' | 'list' for word-only slides
//   eyebrow  small label above the headline (defaults to the section title)
//   byline   small line under a title slide
//   notes    what you plan to say; shown in the notes sheet (N) and in print
//
// Every number below comes from the four constants, so the picture, the words
// and the big figure cannot disagree.

import { createDiagramScene } from '../engine/diagram.js';

// ---------- The model ----------
const NORMAL = 50;      // orders a minute on an ordinary day
const SPIKE = 500;      // orders a minute during the sale
const SPIKE_MIN = 2;    // how long the spike lasts
const CAPACITY = 80;    // orders a minute one worker can handle

const lost = SPIKE - CAPACITY;                                       // turned away each minute, with no queue
const backlog = (workers) => (SPIKE - CAPACITY * workers) * SPIKE_MIN; // waiting when the spike ends
const drain = (workers) => Math.round(backlog(workers) / (CAPACITY * workers - NORMAL)); // minutes to clear it

// ---------- The cast: one factory per role, so a role looks the same on every slide ----------
const shop = (o = {}) => ({ x: -1, y: 0, title: 'Shop', sub: 'website', tone: 'c', ...o });
const queue = (o = {}) => ({ x: -1, y: 0, title: 'Queue', sub: 'waiting line', tone: 'b', ...o });
const worker = (o = {}) => ({ x: 1, y: 0, title: 'Orders', sub: 'worker', tone: 'a', ...o });
const worker2 = (o = {}) => ({ x: 1, y: -2, title: 'Orders', sub: 'second worker', tone: 'a', ...o }); // beside the queue, never in front of a tagged box
const warehouse = (o = {}) => ({ x: 3, y: 0, title: 'Warehouse', sub: 'packs boxes', tone: 'd', ...o });
const far = { x: -3 }; // where the shop stands once the queue takes its place

export const DECK = {
  title: 'Surviving the Spike',
  sections: [
    {
      title: '',
      slides: [
        {
          kind: 'title', eyebrow: 'A ten-minute talk', title: 'Surviving the Spike',
          text: 'What a queue does when everyone arrives at once.',
          byline: 'Your name · Your team · Date',
          notes: 'Open by asking who has seen a site fall over on a sale day.',
        },
        {
          kind: 'statement', title: `Friday, 9:00. Orders arrive ${SPIKE / NORMAL}× faster than usual.`,
          text: `It lasts ${SPIKE_MIN} minutes. That is enough.`,
          notes: 'Pause here. Let the number land before showing the system.',
        },
      ],
    },
    {
      title: 'The spike',
      createScene: (el, slides) => createDiagramScene(el, slides, {
        label: 'A shop sending orders through a queue to workers and on to a warehouse',
        pad: { x: 46, top: 96, bottom: 44 }, maxZoom: 2.2, // fill the stage: a room reads this from a distance
      }),
      slides: [
        {
          title: 'A normal morning',
          text: 'The shop sends each order straight to the orders worker, which passes it to the warehouse.',
          figure: { value: NORMAL, label: 'orders a minute arrive' },
          state: {
            nodes: { shop: shop(), worker: worker({ cls: 'is-active', tag: `room for ${CAPACITY}`, tagTone: 'accent' }), warehouse: warehouse() },
            links: { direct: { from: 'shop', to: 'worker', flow: true }, out: { from: 'worker', to: 'warehouse', flow: true } },
          },
          notes: `One worker handles ${CAPACITY} a minute. ${NORMAL} arrive. Plenty of room.`,
        },
        {
          title: 'Then the sale starts',
          text: 'Nothing about the system changes. Only the number at the front door does.',
          figure: { value: SPIKE, label: 'orders a minute arrive' },
          state: {
            nodes: { shop: shop({ cls: 'is-active', tag: `${SPIKE / NORMAL}× busier`, tagTone: 'accent' }), worker: worker(), warehouse: warehouse() },
            links: { direct: { from: 'shop', to: 'worker', flow: true }, out: { from: 'worker', to: 'warehouse', flow: true } },
          },
          notes: 'Point at the shop. Same boxes, same arrows.',
        },
        {
          title: 'What breaks',
          text: `The worker still takes ${CAPACITY}. Everything above that is turned away at the door.`,
          figure: { value: lost, label: 'orders a minute lost' },
          state: {
            nodes: { shop: shop(), worker: worker({ cls: 'is-active', tag: `${lost} turned away`, tagTone: 'accent' }), warehouse: warehouse() },
            links: { direct: { from: 'shop', to: 'worker', flow: true }, out: { from: 'worker', to: 'warehouse', flow: true } },
          },
          notes: `${lost} a minute for ${SPIKE_MIN} minutes is ${lost * SPIKE_MIN} lost orders.`,
        },
        {
          title: 'Put a line in front',
          text: 'A queue takes every order at once and hands them on at the pace the worker can manage.',
          figure: { value: 0, label: 'orders lost' },
          state: {
            nodes: { shop: shop(far), queue: queue({ cls: 'is-active', tag: 'holds the line', tagTone: 'accent' }), worker: worker(), warehouse: warehouse() },
            links: { toQueue: { from: 'shop', to: 'queue' }, feed: { from: 'queue', to: 'worker' }, out: { from: 'worker', to: 'warehouse' } },
          },
          notes: 'The shop steps back and the queue takes its place. Nothing else moves.',
        },
        {
          title: 'The same spike again',
          text: `Orders pour in at ${SPIKE}. The worker keeps taking ${CAPACITY}. The rest wait.`,
          figure: { value: backlog(1), label: `orders waiting after ${SPIKE_MIN} minutes` },
          state: {
            nodes: { shop: shop(far), queue: queue({ cls: 'is-active', tag: `${backlog(1)} waiting`, tagTone: 'accent' }), worker: worker(), warehouse: warehouse() },
            links: { toQueue: { from: 'shop', to: 'queue', flow: true }, feed: { from: 'queue', to: 'worker', flow: true }, out: { from: 'worker', to: 'warehouse', flow: true } },
          },
          notes: `(${SPIKE} − ${CAPACITY}) × ${SPIKE_MIN} = ${backlog(1)}. None are lost.`,
        },
        {
          title: 'Then it drains',
          text: `Back at ${NORMAL} a minute, the worker has ${CAPACITY - NORMAL} to spare and eats into the line.`,
          figure: { value: drain(1), label: 'minutes until the line is empty' },
          state: {
            nodes: { shop: shop(far), queue: queue({ cls: 'is-found', tag: 'emptying', tagTone: 'accent' }), worker: worker(), warehouse: warehouse() },
            links: { toQueue: { from: 'shop', to: 'queue', flow: true }, feed: { from: 'queue', to: 'worker', flow: true }, out: { from: 'worker', to: 'warehouse', flow: true } },
          },
          notes: `${backlog(1)} ÷ ${CAPACITY - NORMAL} = ${drain(1)} minutes. Ask: is that wait acceptable?`,
        },
        {
          title: 'Add a second worker',
          text: 'Two workers read from the same line. The queue does not care how many there are.',
          figure: { value: drain(2), label: 'minutes until the line is empty' },
          state: {
            nodes: { shop: shop(far), queue: queue(), worker: worker(), worker2: worker2({ cls: 'is-active', tag: `+${CAPACITY} a minute`, tagTone: 'accent' }), warehouse: warehouse() },
            links: {
              toQueue: { from: 'shop', to: 'queue', flow: true }, feed: { from: 'queue', to: 'worker', flow: true }, out: { from: 'worker', to: 'warehouse', flow: true },
              feed2: { from: 'queue', to: 'worker2', flow: true }, out2: { from: 'worker2', to: 'warehouse', flow: true },
            },
          },
          notes: `Backlog falls to ${backlog(2)} and clears in about ${drain(2)} minutes. This is the argument for scaling workers, not the shop.`,
        },
      ],
    },
    {
      title: 'Take away',
      slides: [
        { kind: 'statement', title: 'Nothing is lost. Some of it is late.', text: 'That is the whole trade a queue makes.', notes: 'Say it slowly. This is the sentence to remember.' },
        {
          kind: 'list', title: 'Three things to keep',
          points: [
            'A queue turns a spike you cannot serve into a wait you can.',
            `The line clears only if workers are faster than arrivals: here ${CAPACITY} against ${NORMAL}.`,
            'Add workers behind the queue. The front door never needs to know.',
          ],
          notes: 'Leave this up for questions.',
        },
      ],
    },
  ],
};
