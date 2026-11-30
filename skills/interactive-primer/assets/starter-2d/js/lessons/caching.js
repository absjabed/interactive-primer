// Example lesson with NO scene code: every step declares its whole diagram and
// the diagram engine diffs by id. Copy this file for node-and-link subjects.
//
// Every number the learner sees (tags, body text, facts) is derived from the
// small model below, so the picture, the words and the table cannot disagree.

import { createDiagramScene } from '../engine/diagram.js';
import { StepCard, FactsCard } from '../cards.js';

// ---------- The model ----------
const REQUESTS = 100;
const HIT_RATE = 0.9;
const DB_MS = 40;
const CACHE_MS = 3;
const hits = Math.round(REQUESTS * HIT_RATE);
const misses = REQUESTS - hits;
const pct = `${Math.round(HIT_RATE * 100)}%`;

// ---------- The cast: one factory per role, so a role looks the same in every step ----------
const users = (o = {}) => ({ x: -2, y: 0, title: 'Users', sub: '', tone: 'c', ...o });
const app = (o = {}) => ({ x: 0, y: 0, title: 'App', sub: 'server', tone: 'a', ...o });
const db = (o = {}) => ({ x: 2, y: 0, title: 'Database', sub: 'slow, safe', tone: 'd', ...o });
const cache = (o = {}) => ({ x: 0, y: -2, title: 'Cache', sub: 'in memory', tone: 'b', ...o });

const facts = (dbReads, fromMemory, ms, active) => ({
  rows: [
    { label: 'Database reads', detail: `per ${REQUESTS} requests`, value: dbReads, active: active === 'db' },
    { label: 'Served from memory', value: fromMemory, active: active === 'cache' },
    { label: 'Typical response', value: `${ms} ms`, active: active === 'time' },
  ],
  note: 'Example figures; yours depend on how often the same thing is asked for.',
});

const steps = [
  {
    label: 'Every read hits the database', kind: 'Problem',
    body: ['Each request asks the app, and the app asks the database.',
      `Most of those questions are the same ones, asked again and again. Each takes about ${DB_MS} ms.`],
    state: {
      nodes: { users: users(), app: app(), db: db({ cls: 'is-active', tag: `${REQUESTS} reads`, tagTone: 'accent' }) },
      links: { in: { from: 'users', to: 'app', flow: true }, read: { from: 'app', to: 'db', flow: true } },
    },
    facts: facts(REQUESTS, 0, DB_MS, 'db'),
  },
  {
    label: 'Add a cache', kind: 'Solution',
    body: ['Put a small, fast store beside the app. It remembers recent answers in memory.'],
    note: { title: 'Key idea', text: 'A cache trades a little memory for a lot of repeated work.' },
    state: {
      nodes: { users: users(), app: app(), db: db(), cache: cache({ cls: 'is-active', tag: 'empty', tagTone: 'accent' }) },
      links: { in: { from: 'users', to: 'app' }, read: { from: 'app', to: 'db' }, look: { from: 'app', to: 'cache', dashed: true } },
    },
    facts: facts(REQUESTS, 0, DB_MS),
  },
  {
    label: 'First time: a miss', kind: 'Step',
    body: ['The app looks in the cache first. Nothing there yet, so it reads the database as before, then leaves a copy in the cache.'],
    state: {
      nodes: { users: users(), app: app({ cls: 'is-active', tag: 'miss', tagTone: 'accent' }), db: db(), cache: cache() },
      links: { in: { from: 'users', to: 'app', flow: true }, read: { from: 'app', to: 'db', flow: true }, look: { from: 'app', to: 'cache', flow: true } },
    },
    facts: facts(REQUESTS, 0, DB_MS, 'db'),
  },
  {
    label: 'After that: hits', kind: 'Result',
    body: [`Now ${hits} of every ${REQUESTS} answers are already in the cache and come back in about ${CACHE_MS} ms.`,
      `Only the ${misses} misses travel on to the database.`],
    state: {
      nodes: { users: users(), app: app(), db: db(), cache: cache({ cls: 'is-found', tag: `${pct} hits`, tagTone: 'accent' }) },
      links: { in: { from: 'users', to: 'app', flow: true }, read: { from: 'app', to: 'db', dashed: true }, look: { from: 'app', to: 'cache', flow: true } },
    },
    facts: facts(misses, hits, CACHE_MS, 'cache'),
  },
  {
    label: 'The catch', kind: 'Trade-off',
    body: ['A remembered answer can be out of date. When the data changes, the cached copy has to be dropped or given a short life.'],
    note: { title: 'Watch out', text: 'Decide how stale an answer may be before you add a cache.' },
    state: {
      nodes: { users: users(), app: app(), db: db({ cls: 'is-active', tag: 'changed', tagTone: 'accent' }), cache: cache({ cls: 'is-out', tag: 'stale', tagTone: 'quiet' }) },
      links: { in: { from: 'users', to: 'app' }, read: { from: 'app', to: 'db', flow: true }, look: { from: 'app', to: 'cache', dashed: true, cls: 'is-out' } },
    },
    facts: facts(misses, hits, CACHE_MS),
  },
];

export default {
  id: 'caching',
  title: 'Caching',
  summary: 'Remember answers you have already worked out.',
  createScene: (el) => createDiagramScene(el, steps, { label: 'Diagram of users, an app server, a database and a cache' }),
  cards: [StepCard, FactsCard('Where reads go')],
  steps,
};
