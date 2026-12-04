// Logica pura dell'app: nessun accesso a DOM o storage.
(function (root) {
  const MOVES = ['gambe', 'spinta', 'glutei', 'core', 'schiena'];
  const r = s => ({ kind: 'run', secs: s });
  const w = s => ({ kind: 'walk', secs: s });

  function alternate(runSecs, walkSecs, times) {
    const out = [];
    for (let i = 0; i < times; i++) { if (i) out.push(w(walkSecs)); out.push(r(runSecs)); }
    return out;
  }
  // NHS Couch to 5K: 9 settimane x 3 uscite (blocchi tra riscaldamento e defaticamento)
  const W3 = [r(90), w(90), r(180), w(180), r(90), w(90), r(180)];
  const W4 = [r(180), w(90), r(300), w(150), r(180), w(90), r(300)];
  const C25K = [
    ...Array(3).fill(alternate(60, 90, 8)),
    ...Array(3).fill(alternate(90, 120, 6)),
    W3, W3, W3, W4, W4, W4,
    [r(300), w(180), r(300), w(180), r(300)], [r(480), w(300), r(480)], [r(1200)],
    [r(300), w(180), r(480), w(180), r(300)], [r(600), w(180), r(600)], [r(1500)],
    [r(1500)], [r(1500)], [r(1500)],
    [r(1680)], [r(1680)], [r(1680)],
    [r(1800)], [r(1800)], [r(1800)],
  ];
  const C25K_LEN = C25K.length; // 27

  function c25kRun(i) {
    if (i < C25K_LEN) {
      return { week: Math.floor(i / 3) + 1, run: (i % 3) + 1, blocks: C25K[i].map(b => ({ ...b })) };
    }
    // Fase "oltre": uscite pari = corsa continua +1' ogni volta fino a 45', dispari = fartlek
    const k = i - C25K_LEN;
    const week = 10 + Math.floor(k / 2), run = (k % 2) + 1;
    if (k % 2 === 0) {
      return { week, run, kind: 'continua', blocks: [r(Math.min(1800 + 60 * (k / 2 + 1), 2700))] };
    }
    const reps = Math.min(6 + Math.floor(k / 8), 10);
    const blocks = [{ kind: 'run', secs: 300, pace: 'lento' }];
    for (let j = 0; j < reps; j++) {
      blocks.push({ kind: 'run', secs: 60, pace: 'svelto' }, { kind: 'run', secs: 120, pace: 'lento' });
    }
    blocks.push({ kind: 'run', secs: 300, pace: 'lento' });
    return { week, run, kind: 'fartlek', blocks };
  }

  function defaultState() {
    const moves = {};
    MOVES.forEach(m => { moves[m] = { level: 0, score: 0, lastTroppo: false }; });
    return { v: 1, runIdx: 0, moves, sessionsDone: 0, log: [], active: null };
  }

  function applyFeedback(state, fb, maxLevels) {
    const moves = { ...state.moves };
    for (const m of Object.keys(fb)) {
      const cur = { ...(moves[m] || { level: 0, score: 0, lastTroppo: false }) };
      const top = Math.max(0, (maxLevels[m] || 1) - 1);
      if (fb[m] === 'troppo') {
        cur.score = 0;
        if (cur.lastTroppo) { cur.level = Math.max(0, cur.level - 1); cur.lastTroppo = false; }
        else cur.lastTroppo = true;
      } else {
        cur.score += fb[m] === 'facile' ? 2 : 1;
        cur.lastTroppo = false;
        if (cur.score >= 2) { cur.level = Math.min(top, cur.level + 1); cur.score = 0; }
      }
      moves[m] = cur;
    }
    return { ...state, moves };
  }

  function exerciseStep(move, ex, level, equip) {
    const use = ex.needsEquip && !equip ? { ...ex, ...ex.alt, needsEquip: false } : ex;
    const st = { kind: 'exercise', label: use.name, target: use.target, move, level, note: use.cue };
    if (use.secs) st.secs = use.secs; else st.reps = use.reps;
    return st;
  }

  const TYPES = {
    A: { title: 'Seduta A · gambe e glutei', moves: ['gambe', 'glutei', 'core'] },
    B: { title: 'Seduta B · parte alta', moves: ['spinta', 'schiena', 'core'] },
    C: { title: 'Seduta C · tutto il corpo', moves: MOVES },
  };
  const runLabelOf = run => run.week <= 9 ? `Corsa: settimana ${run.week}, uscita ${run.run} di 3`
    : run.kind === 'fartlek' ? 'Corsa: fartlek (cambi di ritmo)' : 'Corsa: continua';

  function runSteps(state) {
    const run = c25kRun(state.runIdx);
    const steps = [{ kind: 'walk', secs: 300, label: 'Camminata veloce di riscaldamento' }];
    run.blocks.forEach(b => steps.push({
      kind: b.kind, secs: b.secs,
      label: b.kind === 'walk' ? 'Cammina' : b.pace === 'svelto' ? 'Corri svelto' : b.pace === 'lento' ? 'Corsa tranquilla' : 'Corri',
    }));
    steps.push({ kind: 'walk', secs: 300, label: 'Defaticamento: cammina' });
    return { run, steps };
  }
  function circuitSteps(state, data, moves, rounds, equip) {
    const steps = [];
    for (let g = 0; g < rounds; g++) {
      moves.forEach((m, j) => {
        const ladder = data.moves[m];
        const level = Math.min(state.moves[m].level, ladder.length - 1);
        const st = exerciseStep(m, ladder[level], level, equip);
        st.round = g + 1; st.rounds = rounds;
        steps.push(st);
        const last = g === rounds - 1 && j === moves.length - 1;
        if (!last) steps.push({ kind: 'rest', secs: j === moves.length - 1 ? 60 : 40, label: 'Recupero' });
      });
    }
    return steps;
  }

  // opts.type: 'A' | 'B' | 'C' | 'corsa' | 'circuito' (con opts.circuitOf); senza type = seduta completa v1
  function buildSession(state, data, opts) {
    opts = opts || {};
    const equip = !!opts.equip, type = opts.type;
    const { run, steps: rs } = runSteps(state);
    const early = state.sessionsDone < 8;
    let steps = [], moves, rounds, title;
    if (!type) { moves = MOVES; rounds = early ? 2 : 3; title = 'Seduta ' + (state.sessionsDone + 1); }
    else if (type === 'corsa') { moves = []; rounds = 0; title = 'Solo corsa'; }
    else {
      const t = TYPES[type === 'circuito' ? (opts.circuitOf || 'C') : type];
      moves = t.moves;
      rounds = t.moves.length === MOVES.length ? (early ? 1 : 2) : (early ? 3 : 4);
      title = type === 'circuito' ? 'Solo circuito · ' + t.title.split('· ')[1] : t.title;
    }
    if (opts.energy === 'stanco') rounds = Math.max(1, rounds - 1);
    else if (opts.energy === 'carico' && rounds) rounds += 1;
    if (type !== 'circuito') steps = steps.concat(rs);
    else steps.push(...data.mobility.slice(0, 3).map(mobStep));
    steps = steps.concat(circuitSteps(state, data, moves, rounds, equip));
    if (moves.length === MOVES.length && type && data.mobility) steps.push(...data.mobility.slice(3, 6).map(mobStep));
    data.stretchPost.forEach(s => steps.push({ kind: 'stretch', secs: s.secs, label: s.name, note: s.cue }));
    return {
      id: 'S' + (state.sessionsDone + 1), type: type || 'full', title,
      runLabel: type === 'circuito' ? 'Senza corsa' : runLabelOf(run),
      rounds, moves, equip, steps,
    };
  }
  const mobStep = i => ({ kind: 'stretch', secs: i.secs, label: i.name, note: i.cue });
  function sessionMoves(ses) {
    const out = [];
    ses.steps.forEach(s => { if (s.kind === 'exercise' && s.move && !out.includes(s.move)) out.push(s.move); });
    return out;
  }
  const estSecs = steps => steps.reduce((a, s) => a + (s.secs || 45), 0);

  // ---- consiglio ----
  const parseD = d => { const [y, m, g] = d.split('-').map(Number); return new Date(y, m - 1, g); };
  const daysBetween = (d, now) => Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - parseD(d)) / 864e5);
  function lastTrained(log, moves) {
    let last = null;
    (log || []).forEach(e => { if ((e.moves || []).some(m => moves.includes(m)) && (!last || e.d > last)) last = e.d; });
    return last;
  }
  function recommend(state, now) {
    const log = state.log || [];
    const lastC = log.filter(e => e.t === 'seduta' && e.type === 'C').reduce((a, e) => (!a || e.d > a ? e.d : a), null);
    const cand = [
      { type: 'A', last: lastTrained(log, ['gambe', 'glutei']), what: 'Gambe e glutei' },
      { type: 'B', last: lastTrained(log, ['spinta', 'schiena']), what: 'Parte alta' },
      { type: 'C', last: lastC, what: 'La seduta completa' },
    ];
    cand.sort((x, y) => (x.last || '') < (y.last || '') ? -1 : (x.last || '') > (y.last || '') ? 1 : 0);
    const pick = cand[0];
    const ago = pick.last ? daysBetween(pick.last, now) : null;
    const reason = ago === null ? `${pick.what}: non ancora fatta`
      : `${pick.what}: ultima volta ${ago === 0 ? 'oggi' : ago === 1 ? 'ieri' : ago + ' giorni fa'}`;
    const recent = log.some(e => e.t === 'seduta' && daysBetween(e.d, now) <= 1 && daysBetween(e.d, now) >= 0);
    return { type: pick.type, reason, restHint: recent };
  }

  // ---- libreria ----
  function libraryWorkout(goalId, mins, state, data, opts) {
    const equip = !!(opts && opts.equip);
    const goal = data.goals.find(g => g.id === goalId);
    const target = mins * 60;
    const cardioLv = state.runIdx < 9 ? [20, 40] : state.runIdx < 18 ? [30, 30] : [40, 20];
    const steps = [];
    if (goal.warm) steps.push(...data.mobility.slice(0, 3).map(mobStep));
    const tail = [];
    if (goal.tailBreath) {
      const b = data.breaths.find(x => x.id === goal.tailBreath);
      const cyc = Math.max(1, Math.round(goal.tailSecs / b.pattern.reduce((a, p) => a + p.secs, 0)));
      for (let c = 1; c <= cyc; c++) b.pattern.forEach(p => tail.push({ kind: 'breath', phase: p.phase, secs: p.secs, cycle: c, cycles: cyc,
        label: { in: 'Inspira', hold: 'Trattieni', out: 'Espira' }[p.phase] }));
    }
    let i = 0, round = 1;
    const room = () => target - estSecs(steps) - estSecs(tail);
    while (room() > 20 || i === 0) {
      const slot = goal.slots[i % goal.slots.length];
      if (i > 0 && i % goal.slots.length === 0) round++;
      let st, rest = 0;
      if (slot.move) {
        const ladder = data.moves[slot.move];
        const lv = Math.max(0, Math.min(state.moves[slot.move].level + (slot.off || 0), ladder.length - 1));
        st = exerciseStep(slot.move, ladder[lv], lv, equip); rest = goal.rest || 30;
      } else if (slot.cardio) {
        const c = data.cardio.find(x => x.id === slot.cardio);
        st = { kind: 'exercise', label: c.name, secs: cardioLv[0], target: cardioLv[0] + '"', note: c.cue }; rest = cardioLv[1];
      } else if (slot.mob) {
        st = mobStep(data.mobility.find(x => x.id === slot.mob));
      } else if (slot.neck || slot.flex) {
        st = mobStep(slot.neck ? data.neck.find(x => x.id === slot.neck) : data.flex.find(x => x.id === slot.flex));
        if (goal.tag) st.tag = goal.tag;
      } else if (slot.stretch) {
        const s = data.stretchSessions.find(x => x.id === slot.stretch);
        st = mobStep(s.items[Math.floor(i / goal.slots.length) % s.items.length]);
      }
      st.round = round;
      steps.push(st);
      if (rest && room() > rest + 20) steps.push({ kind: 'rest', secs: rest, label: 'Recupero' });
      i++;
      if (i > 200) break;
    }
    if (steps.length && steps[steps.length - 1].kind === 'rest') steps.pop();
    steps.forEach(s => { if (s.round) s.rounds = round; });
    const all = steps.concat(tail);
    const moves = []; all.forEach(s => { if (s.move && !moves.includes(s.move)) moves.push(s.move); });
    return { title: `${goal.title} · ${mins}'`, goal: goalId, cardio: !!goal.cardio, steps: all, moves };
  }

  function aerobicMinutes(steps) {
    return Math.round(steps.filter(s => s.kind === 'run' || s.kind === 'walk').reduce((a, s) => a + s.secs, 0) / 60);
  }

  function catchUp(steps, idx, remaining, elapsed) {
    while (idx < steps.length) {
      if (!steps[idx].secs) return { idx, remaining: null };
      if (elapsed < remaining) return { idx, remaining: remaining - elapsed };
      elapsed -= remaining;
      idx++;
      if (idx < steps.length) remaining = steps[idx].secs || null;
    }
    return { idx, remaining: 0 };
  }

  const pad = n => String(n).padStart(2, '0');
  function localDate(d) { return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; }
  function mondayOf(now) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return localDate(d);
  }
  function inWeek(log, now) {
    const from = mondayOf(now), to = localDate(now);
    return (log || []).filter(e => e.d >= from && e.d <= to);
  }
  const weekMinutes = (log, now) => inWeek(log, now).reduce((a, e) => a + (e.min || 0), 0);
  const weekSessions = (log, now) => inWeek(log, now).filter(e => e.t === 'seduta').length;

  function completeSession(state, min, now, info) {
    if (!info) return { ...state, runIdx: state.runIdx + 1, sessionsDone: state.sessionsDone + 1, active: null,
      log: [...state.log, { t: 'seduta', d: localDate(now), min }] };
    const ran = info.type !== 'circuito', circ = info.type !== 'corsa';
    // Corsa adattiva: "troppo" ripete l'uscita, due "facile" di fila saltano avanti di una
    let step = ran ? 1 : 0, runEasy = state.runEasy || 0;
    if (ran && info.runFb) {
      if (info.runFb === 'troppo') { step = 0; runEasy = 0; }
      else if (info.runFb === 'facile') { runEasy++; if (runEasy >= 2) { step = 2; runEasy = 0; } }
      else runEasy = 0;
    }
    return {
      ...state, runIdx: state.runIdx + step, runEasy, sessionsDone: state.sessionsDone + (circ ? 1 : 0), active: null,
      log: [...state.log, { t: 'seduta', d: localDate(now), min, type: info.type, moves: info.moves || [], ...(info.runMax ? { runMax: info.runMax } : {}) }],
    };
  }
  function addWalk(state, min, now) {
    return { ...state, log: [...state.log, { t: 'cammino', d: localDate(now), min }] };
  }


  // ---- peso ----
  function addWeight(state, kg, now) {
    const v = typeof kg === 'number' ? kg : parseFloat(String(kg).replace(',', '.'));
    if (!isFinite(v) || v < 30 || v > 300) return state;
    const d = localDate(now), w = (state.weights || []).filter(x => x.d !== d);
    w.push({ d, kg: Math.round(v * 10) / 10 }); w.sort((a, b) => (a.d < b.d ? -1 : 1));
    return { ...state, weights: w };
  }
  function weightTrend(ws) {
    if (!ws || !ws.length) return null;
    let tr = ws[0].kg; ws.slice(1).forEach(x => { tr = tr * 0.6 + x.kg * 0.4; });
    const start = ws[0].kg, target = Math.round(start * 0.95 * 10) / 10;
    const lostPct = (start - tr) / start * 100;
    return { start, last: ws[ws.length - 1].kg, trend: Math.round(tr * 10) / 10, target, lostPct: Math.round(lostPct * 10) / 10,
      toTargetPct: Math.max(0, Math.min(100, Math.round((start - tr) / (start - target) * 100))) };
  }

  // ---- passi (testo dal Comando Rapido di Salute) ----
  function num(tok, isSteps) {
    tok = tok.replace(/[.,]$/, '');
    if (isSteps && /^\d{1,3}([.,]\d{3})+$/.test(tok)) return parseInt(tok.replace(/[.,]/g, ''), 10);
    if (tok.includes('.') && tok.includes(',')) // 12.345,6 oppure 12,345.6: l'ultimo separatore è il decimale
      tok = tok.lastIndexOf(',') > tok.lastIndexOf('.') ? tok.replace(/\./g, '').replace(',', '.') : tok.replace(/,/g, '');
    const v = parseFloat(tok.replace(',', '.'));
    return isSteps ? Math.round(v) : Math.round(v * 10) / 10;
  }
  function parseHealth(text, now) {
    const out = [], lines = String(text || '').split(/[\n\r|]+/);
    lines.forEach(line => {
      let d = null, rest = line;
      const iso = line.match(/(\d{4})-(\d{2})-(\d{2})/), it = line.match(/(\d{1,2})\/(\d{1,2})\/(\d{4}|\d{2})(?!\d)/);
      const MESI = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
      const tx = line.toLowerCase().match(/(\d{1,2})\s+(gen|feb|mar|apr|mag|giu|lug|ago|set|ott|nov|dic)[a-z]*\.?\s+(\d{4})/);
      if (iso) { d = `${iso[1]}-${iso[2]}-${iso[3]}`; rest = line.replace(iso[0], ' '); }
      else if (it) { const y = it[3].length === 2 ? '20' + it[3] : it[3]; d = `${y}-${pad(+it[2])}-${pad(+it[1])}`; rest = line.replace(it[0], ' '); }
      else if (tx) { d = `${tx[3]}-${pad(MESI.indexOf(tx[2]) + 1)}-${pad(+tx[1])}`; rest = line.toLowerCase().replace(tx[0], ' '); }
      if (!d) return;
      rest = rest.replace(/\b\d{1,2}:\d{2}(:\d{2})?\s*(am|pm)?\b/gi, ' '); // via l'ora (es. "12:00")
      if (rest.includes(';')) rest = rest.slice(rest.indexOf(';') + 1); // il valore viene dopo il punto e virgola
      const toks = rest.match(/\d[\d.,]*/g) || [];
      if (!toks.length) return;
      const steps = num(toks[0], true);
      if (!(steps >= 0 && steps < 200000)) return;
      out.push({ d, steps, km: toks[1] ? num(toks[1], false) : null });
    });
    if (!out.length) {
      const only = String(text || '').trim();
      if (/^\d[\d.,]*$/.test(only)) out.push({ d: localDate(now), steps: num(only, true), km: null });
    }
    return out;
  }
  function mergeSteps(state, list) {
    const st = { ...(state.steps || {}) };
    list.forEach(x => { st[x.d] = { steps: x.steps, km: x.km }; });
    const keys = Object.keys(st).sort(); keys.slice(0, Math.max(0, keys.length - 90)).forEach(k => delete st[k]);
    return { ...state, steps: st };
  }
  function stepsWeek(state, now) {
    const out = [];
    for (let i = 6; i >= 0; i--) {
      const x = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i), d = localDate(x), v = (state.steps || {})[d];
      out.push({ d, steps: v ? v.steps : 0, km: v ? v.km : null, has: !!v });
    }
    return out;
  }

  // ---- forma: indice e test compilati in automatico ----
  const FLEX_GOALS = ['mobilita', 'scarico', 'cervicale', 'elasticita'];
  const isFlex = e => e.t === 'stretch' || (e.t === 'libreria' && FLEX_GOALS.includes(e.goal));
  function since(log, now, days) {
    const from = localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - days + 1)), to = localDate(now);
    return (log || []).filter(e => e.d >= from && e.d <= to);
  }
  function formaScore(state, data, now) {
    const strength = MOVES.reduce((a, m) => a + Math.min(1, state.moves[m].level / Math.max(1, data.moves[m].length - 1)), 0) / MOVES.length;
    const run = Math.min(1, state.runIdx / C25K_LEN);
    const l28 = since(state.log, now, 28);
    let consistency = Math.min(1, l28.reduce((a, e) => a + (e.min || 0), 0) / 4 / 150);
    const wk = stepsWeek(state, now).filter(x => x.has);
    if (wk.length) consistency = 0.7 * consistency + 0.3 * Math.min(1, wk.reduce((a, x) => a + x.steps, 0) / wk.length / 8000);
    const flex = Math.min(1, l28.filter(isFlex).length / 8);
    const score = Math.round(strength * 30 + run * 30 + consistency * 25 + flex * 15);
    return { score, parts: { strength, run, consistency, flex } };
  }
  function autoTest(state, data, now) {
    const lv = m => data.moves[m][Math.min(state.moves[m].level, data.moves[m].length - 1)];
    const wk = stepsWeek(state, now).filter(x => x.has);
    return {
      runMax: (state.log || []).reduce((a, e) => Math.max(a, e.runMax || 0), 0),
      legs: lv('gambe').name, push: lv('spinta').name, core: lv('core'), back: lv('schiena').name,
      stretch4w: since(state.log, now, 28).filter(isFlex).length,
      stepsAvg: wk.length ? Math.round(wk.reduce((a, x) => a + x.steps, 0) / wk.length) : null,
    };
  }
  function recordForma(state, data, now) {
    const w = mondayOf(now), score = formaScore(state, data, now).score;
    const f = (state.forma || []).filter(x => x.w !== w); f.push({ w, score }); f.sort((a, b) => (a.w < b.w ? -1 : 1));
    return { ...state, forma: f.slice(-52) };
  }

  // ---- riepilogo della settimana scorsa ----
  function weekRecap(state, now) {
    const m = parseD(mondayOf(now));
    const fromD = new Date(m.getFullYear(), m.getMonth(), m.getDate() - 7), toD = new Date(m.getFullYear(), m.getMonth(), m.getDate() - 1);
    const from = localDate(fromD), to = localDate(toD);
    const ent = (state.log || []).filter(e => e.d >= from && e.d <= to);
    const ws = (state.weights || []).filter(x => x.d >= from && x.d <= to);
    if (!ent.length && !ws.length) return null;
    const days = Object.entries(state.steps || {}).filter(([d]) => d >= from && d <= to);
    let weightDelta = null;
    if (ws.length >= 2) weightDelta = ws[ws.length - 1].kg - ws[0].kg;
    else if (ws.length === 1) { const prev = (state.weights || []).filter(x => x.d < from).pop(); if (prev) weightDelta = ws[0].kg - prev.kg; }
    return {
      from, to, minutes: ent.reduce((a, e) => a + (e.min || 0), 0), sessions: ent.filter(e => e.t === 'seduta').length,
      stretch: ent.filter(isFlex).length,
      stepsAvg: days.length ? Math.round(days.reduce((a, [, v]) => a + v.steps, 0) / days.length) : null,
      weightDelta: weightDelta === null ? null : Math.round(weightDelta * 10) / 10,
    };
  }

  const api = {
    MOVES, C25K_LEN, c25kRun, defaultState, applyFeedback, buildSession, aerobicMinutes,
    catchUp, localDate, mondayOf, weekMinutes, weekSessions, completeSession, addWalk,
    TYPES, recommend, sessionMoves, libraryWorkout, estSecs, daysBetween,
    addWeight, weightTrend, parseHealth, mergeSteps, stepsWeek, formaScore, autoTest, recordForma, weekRecap, FLEX_GOALS,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Logic = api;
})(typeof window !== 'undefined' ? window : globalThis);
