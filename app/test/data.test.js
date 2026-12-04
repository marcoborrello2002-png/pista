const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../src/data.js');
const L = require('../src/logic.js');

test('ogni movimento ha una scala di almeno 6 livelli completi', () => {
  for (const m of L.MOVES) {
    const ladder = D.moves[m];
    assert.ok(Array.isArray(ladder) && ladder.length >= 6, m);
    ladder.forEach((ex, i) => {
      assert.ok(ex.name && ex.cue && ex.target, `${m}[${i}]`);
      assert.ok(ex.reps > 0 || ex.secs > 0, `${m}[${i}] reps/secs`);
      if (ex.needsEquip) assert.ok(ex.alt && ex.alt.name && ex.alt.cue, `${m}[${i}] alt`);
    });
  }
});

test('stretching e respirazioni ben formati', () => {
  assert.ok(D.stretchPost.length >= 5);
  D.stretchPost.forEach(s => assert.ok(s.name && s.secs > 0 && s.cue));
  assert.ok(D.stretchSessions.length >= 3);
  D.stretchSessions.forEach(s => {
    assert.ok(s.id && s.title && s.items.length >= 4);
    s.items.forEach(i => assert.ok(i.name && i.secs > 0 && i.cue));
  });
  assert.ok(D.breaths.length >= 5);
  D.breaths.forEach(b => {
    assert.ok(b.id && b.title && b.desc && b.cycles > 0 && b.pattern.length > 0);
    b.pattern.forEach(p => assert.ok(['in', 'hold', 'out'].includes(p.phase) && p.secs > 0));
  });
});

test('una seduta reale si costruisce a ogni livello', () => {
  const s = L.defaultState();
  for (let lv = 0; lv < 9; lv++) {
    L.MOVES.forEach(m => { s.moves[m].level = lv; });
    const ses = L.buildSession(s, D, { equip: false });
    assert.ok(ses.steps.every(x => x.label));
  }
});

test('cervicale ed elasticità: ogni slot punta a un esercizio esistente', () => {
  for (const g of D.goals.filter(x => x.id === 'cervicale' || x.id === 'elasticita'))
    g.slots.forEach(sl => assert.ok((sl.neck ? D.neck : D.flex).some(x => x.id === (sl.neck || sl.flex)), g.id + ' ' + JSON.stringify(sl)));
  const L = require('../src/logic.js');
  const w = L.libraryWorkout('elasticita', 10, L.defaultState(), D, {});
  assert.equal(w.steps[0].label, w.steps[1].label, 'ogni allungamento ripetuto 2 volte');
});
