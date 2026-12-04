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
  renderDaily(now); renderRecap(now); renderForma(now); renderWeight(); renderSteps(now);
  $('bVoice').textContent = { iphone: 'Voce: iPhone', claude: 'Voce: Claude', off: 'Voce: spenta' }[vmode()];
  noteSave();
}


// ---------- v3: ogni giorno, riepilogo, forma, peso, passi ----------
const fmtN = n => n == null ? '–' : n.toLocaleString('it-IT');
function spark(vals, cls) {
  if (vals.length < 2) return '';
  const mn = Math.min(...vals), mx = Math.max(...vals), r = mx - mn || 1;
  const pts = vals.map((v, i) => `${(i / (vals.length - 1)) * 100},${28 - ((v - mn) / r) * 24}`).join(' ');
  return `<svg class="spark ${cls || ''}" viewBox="0 0 100 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/></svg>`;
}
function startLib(goal, mins) {
  const w = L.libraryWorkout(goal, mins, state, D, { equip: state.lastEquip });
  openPlayer('libreria', w, 0, w.steps[0].secs, false);
}
function renderDaily(now) {
  const today = L.localDate(now), done = g => state.log.some(e => e.t === 'libreria' && e.goal === g && e.d === today);
  $('daily').innerHTML = [['cervicale', 'Cervicale', 'collo, scapole, dorso'], ['elasticita', 'Elasticità', 'allungamenti principali']].map(([g, t, d]) =>
    `<button class="day ${done(g) ? 'ok' : ''}" data-dg="${g}"><b>${t} · 10'</b><span class="small mut">${done(g) ? 'fatto oggi' : d}</span></button>`).join('');
  $('daily').querySelectorAll('[data-dg]').forEach(b => b.onclick = () => startLib(b.dataset.dg, 10));
}
function renderRecap(now) {
  const r = L.weekRecap(state, now), el = $('recap');
  if (!r || state.recapSeen === r.from) { el.hidden = true; return; }
  el.hidden = false;
  const rows = [[r.minutes + "'", 'minuti di corsa e cammino'], [r.sessions, r.sessions === 1 ? 'seduta' : 'sedute'], [r.stretch, 'allungamenti e cervicale']];
  if (r.stepsAvg != null) rows.push([fmtN(r.stepsAvg), 'passi al giorno']);
  if (r.weightDelta != null) rows.push([(r.weightDelta > 0 ? '+' : '') + r.weightDelta.toLocaleString('it-IT') + ' kg', 'peso']);
  const msg = r.minutes >= 150 ? 'Obiettivo dei 150 minuti raggiunto. Ottimo.' : r.sessions >= 2 ? 'Due sedute fatte: la costanza è quello che conta.' : 'Questa settimana si riparte: anche una seduta e qualche camminata fanno la differenza.';
  el.innerHTML = `<p class="mut small" style="margin:0">Settimana dal ${esc(dlabel(r.from))} al ${esc(dlabel(r.to))}</p><h2>La tua settimana</h2>
    <div class="rc">${rows.map(([n, t]) => `<div><span class="num">${esc(n)}</span><span class="small mut">${esc(t)}</span></div>`).join('')}</div>
    <p style="margin:10px 0 12px">${msg}</p><button class="btn" id="rcOk">Ok, chiudi</button>`;
  $('rcOk').onclick = () => { state.recapSeen = r.from; save(); render(); };
}
function renderForma(now) {
  const f = L.formaScore(state, D, now), t = L.autoTest(state, D, now), hist = (state.forma || []).map(x => x.score);
  const prev = (state.forma || []).filter(x => x.w <= L.localDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 28))).pop();
  const delta = prev ? f.score - prev.score : null;
  const coreTxt = t.core.secs ? `${t.core.name} (${t.core.target})` : t.core.name;
  const rows = [['Corsa più lunga', t.runMax ? fmt(t.runMax).replace(/:00$/, '') + ' min di fila' : 'ancora da fare'], ['Gambe', t.legs], ['Spinta', t.push], ['Addome', coreTxt], ['Schiena', t.back],
    ['Allungamenti in 4 settimane', t.stretch4w + (t.stretch4w === 1 ? ' volta' : ' volte')], ['Passi medi', t.stepsAvg != null ? fmtN(t.stepsAvg) + ' al giorno' : 'collega Salute']];
  const part = (n, v) => `<div class="pp"><span class="small">${n}</span><div class="bar"><i style="width:${Math.round(v * 100)}%"></i></div></div>`;
  $('forma').innerHTML = `<div class="fh"><div><span class="num big">${f.score}</span><span class="mut small"> su 100</span><br><span class="small ${delta > 0 ? 'up' : 'mut'}">${delta == null ? 'Si aggiorna da sola con quello che fai' : (delta >= 0 ? '+' : '') + delta + ' rispetto a 4 settimane fa'}</span></div>${spark(hist, 'tar')}</div>
    <div class="parts">${part('Forza', f.parts.strength)}${part('Corsa', f.parts.run)}${part('Costanza', f.parts.consistency)}${part('Elasticità', f.parts.flex)}</div>
    <p class="mut small" style="margin:14px 0 4px">Il tuo test di forma, compilato dall'app</p>
    <table class="tt">${rows.map(([a, b]) => `<tr><td>${a}</td><td>${esc(b)}</td></tr>`).join('')}</table>`;
}
function renderWeight() {
  const ws = state.weights || [], t = L.weightTrend(ws);
  $('peso').innerHTML = t ? `<div class="fh"><div><span class="num big">${t.trend.toLocaleString('it-IT')}</span><span class="mut small"> kg di tendenza</span><br>
      <span class="small ${t.lostPct > 0 ? 'up' : 'mut'}">${t.lostPct > 0 ? '−' + t.lostPct.toLocaleString('it-IT') + '% dall\'inizio' : 'Partenza: ' + t.start.toLocaleString('it-IT') + ' kg'}</span></div>${spark(ws.map(x => x.kg), 'sl')}</div>
      <p class="small" style="margin:12px 0 4px">Traguardo 5%: <b>${t.target.toLocaleString('it-IT')} kg</b> · ${t.toTargetPct}% della strada</p><div class="bar"><i style="width:${t.toTargetPct}%"></i></div>
      <p class="mut small">Ultima pesata ${esc(dlabel(ws[ws.length - 1].d))}: ${t.last.toLocaleString('it-IT')} kg. La tendenza smussa gli sbalzi di tutti i giorni.</p>
      <button class="btn" id="bW">Pesati</button>`
    : `<p style="margin-top:0">Pesati una volta a settimana, la mattina appena alzato. L'app mostra la tendenza e il traguardo del 5%, il primo traguardo che fa davvero bene alla salute.</p><button class="btn" id="bW">Prima pesata</button>`;
  $('bW').onclick = weightSheet;
}
function weightSheet() {
  const last = (state.weights || []).slice(-1)[0];
  sheet(`<h3>Pesata di oggi</h3><p class="mut small">Meglio sempre alla stessa ora, la mattina. Resta solo su questo telefono.</p>
    <div style="display:flex;gap:10px;align-items:center;margin:14px 0"><input id="kg" type="text" inputmode="decimal" placeholder="${last ? esc(last.kg.toLocaleString('it-IT')) : '85,0'}" style="font:600 28px/1 Barlow,sans-serif;width:140px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink)"><span class="num" style="font-size:24px">kg</span></div>
    <button class="btn main" id="kgOk">Salva</button><p class="small" id="kgMsg"></p>`);
  $('kg').focus();
  $('kgOk').onclick = () => {
    const before = (state.weights || []).length, prevSame = (state.weights || []).some(x => x.d === L.localDate(new Date()));
    const ns = L.addWeight(state, $('kg').value, new Date());
    if (ns === state) { $('kgMsg').textContent = 'Scrivi un peso valido, per esempio 84,6.'; return; }
    state = ns; save(); render(); closeSheet();
  };
}
function renderSteps(now) {
  const wk = L.stepsWeek(state, now), today = wk[wk.length - 1], mx = Math.max(10000, ...wk.map(x => x.steps)), any = wk.some(x => x.has);
  $('passi').innerHTML = (any ? `<div class="fh"><div><span class="num big">${fmtN(today.has ? today.steps : null)}</span><span class="mut small"> passi oggi</span>${today.km ? `<br><span class="small mut">${today.km.toLocaleString('it-IT')} km</span>` : ''}</div></div>
      <div class="bars" style="--goal:${Math.round(8000 / mx * 100)}%">${wk.map(x => `<div><i style="height:${Math.round(x.steps / mx * 100)}%" class="${x.steps >= 8000 ? 'hit' : ''}"></i></div>`).join('')}</div>
      <div class="blabels">${wk.map(x => `<span>${DAYS[new Date(...x.d.split('-').map((v, i) => i === 1 ? v - 1 : +v)).getDay()]}</span>`).join('')}</div>
      <p class="mut small">La linea è a 8.000 passi. I passi non contano nei 150 minuti: quelli sono per la camminata veloce.</p>`
    : `<p style="margin-top:0">I passi arrivano dall'app Salute dell'iPhone tramite un Comando Rapido. Si imposta una volta sola, ci vogliono 5 minuti.</p>`)
    + `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="bImp">Importa da Salute</button><button class="btn" id="bHow">${any ? 'Come funziona' : 'Impostalo ora'}</button></div><p class="small" id="impMsg"></p>`;
  $('bImp').onclick = importSteps; $('bHow').onclick = howSheet;
}
function applySteps(text, where) {
  const list = L.parseHealth(text, new Date());
  if (!list.length) { $(where).textContent = 'Non trovo passi negli appunti. Hai eseguito il comando "Pista passi"?'; return false; }
  state = L.mergeSteps(state, list); state = L.recordForma(state, D, new Date()); save(); render();
  const m = $(where); if (m) m.textContent = `Importati ${list.length} ${list.length === 1 ? 'giorno' : 'giorni'} di passi.`;
  return true;
}
function importSteps() {
  if (navigator.clipboard && navigator.clipboard.readText) navigator.clipboard.readText().then(t => applySteps(t, 'impMsg'), () => howSheet(true));
  else howSheet(true);
}
function howSheet(pasteFirst) {
  sheet(`<h3>Passi da Salute</h3>
    ${pasteFirst === true ? '<p class="small">Non riesco a leggere gli appunti: incolla qui il testo copiato dal comando.</p>' : ''}
    <textarea id="hp" placeholder="Incolla qui (tieni premuto → Incolla)"></textarea><button class="btn" id="hpOk" style="margin-top:8px">Importa</button><p class="small" id="hpMsg"></p>
    <p class="mut small">Una volta sola, nell'app <b>Comandi</b> dell'iPhone. I nomi delle voci possono cambiare un po' tra le versioni di iOS.</p>
    <ol class="how">
      <li>Tocca <b>+</b> e chiama il comando <b>Pista passi</b>.</li>
      <li>Aggiungi <b>Trova campioni di salute</b>: tipo <b>Passi</b>, filtro <b>Data inizio è negli ultimi 7 giorni</b>, <b>Raggruppa per: Giorno</b>.</li>
      <li>Aggiungi <b>Ripeti con ogni elemento</b>. Dentro: <b>Formatta data</b> con la <b>Data inizio</b> dell'elemento, formato personalizzato <b>yyyy-MM-dd</b>, poi <b>Testo</b>: la data formattata, un punto e virgola <b>;</b> e il <b>Valore</b> dell'elemento.</li>
      <li>Dopo il ripeti aggiungi <b>Combina testo</b> con <b>Nuove righe</b>, poi <b>Copia negli appunti</b>.</li>
      <li>Facoltativo: <b>Automazione → Ora del giorno</b>, per esempio alle 21:30, <b>Esegui subito</b> → Pista passi.</li>
      <li>Quando apri Pista tocca <b>Importa da Salute</b>, poi <b>Incolla</b>.</li>
    </ol>
    <p class="mut small"><b>Versione semplice</b>, solo i passi di oggi: Trova campioni di salute (Passi, Data inizio è oggi) → Calcola statistiche: Somma → Copia negli appunti.</p>`);
  $('hpOk').onclick = () => { if (applySteps($('hp').value, 'hpMsg')) setTimeout(closeSheet, 900); };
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
let energy = 'normale';
function startSheet(type, recType) {
  const E = [['stanco', 'Stanco', 'un giro in meno'], ['normale', 'Normale', 'come previsto'], ['carico', 'Carico', 'un giro in più']];
  sheet(`<h3>Come ti senti oggi?</h3><p class="mut small">La corsa resta quella del percorso: cambia solo il circuito.</p>
    <div class="seg dur" id="en">${E.map(([k, t, d]) => `<button data-e="${k}" aria-pressed="${k === energy}"><b>${t}</b><br><span class="small" style="font-weight:400">${d}</span></button>`).join('')}</div>
    <h3 style="margin-top:20px">Dove ti alleni?</h3><p class="mut">Serve per scegliere gli esercizi. Senza attrezzi va benissimo.</p>
    ${state.sessionsDone === 0 ? '<p class="small">Prima volta: corri piano, il ritmo giusto è quello in cui riesci ancora a parlare. Se non l\'hai già fatto, senti il medico prima di iniziare a correre.</p>' : ''}
    <div class="opts"><button class="opt" data-eq="0"><b>Ovunque, senza niente</b><span class="mut small">Solo corpo libero</span></button>
    <button class="opt" data-eq="1"><b>Parco con panchine o sbarra</b><span class="mut small">Aggiunge squat bulgaro, rematore alla sbarra e simili</span></button></div>
    <p class="mut small" style="margin-top:14px">Durante la seduta tieni il telefono acceso: col lucchetto in alto lo blocchi contro i tocchi in tasca.</p>`);
  $('sheetIn').querySelectorAll('[data-e]').forEach(b => b.onclick = () => {
    energy = b.dataset.e; $('en').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b));
  });
  $('sheetIn').querySelectorAll('[data-eq]').forEach(b => b.onclick = () => {
    closeSheet(); state.lastEquip = b.dataset.eq === '1';
    launch({ type, circuitOf: recType || type, equip: state.lastEquip, energy });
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
    if (lib) state = { ...state, log: [...state.log, { t: 'libreria', d: L.localDate(now), min: aer, dur: Math.round(L.estSecs(plan.steps) / 60), name: plan.title, moves, goal: plan.goal }] };
    else state = L.completeSession(state, aer, now, { type: plan.type, moves: L.sessionMoves(plan), runFb: hasRun ? runFb : undefined, runMax: plan.steps.reduce((m, x) => x.kind === 'run' ? Math.max(m, x.secs) : m, 0) });
    state = L.recordForma(state, D, now);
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
const FIG_BG = { run: '#b83f28', walk: '#2c4a6e', exercise: '#1c1f24', rest: '#3d434a', stretch: '#33506b' };
let figStop = null;
function figure(s, n) {
  // durante il recupero mostra il prossimo esercizio
  const target = s.kind === 'rest' && n && n.kind === 'exercise' ? n : s;
  const anim = window.ANIM && window.Fig && s.kind !== 'breath' ? ANIM.forName(target.label) : null;
  return { anim, cap: target !== s ? 'Prossimo: ' + target.label : '' };
}
function stopFig() { if (figStop) { figStop(); figStop = null; } }
function drawStep() {
  if (!P) return;
  const s = cur(), n = P.plan.steps[P.idx + 1], fg = figure(s, n);
  $('pl').dataset.k = s.kind;
  const timed = !!s.secs, isBreath = s.kind === 'breath';
  let kind = (s.tag || KIND[s.kind]) + (s.kind === 'exercise' && s.round ? ` · giro ${s.round} di ${s.rounds}` : '');
  if (isBreath) kind = `${esc(P.plan.title)} · ${s.cycle} di ${s.cycles}`;
  $('pMid').innerHTML = isBreath
    ? `<div class="plKind">${kind}</div><div class="orb" id="orb"></div><h2 class="plLabel">${esc(s.label)}</h2><div class="num plTarget" id="pT"></div>`
    : `${fg.anim ? `<svg class="fig" id="pFig" aria-hidden="true"></svg>${fg.cap ? `<div class="figCap">${esc(fg.cap)}</div>` : ''}` : ''}<div class="plKind">${esc(kind)}</div><h2 class="plLabel">${esc(s.label)}</h2>
      ${timed ? '<div class="num plBig" id="pT"></div>' : `<div class="num plTarget">${esc(s.target)}</div><div class="plKind">ripetizioni, con calma e buona tecnica</div>`}
      ${s.note ? `<p class="plNote">${esc(s.note)}</p>` : ''}
      ${P.mode === 'seduta' && !wakeOk && (s.kind === 'run' || s.kind === 'walk') ? '<p class="plNote small" style="opacity:.75">Se lo schermo si spegne, al ritorno il tempo viene recuperato. Per la voce continua, metti il blocco automatico su «Mai».</p>' : ''}`;
  stopFig();
  if (fg.anim && $('pFig')) figStop = Fig.mount($('pFig'), fg.anim, { bg: FIG_BG[s.kind] || '#1c1f24' });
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
  clearInterval(timer); wakeOff(); stopFig();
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
  clearInterval(timer); wakeOff(); stopFig(); try { speechSynthesis.cancel(); } catch (e) { }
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
state = L.recordForma(state, D, new Date());
// Importazione automatica dei passi dall'indirizzo: .../pista/?passi=<testo del Comando Rapido>
let urlImport = null;
try {
  const q = new URLSearchParams(location.search).get('passi');
  if (q) {
    const list = L.parseHealth(q, new Date());
    if (list.length) { state = L.mergeSteps(state, list); state = L.recordForma(state, D, new Date()); save(); urlImport = list.length; }
    history.replaceState(null, '', location.pathname + location.hash);
  }
} catch (e) { }
render();
if (urlImport) { const m = $('impMsg'); if (m) m.textContent = `Importati in automatico ${urlImport} giorni di passi da Salute.`; }
connect();
if ('speechSynthesis' in window) try { speechSynthesis.onvoiceschanged = () => { voice = null; }; } catch (e) { }
}
