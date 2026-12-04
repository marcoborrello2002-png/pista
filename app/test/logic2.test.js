const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');
const D = require('../src/data.js');

const now = new Date(2026, 11, 10, 18, 0); // giovedì 10/12/2026
const sed = (d, type, moves) => ({ t: 'seduta', d, min: 30, type, moves });

test('recommend: da zero propone A, poi rotazione A → B → C', () => {
  let s = L.defaultState();
  assert.equal(L.recommend(s, now).type, 'A');
  s = { ...s, log: [sed('2026-12-01', 'A', ['gambe', 'glutei', 'core'])] };
  assert.equal(L.recommend(s, now).type, 'B');
  s = { ...s, log: [...s.log, sed('2026-12-03', 'B', ['spinta', 'schiena', 'core'])] };
  assert.equal(L.recommend(s, now).type, 'C');
  s = { ...s, log: [...s.log, sed('2026-12-05', 'C', L.MOVES)] };
  assert.equal(L.recommend(s, now).type, 'A');
});

test('recommend: tiene conto di una scelta fuori turno e della libreria', () => {
  const s = { ...L.defaultState(), log: [
    sed('2026-12-01', 'A', ['gambe', 'glutei', 'core']),
    sed('2026-12-03', 'C', L.MOVES),
    { t: 'libreria', d: '2026-12-08', min: 0, moves: ['spinta', 'schiena'] },
  ] };
  const r = L.recommend(s, now);
  assert.equal(r.type, 'A', 'gambe allenate 2/12 via C, spinta 8/12 via libreria');
  assert.match(r.reason, /giorni fa/);
});

test('recommend: suggerisce riposo attivo se ieri c\'è stata una seduta', () => {
  const s = { ...L.defaultState(), log: [sed('2026-12-09', 'A', ['gambe', 'glutei', 'core'])] };
  assert.ok(L.recommend(s, now).restHint);
  const s2 = { ...L.defaultState(), log: [sed('2026-12-07', 'A', ['gambe', 'glutei', 'core'])] };
  assert.ok(!L.recommend(s2, now).restHint);
});

test('buildSession per tipo: movimenti giusti, corsa solo dove serve', () => {
  const st = L.defaultState();
  const mv = ses => [...new Set(ses.steps.filter(x => x.kind === 'exercise').map(x => x.move))].sort();
  const A = L.buildSession(st, D, { type: 'A' }); assert.deepEqual(mv(A), ['core', 'gambe', 'glutei']);
  assert.ok(A.steps.some(x => x.kind === 'run'));
  const B = L.buildSession(st, D, { type: 'B' }); assert.deepEqual(mv(B), ['core', 'schiena', 'spinta']);
  const C = L.buildSession(st, D, { type: 'C' }); assert.deepEqual(mv(C), [...L.MOVES].sort());
  const run = L.buildSession(st, D, { type: 'corsa' });
  assert.equal(run.steps.filter(x => x.kind === 'exercise').length, 0);
  const circ = L.buildSession(st, D, { type: 'circuito', circuitOf: 'B' });
  assert.ok(!circ.steps.some(x => x.kind === 'run'));
  assert.deepEqual(mv(circ), ['core', 'schiena', 'spinta']);
  assert.deepEqual(L.sessionMoves(circ), ['spinta', 'schiena', 'core']);
});

test('completeSession: la corsa avanza solo se fatta, i giri solo col circuito', () => {
  const s0 = L.defaultState();
  const a = L.completeSession(s0, 30, now, { type: 'corsa', moves: [] });
  assert.equal(a.runIdx, 1); assert.equal(a.sessionsDone, 0);
  const b = L.completeSession(s0, 0, now, { type: 'circuito', moves: ['gambe'] });
  assert.equal(b.runIdx, 0); assert.equal(b.sessionsDone, 1);
  assert.deepEqual(b.log.at(-1).moves, ['gambe']);
  const c = L.completeSession(s0, 40, now, { type: 'A', moves: ['gambe'] });
  assert.equal(c.runIdx, 1); assert.equal(c.sessionsDone, 1); assert.equal(c.log.at(-1).type, 'A');
});

test('libraryWorkout: ogni obiettivo e durata rispetta i minuti (±25%)', () => {
  const st = L.defaultState();
  for (const g of D.goals) for (const mins of [10, 15, 20]) {
    const w = L.libraryWorkout(g.id, mins, st, D, { equip: false });
    const est = L.estSecs(w.steps);
    assert.ok(est >= mins * 60 * 0.75 && est <= mins * 60 * 1.25, `${g.id} ${mins}': ${est}s`);
    assert.ok(w.steps.every(x => x.label), g.id);
    assert.ok(!w.steps.some(x => x.needsEquip), g.id);
  }
});

test('libraryWorkout: usa i livelli dell\'utente', () => {
  const st = L.defaultState(); st.moves.spinta.level = 3;
  const w = L.libraryWorkout('alta', 15, st, D, {});
  assert.ok(w.steps.some(x => x.label === D.moves.spinta[3].name));
});

test('corsa adattiva: troppo = ripeti, facile due volte = salta avanti', () => {
  const s0 = L.defaultState();
  const t = L.completeSession(s0, 30, now, { type: 'corsa', moves: [], runFb: 'troppo' });
  assert.equal(t.runIdx, 0, 'ripete la stessa uscita');
  const g = L.completeSession(s0, 30, now, { type: 'corsa', moves: [], runFb: 'giusto' });
  assert.equal(g.runIdx, 1);
  const f1 = L.completeSession(s0, 30, now, { type: 'corsa', moves: [], runFb: 'facile' });
  assert.equal(f1.runIdx, 1); assert.equal(f1.runEasy, 1);
  const f2 = L.completeSession(f1, 30, now, { type: 'A', moves: [], runFb: 'facile' });
  assert.equal(f2.runIdx, 3, 'salta un\'uscita'); assert.equal(f2.runEasy, 0);
  const mix = L.completeSession(f1, 30, now, { type: 'corsa', moves: [], runFb: 'giusto' });
  assert.equal(mix.runEasy, 0);
  const circ = L.completeSession(s0, 0, now, { type: 'circuito', moves: [], runFb: 'troppo' });
  assert.equal(circ.runIdx, 0, 'niente corsa, niente cambi');
});
