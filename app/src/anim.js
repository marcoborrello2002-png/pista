// Figurina animata: scheletro 2D, pose a fotogrammi chiave, cinematica inversa a ogni fotogramma
// (mani e piedi appoggiati restano fermi). Vista laterale (guarda a destra) e vista frontale.
(function (root) {
  const R = Math.PI / 180, deg = r => r / R;
  const LEN = { torso: 54, neck: 11, head: 12, arm: 29, fore: 27, thigh: 40, shin: 38, foot: 13 };
  const up = (p, l, a) => [p[0] + l * Math.sin(a * R), p[1] - l * Math.cos(a * R)];
  const dn = (p, l, a) => [p[0] + l * Math.sin(a * R), p[1] + l * Math.cos(a * R)];

  // Catena a due segmenti da P verso T (angoli "verso il basso"); bend ±1 sceglie il lato del gomito/ginocchio
  function ik(P, T, l1, l2, bend) {
    const vx = T[0] - P[0], vy = T[1] - P[1], d = Math.max(0.01, Math.min(Math.hypot(vx, vy), l1 + l2 - 0.01));
    const base = Math.atan2(vx, vy), c = Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)));
    const a1 = base + bend * Math.acos(c), E = [P[0] + l1 * Math.sin(a1), P[1] + l1 * Math.cos(a1)];
    return [deg(a1), deg(Math.atan2(T[0] - E[0], T[1] - E[1]))];
  }

  // ---- vista laterale ----
  // t busto, n collo, h testa: 0 = su, + = avanti. a1/a2 braccio, l1/l2 gamba: 0 = giù, + = avanti. b = arto lontano.
  // Vincoli facoltativi: hand/handB/foot/footB = [x, y] da raggiungere; elbow/elbowB/knee/kneeB = lato della piega (±1).
  const BASE = { x: 0, y: -14, t: 0, n: 0, h: 0, a1: 0, a2: 0, l1: 0, l2: 0, f: null, fb: null, face: 1 };
  function resolve(p) {
    const P = { ...BASE, ...p };
    ['a1', 'a2', 'l1', 'l2'].forEach(k => { if (P[k + 'b'] == null) P[k + 'b'] = P[k]; });
    const H = [P.x, P.y], S = up(H, LEN.torso, P.t);
    if (P.hand) [P.a1, P.a2] = ik(S, P.hand, LEN.arm, LEN.fore, P.elbow ?? -1);
    if (P.handB) [P.a1b, P.a2b] = ik(S, P.handB, LEN.arm, LEN.fore, P.elbowB ?? P.elbow ?? -1);
    else if (P.hand && p.a1b == null) { P.a1b = P.a1; P.a2b = P.a2; }
    if (P.foot) [P.l1, P.l2] = ik(H, P.foot, LEN.thigh, LEN.shin, P.knee ?? 1);
    if (P.footB) [P.l1b, P.l2b] = ik(H, P.footB, LEN.thigh, LEN.shin, P.kneeB ?? P.knee ?? 1);
    else if (P.foot && p.l1b == null) { P.l1b = P.l1; P.l2b = P.l2; }
    return P;
  }
  function side(pose) {
    const P = resolve(pose), H = [P.x, P.y];
    const S = up(H, LEN.torso, P.t), N = up(S, LEN.neck, P.n), C = up(N, LEN.head, P.h);
    const limb = (a1, a2, l1, l2, f) => {
      const E = dn(S, LEN.arm, a1), K = dn(H, LEN.thigh, l1), A = dn(K, LEN.shin, l2);
      return { E, W: dn(E, LEN.fore, a2), K, A, T: dn(A, LEN.foot, f == null ? l2 + 90 : f) };
    };
    const near = limb(P.a1, P.a2, P.l1, P.l2, P.f), far = limb(P.a1b, P.a2b, P.l1b, P.l2b, P.fb ?? P.f);
    const fx = Math.cos(P.h * R) * P.face, fy = Math.sin(P.h * R) * P.face;
    const eye = [C[0] + 6 * fx + 2 * Math.sin(P.h * R), C[1] + 6 * fy - 2 * Math.cos(P.h * R)];
    const chin = [C[0] + 8 * fx - 8 * Math.sin(P.h * R), C[1] + 8 * fy + 8 * Math.cos(P.h * R)];
    return { P, H, S, N, C, near, far, eye, chin };
  }

  // ---- vista frontale ----
  // x, y = bacino. lean = busto inclinato di lato, tilt = testa di lato, rot = testa girata (−1..1), shrug = spalle su (−) / giù (+).
  // ar/al = braccia aperte (0 giù, 90 orizzontali, 180 in alto), er/el = piega del gomito (+ verso l'interno).
  // lr/ll = gambe aperte, kr/kl = ginocchia piegate in fuori. rz = rotazione di tutta la figura (per il plank laterale).
  function front(pose) {
    const P = { x: 0, y: -14, lean: 0, tilt: 0, rot: 0, shrug: 0, nod: 0, ar: 8, al: 8, er: 0, el: 0, lr: 4, ll: 4, kr: 0, kl: 0, rz: 0, ...pose };
    const pel = [P.x, P.y], mid = up(pel, 50, P.lean);
    const sw = [Math.cos(P.lean * R), Math.sin(P.lean * R)];
    const Rsh = [mid[0] + 22 * sw[0], mid[1] + 22 * sw[1] + P.shrug], Lsh = [mid[0] - 22 * sw[0], mid[1] - 22 * sw[1] + P.shrug];
    const neckTop = up(mid, 13, P.lean + P.tilt * 0.45), C = up(neckTop, LEN.head + 1 - P.nod, P.lean + P.tilt);
    const arm = (s, a, e, sg) => { const E = dn(s, 28, (a + P.lean * sg) * sg); return { E, W: dn(E, 26, (a + e + P.lean * sg) * sg) }; };
    const leg = (hx, a, k, sg) => { const hip = [P.x + hx, P.y], K = dn(hip, 40, (a + k) * sg); return { hip, K, A: dn(K, 38, (a - k) * sg) }; };
    return { P, pel, mid, Rsh, Lsh, neckTop, C, R: arm(Rsh, P.ar, P.er, 1), L: arm(Lsh, P.al, P.el, -1), RL: leg(9, P.lr, P.kr, 1), LL: leg(-9, P.ll, P.kl, -1) };
  }

  // ---- tempo ----
  const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * t); // sinusoidale: niente scatti agli estremi
  function lerp(a, b, k) {
    if (Array.isArray(a) && Array.isArray(b)) return a.map((v, i) => v + (b[i] - v) * k);
    if (typeof a === 'number' && typeof b === 'number') return a + (b - a) * k;
    return k < 0.5 ? a : b;
  }
  // valori di partenza per le chiavi che una posa non specifica (così due pose si fondono senza salti)
  const DEF = { x: 0, y: -14, t: 0, n: 0, h: 0, a1: 0, a2: 0, l1: 0, l2: 0, face: 1, lean: 0, tilt: 0, rot: 0, shrug: 0, nod: 0, ar: 8, al: 8, er: 0, el: 0, lr: 4, ll: 4, kr: 0, kl: 0, rz: 0 };
  const val = (p, key) => p[key] ?? DEF[key] ?? (key.endsWith('b') && DEF[key.slice(0, -1)] != null ? (p[key.slice(0, -1)] ?? DEF[key.slice(0, -1)]) : undefined);
  function lerpPose(a, b, k) {
    const out = {};
    new Set([...Object.keys(a), ...Object.keys(b)]).forEach(key => {
      const va = val(a, key), vb = val(b, key);
      out[key] = lerp(va ?? vb, vb ?? va, k);
    });
    return out;
  }
  // frames: [{p: posa, d: secondi per andare alla prossima, hold: secondi fermo}] in ciclo
  function poseAt(anim, time) {
    const fr = anim.frames, total = fr.reduce((s, f) => s + (f.d ?? 1) + (f.hold ?? 0), 0);
    let t = ((time % total) + total) % total;
    for (let i = 0; i < fr.length; i++) {
      const f = fr[i], next = fr[(i + 1) % fr.length], d = f.d ?? 1, hold = f.hold ?? 0;
      if (t < hold) return f.p;
      t -= hold;
      if (t < d) return lerpPose(f.p, next.p, (anim.linear ? (x => x) : ease)(t / d));
      t -= d;
    }
    return fr[0].p;
  }

  // ---- disegno ----
  const f1 = v => v.toFixed(1);
  const line = (a, b, w, c, o = 1) => `<line x1="${f1(a[0])}" y1="${f1(a[1])}" x2="${f1(b[0])}" y2="${f1(b[1])}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${o}"/>`;
  function propsSvg(props, col) {
    return (props || []).map(p => {
      const c = col.prop;
      if (p.type === 'wall') return `<rect x="${p.x}" y="-130" width="10" height="200" rx="2" fill="${c}"/>`;
      if (p.type === 'bench') { const top = p.y, h = 8; return `<rect x="${p.x}" y="${top}" width="${p.w}" height="${h}" rx="3" fill="${c}"/><rect x="${p.x + 5}" y="${top + h}" width="5" height="${68 - top - h}" fill="${c}"/><rect x="${p.x + p.w - 10}" y="${top + h}" width="5" height="${68 - top - h}" fill="${c}"/>`; }
      if (p.type === 'chair') { const s = p.y; return `<rect x="${p.x}" y="${s}" width="36" height="6" rx="2" fill="${c}"/><rect x="${p.x}" y="${s - 50}" width="6" height="56" rx="2" fill="${c}"/><rect x="${p.x + 2}" y="${s + 6}" width="4" height="${62 - s}" fill="${c}"/><rect x="${p.x + 30}" y="${s + 6}" width="4" height="${62 - s}" fill="${c}"/>`; }
      if (p.type === 'bar') return `<line x1="${p.x1}" y1="${p.y}" x2="${p.x2}" y2="${p.y}" stroke="${c}" stroke-width="6" stroke-linecap="round"/><line x1="${p.x2}" y1="${p.y}" x2="${p.x2}" y2="68" stroke="${c}" stroke-width="5"/>`;
      if (p.type === 'step') return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${68 - p.y}" rx="2" fill="${c}"/>`;
      if (p.type === 'mat') return `<rect x="${p.x}" y="65" width="${p.w}" height="4" rx="2" fill="${c}" opacity=".8"/>`;
      return '';
    }).join('');
  }
  function sideSvg(g, col, o, nose) {
    const W = 9, lim = (L, op) => line(g.S, L.E, W, col.body, op) + line(L.E, L.W, W - 1, col.body, op) + line(g.H, L.K, W + 1, col.body, op) + line(L.K, L.A, W, col.body, op) + line(L.A, L.T, W - 2, col.body, op);
    return lim(g.far, .4 * o) + line(g.H, g.S, 13, col.body, o) + line(g.S, g.N, 8, col.body, o) + lim(g.near, o)
      + `<circle cx="${f1(g.C[0])}" cy="${f1(g.C[1])}" r="${LEN.head}" fill="${col.body}" opacity="${o}"/>`
      + (o === 1 ? `<circle cx="${f1(g.eye[0])}" cy="${f1(g.eye[1])}" r="2.2" fill="${col.bg}"/>` : '')
      + (nose ? (() => { const h = g.P.h * R, fx = Math.cos(h) * g.P.face, fy = Math.sin(h) * g.P.face, ux = Math.sin(h), uy = -Math.cos(h);
        const tip = [g.C[0] + 16 * fx - 1 * ux, g.C[1] + 16 * fy - 1 * uy], b1 = [g.C[0] + 10 * fx + 3 * ux, g.C[1] + 10 * fy + 3 * uy], b2 = [g.C[0] + 10 * fx - 5 * ux, g.C[1] + 10 * fy - 5 * uy];
        return `<path d="M${f1(b1[0])} ${f1(b1[1])} L${f1(tip[0])} ${f1(tip[1])} L${f1(b2[0])} ${f1(b2[1])} Z" fill="${col.body}" opacity="${o}"/>`; })() : '');
  }
  function frontSvg(g, col, o) {
    const P = g.P, W = 9;
    let s = line(g.RL.hip, g.RL.K, 11, col.body, o) + line(g.RL.K, g.RL.A, 10, col.body, o) + line(g.LL.hip, g.LL.K, 11, col.body, o) + line(g.LL.K, g.LL.A, 10, col.body, o)
      + `<path d="M${f1(g.Lsh[0])} ${f1(g.Lsh[1])} L${f1(g.Rsh[0])} ${f1(g.Rsh[1])} L${f1(P.x + 14)} ${f1(P.y + 3)} L${f1(P.x - 14)} ${f1(P.y + 3)} Z" fill="${col.body}" stroke="${col.body}" stroke-width="8" stroke-linejoin="round" opacity="${o}"/>`
      + line(g.Rsh, g.R.E, W, col.body, o) + line(g.R.E, g.R.W, W - 1, col.body, o) + line(g.Lsh, g.L.E, W, col.body, o) + line(g.L.E, g.L.W, W - 1, col.body, o)
      + line(g.mid, g.neckTop, 9, col.body, o) + `<circle cx="${f1(g.C[0])}" cy="${f1(g.C[1])}" r="${LEN.head + 1}" fill="${col.body}" opacity="${o}"/>`;
    if (o === 1) {
      const a = (P.lean + P.tilt) * R, ex = [Math.cos(a), Math.sin(a)], c = [g.C[0] + P.rot * 6 * ex[0], g.C[1] + P.rot * 6 * ex[1]];
      [-4, 4].forEach(k => { if (Math.abs(P.rot) < 0.85 || k * P.rot > 0) s += `<circle cx="${f1(c[0] + k * ex[0] + Math.sin(a))}" cy="${f1(c[1] + k * ex[1] - Math.cos(a))}" r="1.8" fill="${col.bg}"/>`; });
    }
    return P.rz ? `<g transform="rotate(${P.rz} ${P.x} 64)">${s}</g>` : s;
  }
  function figure(anim, p, col, o) { return anim.view === 'front' ? frontSvg(front(p), col, o) : sideSvg(side(p), col, o, anim.nose); }

  function draw(anim, time, col) {
    let s = `<line x1="-260" y1="68" x2="260" y2="68" stroke="${col.ground}" stroke-width="2"/>` + propsSvg(anim.props, col);
    if (anim.ghost != null) s += figure(anim, anim.frames[anim.ghost].p, col, 0.22);
    const p = poseAt(anim, time);
    s += figure(anim, p, col, 1);
    if (anim.arrows) s += anim.arrows.map(a => `<path d="${a}" fill="none" stroke="${col.acc}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
    if (anim.mark && anim.view !== 'front') { const m = anim.mark(side(p)); s += `<circle cx="${f1(m[0])}" cy="${f1(m[1])}" r="6" fill="none" stroke="${col.acc}" stroke-width="2.5"/>`; }
    return s;
  }

  // Inquadratura automatica (vista laterale): rettangolo che contiene la figura in tutto il ciclo
  function fit(anim) {
    if (anim.viewBox) return anim.viewBox;
    if (anim.view === 'front') return '-110 -125 220 205';
    const total = anim.frames.reduce((s, f) => s + (f.d ?? 1) + (f.hold ?? 0), 0);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    const add = p => { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); };
    for (let i = 0; i <= 24; i++) {
      const g = side(poseAt(anim, total * i / 24));
      [g.H, g.S, g.N, g.C, g.near.E, g.near.W, g.near.K, g.near.A, g.near.T, g.far.W, g.far.T].forEach(add);
      add([g.C[0], g.C[1] - LEN.head]);
    }
    (anim.props || []).forEach(p => { if (p.type === 'wall') { add([p.x + 10, y0]); } else if (p.type === 'bench' || p.type === 'step') { add([p.x, p.y]); add([p.x + p.w, p.y]); } else if (p.type === 'chair') { add([p.x, p.y - 50]); add([p.x + 36, p.y]); } else if (p.type === 'bar') { add([p.x1, p.y]); add([p.x2, p.y]); } });
    y1 = Math.max(y1, 70);
    const pad = 16, h = Math.max(70, y1 - y0 + pad * 2), w = Math.max(h * 1.25, x1 - x0 + pad * 2), cx = (x0 + x1) / 2;
    return `${f1(cx - w / 2)} ${f1(y1 + pad - h + 4)} ${f1(w)} ${f1(h)}`;
  }

  // Monta un'animazione in un elemento <svg>; restituisce la funzione per fermarla.
  function mount(svg, anim, colors) {
    const col = Object.assign({ body: '#fff', bg: '#1c1f24', ground: 'rgba(255,255,255,.35)', prop: 'rgba(255,255,255,.28)', acc: '#ffb199' }, colors || {});
    svg.setAttribute('viewBox', anim._vb || (anim._vb = fit(anim)));
    const reduce = root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0, alive = true; const t0 = performance.now();
    const frame = now => { if (!alive) return; svg.innerHTML = draw(anim, reduce ? 0 : (now - t0) / 1000, col); if (!reduce) raf = requestAnimationFrame(frame); };
    frame(t0);
    return () => { alive = false; cancelAnimationFrame(raf); };
  }

  const api = { side, front, resolve, ik, poseAt, draw, mount, lerpPose, fit, LEN };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Fig = api;
})(typeof window !== 'undefined' ? window : globalThis);
