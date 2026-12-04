const test = require('node:test');
const assert = require('node:assert/strict');
global.Fig = require('../src/anim.js');
const AN = require('../src/anim-data.js');
const D = require('../src/data.js');
const L = require('../src/logic.js');

test('ogni esercizio, allungamento e passo di corsa ha la sua animazione', () => {
  const names = new Set();
  Object.values(D.moves).forEach(l => l.forEach(e => { names.add(e.name); if (e.alt) names.add(e.alt.name); }));
  D.stretchPost.forEach(s => names.add(s.name));
  D.stretchSessions.forEach(s => s.items.forEach(i => names.add(i.name)));
  [D.mobility, D.cardio, D.neck, D.flex].forEach(l => l.forEach(i => names.add(i.name)));
  const ses = L.buildSession(L.defaultState(), D, { type: 'A' });
  ses.steps.filter(s => s.kind === 'run' || s.kind === 'walk').forEach(s => names.add(s.label));
  const missing = [...names].filter(n => !AN.forName(n));
  assert.deepEqual(missing, []);
});

test('tutte le animazioni producono coordinate valide in ogni istante', () => {
  for (const [id, a] of Object.entries(AN.A)) {
    for (let t = 0; t < 12; t += 0.37) {
      const svg = Fig.draw(a, t, { body: '#fff', bg: '#000', ground: '#888', prop: '#666', acc: '#f80' });
      assert.ok(!/NaN|undefined|Infinity/.test(svg), id + ' a ' + t.toFixed(2));
    }
  }
});

test('i piedi vincolati restano fermi durante il movimento', () => {
  const a = AN.A.squat;
  const feet = [0, .5, 1, 1.5, 2].map(t => Fig.side(Fig.poseAt(a, t)).near.A);
  feet.forEach(p => { assert.ok(Math.abs(p[0] - 0) < 0.5 && Math.abs(p[1] - 64) < 0.5, JSON.stringify(p)); });
});
