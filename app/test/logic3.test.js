const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');
const D = require('../src/data.js');

const now = new Date(2026, 11, 10, 18, 0); // giovedì 10/12/2026
const exCount = ses => ses.steps.filter(x => x.kind === 'exercise').length;

test('energia: stanco toglie un giro, carico ne aggiunge uno, la corsa non cambia', () => {
  const s = L.defaultState();
  const n = L.buildSession(s, D, { type: 'A' });
  const st = L.buildSession(s, D, { type: 'A', energy: 'stanco' });
  const ca = L.buildSession(s, D, { type: 'A', energy: 'carico' });
  assert.equal(n.rounds, 3); assert.equal(st.rounds, 2); assert.equal(ca.rounds, 4);
  assert.equal(exCount(st), 6); assert.equal(exCount(ca), 12);
  const runs = x => x.steps.filter(y => y.kind === 'run').map(y => y.secs).join();
  assert.equal(runs(st), runs(n)); assert.equal(runs(ca), runs(n));
  const c = L.buildSession(s, D, { type: 'C', energy: 'stanco' });
  assert.equal(c.rounds, 1, 'mai sotto un giro');
});

test('peso: un valore al giorno, tendenza e obiettivo 5%', () => {
  let s = L.defaultState();
  s = L.addWeight(s, 100, new Date(2026, 10, 1));
  s = L.addWeight(s, 99.4, new Date(2026, 10, 8));
  s = L.addWeight(s, 99.0, new Date(2026, 10, 8)); // stesso giorno: sostituisce
  s = L.addWeight(s, 98.2, new Date(2026, 10, 15));
  assert.equal(s.weights.length, 3);
  const t = L.weightTrend(s.weights);
  assert.equal(t.start, 100); assert.equal(t.target, 95); assert.equal(t.last, 98.2);
  assert.ok(t.trend < 99.5 && t.trend > 98, 'tendenza smussata ' + t.trend);
  assert.ok(t.lostPct > 0.5 && t.lostPct < 2, 'persi ' + t.lostPct);
  assert.ok(t.toTargetPct > 0 && t.toTargetPct < 100);
  assert.equal(L.weightTrend([]), null);
  assert.equal(L.addWeight(s, 'abc', now).weights.length, 3, 'valore non valido ignorato');
  assert.equal(L.addWeight(s, 20, now).weights.length, 3, 'fuori range ignorato');
});

test('passi: legge il testo del Comando Rapido in vari formati', () => {
  const t1 = 'PISTA\n2026-12-08;8421;6,2\n2026-12-09;10234;7.4\n';
  assert.deepEqual(L.parseHealth(t1, now), [
    { d: '2026-12-08', steps: 8421, km: 6.2 }, { d: '2026-12-09', steps: 10234, km: 7.4 }]);
  const t2 = '09/12/2026 5.300 passi\n10/12/2026 2.150 passi';
  assert.deepEqual(L.parseHealth(t2, now).map(x => [x.d, x.steps]), [['2026-12-09', 5300], ['2026-12-10', 2150]]);
  assert.deepEqual(L.parseHealth('7432', now), [{ d: '2026-12-10', steps: 7432, km: null }], 'solo numero = oggi');
  assert.deepEqual(L.parseHealth('ciao', now), []);
  let s = L.mergeSteps(L.defaultState(), L.parseHealth(t1, now));
  s = L.mergeSteps(s, [{ d: '2026-12-09', steps: 11000, km: 8 }]);
  assert.equal(s.steps['2026-12-09'].steps, 11000, 'il dato nuovo sostituisce');
  const wk = L.stepsWeek(s, now);
  assert.equal(wk.length, 7); assert.equal(wk.at(-1).d, '2026-12-10');
  assert.equal(wk.find(x => x.d === '2026-12-08').steps, 8421);
});

test('forma: indice 0-100 e test compilato in automatico', () => {
  const s0 = L.defaultState();
  const f0 = L.formaScore(s0, D, now);
  assert.ok(f0.score >= 0 && f0.score < 20, 'da zero ' + f0.score);
  const s1 = { ...s0, runIdx: 20, moves: Object.fromEntries(L.MOVES.map(m => [m, { level: 4, score: 0, lastTroppo: false }])),
    log: [{ t: 'seduta', d: '2026-12-08', min: 45, runMax: 1500 }, { t: 'cammino', d: '2026-12-09', min: 60 }, { t: 'stretch', d: '2026-12-09', min: 0, dur: 10 }] };
  const f1 = L.formaScore(s1, D, now);
  assert.ok(f1.score > f0.score + 30, 'migliora ' + f1.score);
  const t = L.autoTest(s1, D, now);
  assert.equal(t.runMax, 1500);
  assert.equal(t.push, D.moves.spinta[4].name);
  assert.ok(t.stretch4w >= 1);
  const s2 = L.recordForma(L.recordForma(s1, D, now), D, now);
  assert.equal(s2.forma.length, 1, 'una voce per settimana');
});

test('riepilogo della settimana scorsa', () => {
  const s = { ...L.defaultState(),
    log: [{ t: 'seduta', d: '2026-12-01', min: 40 }, { t: 'cammino', d: '2026-12-03', min: 30 }, { t: 'stretch', d: '2026-12-04', min: 0, dur: 10 },
      { t: 'seduta', d: '2026-12-09', min: 40 }],
    weights: [{ d: '2026-11-30', kg: 100 }, { d: '2026-12-06', kg: 99.2 }],
    steps: { '2026-12-01': { steps: 8000 }, '2026-12-02': { steps: 6000 } } };
  const r = L.weekRecap(s, now);
  assert.equal(r.from, '2026-11-30'); assert.equal(r.to, '2026-12-06');
  assert.equal(r.minutes, 70); assert.equal(r.sessions, 1); assert.equal(r.stretch, 1);
  assert.equal(r.stepsAvg, 7000);
  assert.equal(r.weightDelta, -0.8);
  assert.equal(L.weekRecap(L.defaultState(), now), null, 'niente attività, niente riepilogo');
});

test('completeSession registra la corsa più lunga fatta', () => {
  const s = L.completeSession(L.defaultState(), 30, now, { type: 'corsa', moves: [], runMax: 480 });
  assert.equal(s.log.at(-1).runMax, 480);
});

test('passi: numeri con migliaia e decimali all\'italiana', () => {
  const r = L.parseHealth('2026-12-08;12.345,0\n2026-12-09;8421,0\n2026-12-10;9,876.5', now);
  assert.deepEqual(r.map(x => x.steps), [12345, 8421, 9877]);
});

test('passi: date nei formati predefiniti di Comandi (breve e medio)', () => {
  const r = L.parseHealth('04/12/26;8421\n3 dic 2026;7000\n2 dicembre 2026;6000', now);
  assert.deepEqual(r.map(x => [x.d, x.steps]), [['2026-12-04', 8421], ['2026-12-03', 7000], ['2026-12-02', 6000]]);
});

test('passi: formato reale del Comando Rapido con data breve e ora', () => {
  const txt = '27/11/26, 12:00; 6150\n28/11/26, 12:00; 7621\n04/12/26, 12:00; 4474';
  assert.deepEqual(L.parseHealth(txt, now), [
    { d: '2026-11-27', steps: 6150, km: null }, { d: '2026-11-28', steps: 7621, km: null }, { d: '2026-12-04', steps: 4474, km: null }]);
});
