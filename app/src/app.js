{
const L = window.Logic, D = window.DATA;
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const MOVE_NAMES = { gambe: 'Gambe', spinta: 'Spinta', glutei: 'Glutei', core: 'Addome', schiena: 'Schiena' };
const KIND = { run: 'Corsa', walk: 'Camminata', exercise: 'Esercizio', rest: 'Recupero', stretch: 'Allungamento', breath: 'Respira' };
const maxLevels = Object.fromEntries(L.MOVES.map(m => [m, D.moves[m].length]));
const fmt = s => { s = Math.max(0, Math.ceil(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const say = s => { const m = Math.floor(s / 60), r = s % 60; const a = m ? (m === 1 ? '1 minuto' : m + ' minuti') : ''; const b = r ? r + ' secondi' : ''; return [a, b].filter(Boolean).join(' e '); };
const DAYS = ['dom', 'lun', 'mar', 'mer', 'gio', 'ven', 'sab'], MON = ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic'];
const dlabel = d => { const [y, m, g] = d.split('-').map(Number); const x = new Date(y, m - 1, g); return `${DAYS[x.getDay()]} ${g} ${MON[m - 1]}`; };

// ---------- stato e salvataggio ----------
const LS = 'pista.v1';
let state = L.defaultState(), ref = null, where = 'mem', writing = false, dirty = false;
function lsGet() { try { return JSON.parse(localStorage.getItem(LS)); } catch (e) { return null; } }
function lsSet() { try { localStorage.setItem(LS, JSON.stringify(state)); if (where === 'mem') where = 'local'; return true; } catch (e) { return false; } }
function valid(s) { return s && typeof s.runIdx === 'number' && s.moves && L.MOVES.every(m => s.moves[m]) && Array.isArray(s.log); }
async function push() {
  if (!ref) return;
  if (writing) { dirty = true; return; }
  writing = true;
  try { await ref.set({ json: JSON.stringify(state), savedAt: state.savedAt }); where = 'db'; }
  catch (e) { if (e && e.code === 'unavailable') setTimeout(push, 1500 + Math.random() * 1000); else ref = null; }
  writing = false; noteSave();
  if (dirty) { dirty = false; push(); }
}
function save() { state.savedAt = Date.now(); lsSet(); push(); noteSave(); }
function noteSave() {
  $('saveNote').textContent = where === 'db' ? 'I progressi sono salvati nel tuo account Claude: li ritrovi su ogni dispositivo.'
    : where === 'local' ? 'I progressi sono salvati solo su questo telefono. Fai ogni tanto un backup.'
    : 'Attenzione: il salvataggio non è disponibile qui, i dati si perdono alla chiusura. Usa Backup dati.';
}
async function connect() {
  if (!window.claude || !claude.use) return;
  claude.use('tts').then(t => { tts = t; render(); }, () => { });
  try {
    const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
    const id = db && user && await user.id();
    if (!id) return;
    const r = db.doc('data/users/' + id + '/state');
    const snap = await Promise.race([r.get(), new Promise((_, no) => setTimeout(() => no({ code: 'timeout' }), 10000))]);
    ref = r;
    let remote = null;
    if (snap.exists) { try { remote = JSON.parse(snap.data().json); } catch (e) { } }
    if (valid(remote) && (remote.savedAt || 0) > (state.savedAt || 0)) { state = remote; lsSet(); where = 'db'; render(); }
    else if (state.savedAt) push(); else where = 'db';
    noteSave();
  } catch (e) { noteSave(); }
}

// ---------- voce, suoni, schermo ----------
let actx = null, voice = null, wake = null, noSleep = null, wakeOk = false;
const vmode = () => state.voiceMode || (state.voiceOff ? 'off' : 'iphone');
let tts = null;
function audioUnlock() {
  // "transient": gli avvisi abbassano la musica (Spotify) invece di fermarla, dove iOS lo permette
  try { if (navigator.audioSession) navigator.audioSession.type = 'transient'; } catch (e) { }
  try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); actx.resume(); } catch (e) { }
}
function beep(f = 880, d = .12) {
  if (!actx || vmode() === 'off') return;
  try { const o = actx.createOscillator(), g = actx.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.25, actx.currentTime); g.gain.exponentialRampToValueAtTime(.001, actx.currentTime + d); o.connect(g).connect(actx.destination); o.start(); o.stop(actx.currentTime + d); } catch (e) { }
}
function speak(t) {
  if (vmode() === 'off') return;
  if (vmode() === 'claude' && tts) { tts.speak(t, { language: 'it' }).catch(() => iphoneSpeak(t)); return; }
  iphoneSpeak(t);
}
function iphoneSpeak(t) {
  if (!('speechSynthesis' in window)) return;
  try {
    if (!voice) { const vs = speechSynthesis.getVoices(); voice = vs.find(v => /^it/i.test(v.lang) && /alice|federica|elsa|google/i.test(v.name)) || vs.find(v => /^it/i.test(v.lang)) || null; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.lang = 'it-IT'; if (voice) u.voice = voice; u.rate = 1.02;
    speechSynthesis.speak(u);
  } catch (e) { }
}
function wakeOn() {
  wakeOk = false;
  try {
    if (window.NoSleep) { noSleep = noSleep || new NoSleep(); const p = noSleep.enable(); wakeOk = true; if (p && p.catch) p.catch(() => { wakeOk = false; drawStep(); }); }
    else if (navigator.wakeLock) navigator.wakeLock.request('screen').then(w => { wake = w; wakeOk = true; drawStep(); }).catch(() => { });
  } catch (e) { wakeOk = false; }
}
function wakeOff() { try { noSleep && noSleep.disable(); wake && wake.release(); wake = null; } catch (e) { } }

// ---------- home ----------
function estMinutes(steps) { return Math.round(steps.reduce((a, s) => a + (s.secs || 45), 0) / 60); }
function render() {
  const now = new Date();
  $('today').textContent = dlabel(L.localDate(now));
  const wm = L.weekMinutes(state.log, now), ws = L.weekSessions(state.log, now);
  $('wkMin').textContent = wm;
  $('ring').setAttribute('stroke-dasharray', `${Math.min(100, wm / 1.5)} 100`); $('ring').style.opacity = wm ? 1 : 0;
  const run = L.c25kRun(state.runIdx);
  const walks = state.log.filter(e => e.t === 'cammino' && e.d >= L.mondayOf(now)).reduce((a, e) => a + e.min, 0);
  $('chips').innerHTML = `<span class="chip">Sedute <b>${ws}</b> di 2–3</span><span class="chip">Corsa <b>${run.week <= 9 ? 'settimana ' + run.week : 'oltre'}</b></span><span class="chip">Camminate <b>${walks}'</b></span>`;

  const nx = $('next');
  if (state.active) {
    const a = state.active, st = a.plan.steps[a.idx] || {};
    nx.innerHTML = `<h2>${esc(a.plan.title)} in corso</h2><div class="meta"><div><i></i>Fermo a: ${esc(st.label)}</div><div><i></i>Passo ${a.idx + 1} di ${a.plan.steps.length}</div></div>
      <button class="btn main" id="bResume">Riprendi</button><div class="resume"><button class="btn" id="bDrop" style="flex:1">Annulla seduta</button></div>`;
    $('bResume').onclick = () => openPlayer('seduta', a.plan, a.idx, a.remaining, true);
    $('bDrop').onclick = e => { if (e.target.dataset.ok) { state.active = null; save(); render(); } else { e.target.dataset.ok = 1; e.target.textContent = 'Tocca ancora per annullare'; } };
  } else {
    const rec = L.recommend(state, now), ses = L.buildSession(state, D, { type: rec.type });
    const names = L.TYPES[rec.type].moves.map(m => MOVE_NAMES[m].toLowerCase()).join(', ');
    const hint = ws >= 3 ? 'Questa settimana hai già fatto tre sedute: ottimo. Oggi va benissimo anche solo una camminata o la mobilità.'
      : rec.restHint ? 'Hai fatto una seduta da poco: se ti senti stanco, oggi va bene anche mobilità o una camminata.' : '';
    nx.innerHTML = `<p class="mut small" style="margin:0 0 4px">Consigliata oggi</p><h2>${esc(ses.title)}</h2>
      <p class="why">${esc(rec.reason)}</p>
      <div class="meta"><div><i></i>${esc(ses.runLabel)}</div><div><i></i>Circuito: ${ses.rounds} ${ses.rounds === 1 ? 'giro' : 'giri'} di ${names}</div><div><i></i>Stretching finale · circa ${estMinutes(ses.steps)} minuti</div></div>
      ${hint ? `<p class="mut small" style="margin:-4px 0 12px">${hint}</p>` : ''}
      <div class="startrow"><button class="btn main" id="bStart">Inizia</button><button class="btn" id="bChange">Cambia</button></div>`;
    $('bStart').onclick = () => startSheet(rec.type);
    $('bChange').onclick = () => changeSheet(rec.type);
  }

  $('runTxt').innerHTML = state.runIdx < L.C25K_LEN
    ? `<b>Prossima uscita:</b> settimana ${run.week}, uscita ${run.run} di 3`
    : `<b>Percorso base completato.</b> Ora: ${run.kind === 'fartlek' ? 'fartlek, cambi di ritmo' : 'corsa continua sempre un po\' più lunga'}`;
  $('dots').innerHTML = Array.from({ length: L.C25K_LEN }, (_, i) => `<span class="${i < state.runIdx ? 'done' : i === state.runIdx ? 'cur' : ''}"></span>`).join('');

  $('levels').innerHTML = L.MOVES.map(m => {
    const lv = Math.min(state.moves[m].level, D.moves[m].length - 1), n = D.moves[m].length;
    return `<div class="row"><b>${MOVE_NAMES[m]}</b><span>${esc(D.moves[m][lv].name)} <span class="mut small">· livello ${lv + 1} di ${n}</span></span><span></span><div class="bar"><i style="width:${((lv + 1) / n) * 100}%"></i></div></div>`;
  }).join('');

  const names = { seduta: 'Seduta', cammino: 'Camminata', stretch: 'Stretching', respiro: 'Respirazione', libreria: 'Libreria' };
  const tname = e => e.t === 'seduta' && e.type ? ({ A: 'Seduta A', B: 'Seduta B', C: 'Seduta C', corsa: 'Solo corsa', circuito: 'Solo circuito' }[e.type] || 'Seduta') : (names[e.t] || e.t);
  const h = state.log.slice(-12).reverse();
  $('hist').innerHTML = h.length ? h.map(e => `<li><span>${esc(tname(e))}${e.name && e.t !== 'libreria' ? ': ' + esc(e.name) : e.name ? ': ' + esc(e.name) : ''}<br><span class="mut small">${esc(dlabel(e.d))}</span></span><span class="num">${e.min ? e.min + "'" : e.dur ? esc(e.dur) + "'" : ''}</span></li>`).join('')
    : '<li class="mut">Ancora niente. La prima seduta è la più importante.</li>';
  $('bVoice').textContent = { iphone: 'Voce: iPhone', claude: 'Voce: Claude', off: 'Voce: spenta' }[vmode()];
  noteSave();
}

// ---------- fogli ----------
function sheet(html) { $('sheetIn').innerHTML = html; $('sheet').classList.add('on'); }
function closeSheet() { $('sheet').classList.remove('on'); }
$('sheet').onclick = e => { if (e.target === $('sheet')) closeSheet(); };

function changeSheet(recType) {
  const opts = [
    ['A', L.TYPES.A.title, 'Corsa + gambe, glutei, addome'],
    ['B', L.TYPES.B.title, 'Corsa + spinta, schiena, addome'],
    ['C', L.TYPES.C.title, 'Corsa + un giro di tutto, più mobilità'],
    ['corsa', 'Solo corsa', 'Riscaldamento, corsa del giorno, stretching'],
    ['circuito', 'Solo circuito', `Il circuito della ${L.TYPES[recType].title.split(' ·')[0]}, senza correre`],
  ];
  sheet(`<h3>Cosa fai oggi?</h3><p class="mut small">La corsa avanza nel percorso solo se la fai. Il consiglio della prossima volta terrà conto della tua scelta.</p>
    <div class="opts">${opts.map(([k, t, d]) => `<button class="opt" data-t="${k}"><b>${esc(t)}${k === recType ? ' · consigliata' : ''}</b><span class="mut small">${esc(d)}</span></button>`).join('')}
    <button class="opt" id="toLib"><b>Allenamento mirato dalla libreria</b><span class="mut small">10, 15 o 20 minuti su un obiettivo</span></button></div>`);
  $('sheetIn').querySelectorAll('[data-t]').forEach(b => b.onclick = () => b.dataset.t === 'corsa'
    ? (closeSheet(), launch({ type: 'corsa' })) : startSheet(b.dataset.t, recType));
  $('toLib').onclick = libSheet;
}
function launch(o) {
  const ses = L.buildSession(state, D, o);
  openPlayer('seduta', ses, 0, ses.steps[0].secs, false);
}
function startSheet(type, recType) {
  sheet(`<h3>Dove ti alleni oggi?</h3><p class="mut">Serve per scegliere gli esercizi. Senza attrezzi va benissimo.</p>
    ${state.sessionsDone === 0 ? '<p class="small">Prima volta: corri piano, il ritmo giusto è quello in cui riesci ancora a parlare. Se non l\'hai già fatto, senti il medico prima di iniziare a correre.</p>' : ''}
    <div class="opts"><button class="opt" data-eq="0"><b>Ovunque, senza niente</b><span class="mut small">Solo corpo libero</span></button>
    <button class="opt" data-eq="1"><b>Parco con panchine o sbarra</b><span class="mut small">Aggiunge squat bulgaro, rematore alla sbarra e simili</span></button></div>
    <p class="mut small" style="margin-top:14px">Durante la seduta tieni il telefono acceso: col lucchetto in alto lo blocchi contro i tocchi in tasca.</p>`);
  $('sheetIn').querySelectorAll('[data-eq]').forEach(b => b.onclick = () => {
    closeSheet(); state.lastEquip = b.dataset.eq === '1';
    launch({ type, circuitOf: recType || type, equip: state.lastEquip });
  });
}
let libMins = 15;
function libSheet() {
  const draw = () => {
    sheet(`<h3>Libreria</h3><p class="mut small">Allenamenti mirati, tarati sui tuoi livelli.</p>
      <div class="seg dur">${[10, 15, 20].map(m => `<button data-d="${m}" aria-pressed="${m === libMins}">${m} minuti</button>`).join('')}</div>
      <label class="eq"><input type="checkbox" id="libEq" ${state.lastEquip ? 'checked' : ''}> Ho una panchina o una sbarra</label>
      <div class="opts">${D.goals.map(g => `<button class="opt" data-g="${g.id}"><b>${esc(g.title)}</b><span class="mut small">${esc(g.desc)}</span></button>`).join('')}</div>`);
    $('sheetIn').querySelectorAll('[data-d]').forEach(b => b.onclick = () => { libMins = +b.dataset.d; draw(); });
    $('libEq').onchange = e => { state.lastEquip = e.target.checked; };
    $('sheetIn').querySelectorAll('[data-g]').forEach(b => b.onclick = () => {
      closeSheet(); save();
      const w = L.libraryWorkout(b.dataset.g, libMins, state, D, { equip: state.lastEquip });
      openPlayer('libreria', w, 0, w.steps[0].secs, false);
    });
  };
  draw();
}
function walkSheet() {
  sheet(`<h3>Camminata veloce</h3><p class="mut">Quanti minuti? Conta solo il passo svelto, quello che ti fa un po' accelerare il respiro.</p>
    <div class="grid5">${[10, 15, 20, 30, 45, 60].map(m => `<button data-m="${m}"><span class="num">${m}</span>minuti</button>`).join('')}</div>`);
  $('sheetIn').querySelectorAll('[data-m]').forEach(b => b.onclick = () => { state = L.addWalk(state, +b.dataset.m, new Date()); save(); render(); closeSheet(); });
}
function breathSheet() {
  sheet(`<h3>Respira</h3><p class="mut small">Seduto o sdraiato. Niente esercizi di respiro in acqua o alla guida.</p><div class="opts">${D.breaths.map(b => {
    const mins = Math.round(b.cycles * b.pattern.reduce((a, p) => a + p.secs, 0) / 60);
    return `<button class="opt" data-b="${b.id}"><b>${esc(b.title)} · ${mins || 1}'</b><span class="mut small">${esc(b.desc)}</span></button>`;
  }).join('')}</div>`);
  $('sheetIn').querySelectorAll('[data-b]').forEach(el => el.onclick = () => {
    const b = D.breaths.find(x => x.id === el.dataset.b), steps = [], words = { in: 'Inspira', hold: 'Trattieni', out: 'Espira' };
    for (let c = 1; c <= b.cycles; c++) b.pattern.forEach((p, i) => steps.push({ kind: 'breath', phase: p.phase, secs: p.secs, cycle: c, cycles: b.cycles,
      label: p.phase === 'in' && i > 0 && b.pattern[i - 1].phase === 'in' ? 'Ancora dentro' : words[p.phase] }));
    closeSheet(); openPlayer('breath', { title: b.title, steps }, 0, steps[0].secs, false);
  });
}
function stretchSheet() {
  sheet(`<h3>Allungati</h3><div class="opts">${D.stretchSessions.map(s => `<button class="opt" data-s="${s.id}"><b>${esc(s.title)} · ${s.mins}'</b><span class="mut small">${s.items.length} posizioni</span></button>`).join('')}</div>`);
  $('sheetIn').querySelectorAll('[data-s]').forEach(el => el.onclick = () => {
    const s = D.stretchSessions.find(x => x.id === el.dataset.s);
    const steps = s.items.map(i => ({ kind: 'stretch', secs: i.secs, label: i.name, note: i.cue }));
    closeSheet(); openPlayer('stretch', { title: s.title, steps }, 0, steps[0].secs, false);
  });
}
function backupSheet() {
  sheet(`<h3>Backup dati</h3><p class="mut small">Copia questo testo e tienilo da parte (per esempio in Note). Per ripristinare, incollalo qui e premi Importa.</p>
    <textarea id="bk">${esc(JSON.stringify(state))}</textarea>
    <div class="row" style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap"><button class="btn" id="bkCopy">Copia</button><button class="btn" id="bkImp">Importa</button>
    ${window.claude ? '' : '<button class="btn" id="bkDl">Scarica file</button><label class="btn" style="cursor:pointer">Carica file<input type="file" id="bkFile" accept=".json,application/json" hidden></label>'}
    <span class="mut small" id="bkMsg" style="align-self:center"></span></div>`);
  if ($('bkDl')) {
    $('bkDl').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
      a.download = 'pista-backup-' + L.localDate(new Date()) + '.json'; document.body.appendChild(a); a.click(); a.remove(); };
    $('bkFile').onchange = e => { const f = e.target.files[0]; if (!f) return; f.text().then(t => { $('bk').value = t; $('bkMsg').textContent = 'File caricato: ora premi Importa.'; }); };
  }
  $('bkCopy').onclick = () => { const t = $('bk').value; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => $('bkMsg').textContent = 'Copiato.', () => { $('bk').select(); $('bkMsg').textContent = 'Seleziona e copia a mano.'; }); };
  $('bkImp').onclick = e => {
    let s = null; try { s = JSON.parse($('bk').value); } catch (x) { }
    if (!valid(s)) { $('bkMsg').textContent = 'Il testo non è un backup valido.'; return; }
    if (!e.target.dataset.ok) { e.target.dataset.ok = 1; e.target.textContent = 'Conferma: sostituisce i dati'; return; }
    state = s; save(); render(); closeSheet();
  };
}
function feedbackSheet(plan, mode) {
  const lib = mode === 'libreria', ex = {};
  plan.steps.filter(x => x.kind === 'exercise' && x.move).forEach(x => { if (!ex[x.move] || x.level === state.moves[x.move].level) ex[x.move] = x.label; });
  const moves = Object.keys(ex);
  const fb = Object.fromEntries(moves.map(m => [m, 'giusto']));
  const hasRun = !lib && plan.steps.some(x => x.kind === 'run');
  let runFb = 'giusto';
  const aer = lib ? (plan.cardio ? Math.round(L.estSecs(plan.steps) / 60) : 0) : L.aerobicMinutes(plan.steps);
  const commit = () => {
    const before = JSON.parse(JSON.stringify(state.moves)), now = new Date();
    state = L.applyFeedback(state, fb, maxLevels);
    if (lib) state = { ...state, log: [...state.log, { t: 'libreria', d: L.localDate(now), min: aer, dur: Math.round(L.estSecs(plan.steps) / 60), name: plan.title, moves }] };
    else state = L.completeSession(state, aer, now, { type: plan.type, moves: L.sessionMoves(plan), runFb: hasRun ? runFb : undefined });
    save(); render();
    return L.MOVES.filter(m => state.moves[m].level > before[m].level).map(m => `${MOVE_NAMES[m]}: si passa a ${D.moves[m][state.moves[m].level].name}`);
  };
  if (!moves.length && !hasRun) { // es. mobilità: niente da valutare
    commit();
    sheet(`<h3>${lib ? 'Fatto.' : 'Corsa finita. Ottimo lavoro.'}</h3><p>${aer ? `+${aer} minuti di cuore e fiato questa settimana.` : 'Registrato nelle attività.'}</p><button class="btn" id="fbClose">Chiudi</button>`);
    $('fbClose').onclick = closeSheet; return;
  }
  sheet(`<h3>${lib ? 'Allenamento finito.' : 'Seduta finita. Ottimo lavoro.'}</h3><p class="mut">Com'è andato ogni esercizio? Serve per decidere quando salire di livello.</p>
    <div class="fb">${hasRun ? `<div><b>Corsa</b> <span class="mut small">se è stata troppo dura la ripeti, se è facile due volte vai avanti più in fretta</span><div class="seg" data-m="__run">
    ${['facile', 'giusto', 'troppo'].map(v => `<button data-v="${v}" aria-pressed="${v === 'giusto'}">${v === 'troppo' ? 'Troppo dura' : v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>` : ''}${moves.map(m => `<div><b>${MOVE_NAMES[m]}</b> <span class="mut small">${esc(ex[m])}</span><div class="seg" data-m="${m}">
    ${['facile', 'giusto', 'troppo'].map(v => `<button data-v="${v}" aria-pressed="${v === 'giusto'}">${v === 'troppo' ? 'Troppo duro' : v[0].toUpperCase() + v.slice(1)}</button>`).join('')}</div></div>`).join('')}</div>
    <button class="btn main" id="fbSave">Salva</button><p class="mut small" id="fbOut"></p>`);
  $('sheetIn').querySelectorAll('.fb .seg button').forEach(b => b.onclick = () => {
    const seg = b.parentElement; if (seg.dataset.m === '__run') runFb = b.dataset.v; else fb[seg.dataset.m] = b.dataset.v;
    seg.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('fbSave').onclick = () => {
    const ups = commit();
    if (hasRun && runFb === 'troppo') ups.push('Corsa: la prossima volta ripeti la stessa uscita, va benissimo così');
    $('fbSave').remove();
    $('fbOut').innerHTML = (ups.length ? '<b>Novità:</b> ' + esc(ups.join('. ')) + '.<br>' : '') + (aer ? `+${aer} minuti di cammino e corsa. ` : '') + '<button class="btn" id="fbClose" style="margin-top:10px">Chiudi</button>';
    $('fbClose').onclick = closeSheet;
  };
}

// ---------- player ----------
let P = null, timer = null, hiddenAt = 0;
function openPlayer(mode, plan, idx, remaining, paused) {
  audioUnlock(); wakeOn();
  P = { mode, plan, idx, remaining: remaining ?? plan.steps[idx].secs ?? null, paused, endAt: 0, half: false, beeped: -1 };
  if (!paused && P.remaining) P.endAt = Date.now() + P.remaining * 1000;
  $('pl').classList.add('on'); document.body.style.overflow = 'hidden';
  if (!paused) announce(); drawStep(); persist();
  clearInterval(timer); timer = setInterval(tick, 250);
}
function cur() { return P.plan.steps[P.idx]; }
function announce() {
  const s = cur(), n = P.plan.steps[P.idx + 1];
  if (s.kind === 'breath') { speak(s.label); return; }
  beep(660, .18);
  const t = s.kind === 'exercise' ? `${s.label}. ${s.secs ? say(s.secs) : s.target}` : s.kind === 'rest' ? `Recupero, ${say(s.secs)}. Poi ${n ? n.label : ''}` : `${s.label}, ${say(s.secs)}`;
  speak(t);
}
function persist() {
  if (P.mode !== 'seduta') return;
  const rem = P.paused || !P.endAt ? P.remaining : (P.endAt - Date.now()) / 1000;
  state.active = { plan: P.plan, idx: P.idx, remaining: rem != null ? Math.max(1, Math.round(rem)) : null };
  save();
}
function go(i, opts = {}) {
  if (i >= P.plan.steps.length) return finish();
  P.idx = Math.max(0, i); const s = cur();
  P.remaining = opts.remaining ?? s.secs ?? null; P.half = false; P.beeped = -1;
  P.endAt = P.remaining && !P.paused ? Date.now() + P.remaining * 1000 : 0;
  if (!P.paused) announce();
  drawStep(); persist();
}
function tick() {
  if (!P || P.paused || !P.endAt) return;
  const now = Date.now(), left = (P.endAt - now) / 1000, s = cur();
  if (left <= 0) {
    const r = L.catchUp(P.plan.steps, P.idx + 1, P.plan.steps[P.idx + 1] ? P.plan.steps[P.idx + 1].secs : 0, -left);
    return go(r.idx, { remaining: r.remaining });
  }
  if (s.kind !== 'breath') {
    const sec = Math.ceil(left);
    if (sec <= 3 && sec !== P.beeped) { P.beeped = sec; beep(sec === 1 ? 990 : 880); }
    if (!P.half && left < s.secs / 2 && s.secs >= 20) {
      P.half = true;
      if (/metà/i.test(s.note || '')) speak('Cambia lato');
      else if (s.kind === 'run' && s.secs >= 300) speak('Metà fatta, continua così');
    }
  }
  updTime(left);
}
function updTime(left) {
  const t = $('pT'); if (t) t.textContent = cur().kind === 'breath' ? Math.ceil(left) : fmt(left);
  const steps = P.plan.steps, done = steps.slice(0, P.idx).reduce((a, s) => a + (s.secs || 45), 0) + ((cur().secs || 0) - (left || 0));
  $('pProg').style.width = Math.min(100, 100 * done / steps.reduce((a, s) => a + (s.secs || 45), 0)) + '%';
}
function drawStep() {
  if (!P) return;
  const s = cur(), n = P.plan.steps[P.idx + 1];
  $('pl').dataset.k = s.kind;
  const timed = !!s.secs, isBreath = s.kind === 'breath';
  let kind = KIND[s.kind] + (s.kind === 'exercise' ? ` · giro ${s.round} di ${s.rounds}` : '');
  if (isBreath) kind = `${esc(P.plan.title)} · ${s.cycle} di ${s.cycles}`;
  $('pMid').innerHTML = isBreath
    ? `<div class="plKind">${kind}</div><div class="orb" id="orb"></div><h2 class="plLabel">${esc(s.label)}</h2><div class="num plTarget" id="pT"></div>`
    : `<div class="plKind">${esc(kind)}</div><h2 class="plLabel">${esc(s.label)}</h2>
      ${timed ? '<div class="num plBig" id="pT"></div>' : `<div class="num plTarget">${esc(s.target)}</div><div class="plKind">ripetizioni, con calma e buona tecnica</div>`}
      ${s.note ? `<p class="plNote">${esc(s.note)}</p>` : ''}
      ${P.mode === 'seduta' && !wakeOk && (s.kind === 'run' || s.kind === 'walk') ? '<p class="plNote small" style="opacity:.75">Se lo schermo si spegne, al ritorno il tempo viene recuperato. Per la voce continua, metti il blocco automatico su «Mai».</p>' : ''}`;
  if (isBreath) {
    const o = $('orb'), sc = s.phase === 'in' ? 1 : s.phase === 'out' ? .55 : null;
    const prev = P.plan.steps[P.idx - 1];
    const from = prev ? (prev.phase === 'in' ? 1 : prev.phase === 'out' ? .55 : (P.lastScale || .55)) : .55;
    o.style.transition = 'none'; o.style.transform = `scale(${from})`;
    if (sc != null) { void o.offsetWidth; o.style.transition = `transform ${s.secs}s ease-in-out`; o.style.transform = `scale(${sc})`; P.lastScale = sc; }
    else P.lastScale = from;
  }
  $('pNext').textContent = n ? 'Poi: ' + n.label + (n.secs ? ' · ' + fmt(n.secs) : n.target ? ' · ' + n.target : '') : 'Ultimo passo';
  $('pGo').textContent = !timed && !P.paused ? 'Fatto' : P.paused ? (P.endAt === 0 && P.remaining === (s.secs || null) && P.idx === 0 ? 'Inizia' : 'Riprendi') : 'Pausa';
  updTime(P.paused || !P.endAt ? P.remaining : (P.endAt - Date.now()) / 1000);
}
function finish() {
  clearInterval(timer); wakeOff();
  const { mode, plan } = P; P = null;
  $('pl').classList.remove('on'); document.body.style.overflow = '';
  const d = L.localDate(new Date()), dur = Math.round(L.estSecs(plan.steps) / 60);
  if (mode === 'seduta' || mode === 'libreria') { speak(mode === 'seduta' ? 'Seduta finita. Ottimo lavoro.' : 'Allenamento finito. Bravo.'); if (mode === 'seduta') state.active = null; save(); feedbackSheet(plan, mode); }
  else { speak(mode === 'breath' ? 'Fatto. Torna al respiro normale.' : 'Stretching finito.'); state.log = [...state.log, { t: mode === 'breath' ? 'respiro' : 'stretch', d, min: 0, dur, name: plan.title }]; save(); }
  render();
}
function closePlayer() {
  if (!P) return;
  if (!P.paused && P.endAt) { P.remaining = (P.endAt - Date.now()) / 1000; }
  P.paused = true; persist();
  clearInterval(timer); wakeOff(); try { speechSynthesis.cancel(); } catch (e) { }
  P = null; $('pl').classList.remove('on'); document.body.style.overflow = ''; render();
}
$('pGo').onclick = () => {
  if (!P) return; const s = cur();
  audioUnlock();
  if (!s.secs && !P.paused) return go(P.idx + 1);
  if (P.paused) { P.paused = false; if (P.remaining) P.endAt = Date.now() + P.remaining * 1000; wakeOn(); announce(); }
  else { P.remaining = (P.endAt - Date.now()) / 1000; P.endAt = 0; P.paused = true; try { speechSynthesis.cancel(); } catch (e) { } }
  drawStep(); persist();
};
$('pSkip').onclick = () => P && go(P.idx + 1);
$('pBack').onclick = () => P && go(P.idx - 1);
$('pClose').onclick = closePlayer;

// blocco anti-tocco: tieni premuto 1,5 s
let holdT = null, holdStart = 0;
$('pLock').onclick = () => $('lock').classList.add('on');
const lockEl = $('lock');
const holdEnd = () => { cancelAnimationFrame(holdT); holdT = null; $('hold').style.setProperty('--p', '0%'); };
lockEl.addEventListener('pointerdown', e => {
  e.preventDefault(); holdStart = performance.now();
  const f = () => { const p = Math.min(1, (performance.now() - holdStart) / 1500); $('hold').style.setProperty('--p', p * 100 + '%');
    if (p >= 1) { holdEnd(); lockEl.classList.remove('on'); } else holdT = requestAnimationFrame(f); };
  holdT = requestAnimationFrame(f);
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => lockEl.addEventListener(ev, holdEnd));
lockEl.addEventListener('contextmenu', e => e.preventDefault());

// schermo spento o app in background
document.addEventListener('visibilitychange', () => {
  if (!P) return;
  if (document.hidden) { hiddenAt = Date.now(); if (P.mode === 'seduta') persist(); return; }
  const away = Date.now() - hiddenAt;
  if (hiddenAt && away > 15 * 60 * 1000 && !P.paused && P.endAt) {
    // fuori per più di 15 minuti (es. una chiamata): metti in pausa dov'eri
    P.remaining = Math.max(1, (P.endAt - hiddenAt) / 1000); P.endAt = 0; P.paused = true; drawStep(); persist();
  } else if (!P.paused && P.endAt) { wakeOn(); tick(); }
  hiddenAt = 0;
});
window.addEventListener('pagehide', () => { if (P && P.mode === 'seduta') persist(); });

$('qWalk').onclick = walkSheet; $('qBreath').onclick = breathSheet; $('qStretch').onclick = stretchSheet;
$('bBackup').onclick = backupSheet;
$('bVoice').onclick = () => {
  const order = tts ? ['iphone', 'claude', 'off'] : ['iphone', 'off'];
  state.voiceMode = order[(order.indexOf(vmode()) + 1) % order.length]; delete state.voiceOff; save(); render();
  audioUnlock(); if (state.voiceMode !== 'off') speak('Prova voce. Corri.');
};
$('qLib').onclick = libSheet;

// avvio
if (!window.claude && 'serviceWorker' in navigator && location.protocol === 'https:') {
  try { navigator.serviceWorker.register('sw.js').catch(() => { }); } catch (e) { }
}
const local = lsGet();
if (valid(local)) state = local;
try { localStorage.setItem(LS + '.t', '1'); localStorage.removeItem(LS + '.t'); where = 'local'; } catch (e) { }
render();
connect();
if ('speechSynthesis' in window) try { speechSynthesis.onvoiceschanged = () => { voice = null; }; } catch (e) { }
}
