const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');

const runs = b => b.blocks.filter(x => x.kind === 'run');
const walks = b => b.blocks.filter(x => x.kind === 'walk');

test('c25kRun: settimana 1 = 8 corse da 60s con camminate da 90s', () => {
  const r = L.c25kRun(0);
  assert.equal(r.week, 1); assert.equal(r.run, 1);
  assert.equal(runs(r).length, 8);
  assert.ok(runs(r).every(x => x.secs === 60));
  assert.equal(walks(r).length, 7);
  assert.ok(walks(r).every(x => x.secs === 90));
});

test('c25kRun: W5R3 = 20 minuti continui, W9R3 = 30, poi fase oltre', () => {
  assert.deepEqual(L.c25kRun(14).blocks, [{ kind: 'run', secs: 1200 }]);
  assert.equal(L.c25kRun(14).week, 5);
  assert.deepEqual(L.c25kRun(26).blocks, [{ kind: 'run', secs: 1800 }]);
  const o = L.c25kRun(27);
  assert.equal(o.week, 10);
  assert.ok(o.blocks.length > 0);
  const total = o2 => o2.blocks.reduce((s, x) => s + x.secs, 0);
  assert.ok(total(L.c25kRun(200)) <= 2700, 'mai oltre 45 minuti');
});

test('applyFeedback: progressione e regressione', () => {
  const max = { gambe: 5 };
  const s0 = L.defaultState();
  const a = L.applyFeedback(s0, { gambe: 'facile' }, max);
  assert.equal(a.moves.gambe.level, 1);
  assert.equal(s0.moves.gambe.level, 0, 'immutabile');
  const b = L.applyFeedback(L.applyFeedback(s0, { gambe: 'giusto' }, max), { gambe: 'giusto' }, max);
  assert.equal(b.moves.gambe.level, 1);
  const at2 = { ...s0, moves: { ...s0.moves, gambe: { level: 2, score: 1, lastTroppo: false } } };
  const c = L.applyFeedback(L.applyFeedback(at2, { gambe: 'troppo' }, max), { gambe: 'troppo' }, max);
  assert.equal(c.moves.gambe.level, 1);
  const atMax = { ...s0, moves: { ...s0.moves, gambe: { level: 4, score: 0, lastTroppo: false } } };
  assert.equal(L.applyFeedback(atMax, { gambe: 'facile' }, max).moves.gambe.level, 4);
  const z = L.applyFeedback(L.applyFeedback(s0, { gambe: 'troppo' }, max), { gambe: 'troppo' }, max);
  assert.equal(z.moves.gambe.level, 0);
});

test('catchUp: avanza nei passi a tempo e si ferma a quelli a ripetizioni', () => {
  const steps = [{ kind: 'run', secs: 60 }, { kind: 'walk', secs: 90 }, { kind: 'exercise', reps: 10 }];
  assert.deepEqual(L.catchUp(steps, 0, 30, 100), { idx: 1, remaining: 20 });
  assert.deepEqual(L.catchUp(steps, 0, 30, 1000), { idx: 2, remaining: null });
  assert.deepEqual(L.catchUp(steps, 0, 30, 10), { idx: 0, remaining: 20 });
});

test('weekMinutes / weekSessions: solo da lunedì della settimana corrente', () => {
  const now = new Date(2026, 11, 4, 18, 0); // venerdì 4/12/2026
  const log = [
    { t: 'seduta', d: '2026-11-30', min: 30 }, // lunedì
    { t: 'cammino', d: '2026-12-03', min: 20 },
    { t: 'seduta', d: '2026-11-29', min: 40 }, // domenica precedente
  ];
  assert.equal(L.weekMinutes(log, now), 50);
  assert.equal(L.weekSessions(log, now), 1);
  assert.equal(L.localDate(new Date(2026, 0, 5, 23, 30)), '2026-01-05');
});

const DATA = {
  moves: {
    gambe: [{ name: 'Squat', target: '10', reps: 10, cue: 'c' }],
    spinta: [{ name: 'Muro', target: '10', reps: 10, cue: 'c' }],
    glutei: [{ name: 'Ponte', target: '10', reps: 10, cue: 'c' }],
    core: [{ name: 'Plank', target: '20"', secs: 20, cue: 'c' }],
    schiena: [{ name: 'Rematore sbarra', target: '8', reps: 8, cue: 'c', needsEquip: true, alt: { name: 'Superman', cue: 'c2' } }],
  },
  stretchPost: [{ name: 'Polpacci', secs: 30, cue: 'c' }],
};

test('buildSession: struttura, alternative senza attrezzi, giri', () => {
  const s = L.buildSession(L.defaultState(), DATA, { equip: false });
  assert.equal(s.steps[0].kind, 'walk');
  assert.equal(s.steps[0].secs, 300);
  const ex = s.steps.filter(x => x.kind === 'exercise');
  assert.equal(ex.length, 10, '5 movimenti x 2 giri');
  assert.ok(!ex.some(x => x.label === 'Rematore sbarra'));
  assert.ok(ex.some(x => x.label === 'Superman'));
  assert.equal(s.steps.at(-1).kind, 'stretch');
  const withEq = L.buildSession(L.defaultState(), DATA, { equip: true });
  assert.ok(withEq.steps.some(x => x.label === 'Rematore sbarra'));
  const later = L.buildSession({ ...L.defaultState(), sessionsDone: 8 }, DATA, { equip: false });
  assert.equal(later.steps.filter(x => x.kind === 'exercise').length, 15);
});

test('completeSession e addWalk aggiornano stato e registro', () => {
  const now = new Date(2026, 11, 4);
  const s = L.completeSession(L.defaultState(), 32, now);
  assert.equal(s.runIdx, 1); assert.equal(s.sessionsDone, 1); assert.equal(s.active, null);
  assert.deepEqual(s.log.at(-1), { t: 'seduta', d: '2026-12-04', min: 32 });
  const w = L.addWalk(s, 20, now);
  assert.equal(L.weekMinutes(w.log, now), 52);
});
