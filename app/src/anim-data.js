// Animazioni degli esercizi. Ogni animazione è una serie di pose (vedi anim.js per gli angoli).
// I vincoli hand/foot tengono mani e piedi appoggiati mentre il corpo si muove.
(function (root) {
  const R = Math.PI / 180;
  const ST = (o) => ({ x: 0, y: -14, foot: [0, 64], f: 90, ...o });              // in piedi
  const SIT = (o) => ({ x: -14, y: 26, t: 0, foot: [24, 64], f: 90, a1: 25, a2: 80, ...o }); // seduto sulla sedia
  const CHAIR = [{ type: 'chair', x: -46, y: 30 }];
  const SUP = (o) => ({ x: 20, y: 60, t: -90, n: -90, h: -90, foot: [56, 64], knee: 1, a1: 90, a2: 90, ...o }); // supino, ginocchia piegate
  const SUPL = (o) => ({ x: 10, y: 60, t: -90, n: -90, h: -90, l1: 90, l2: 90, f: 180, a1: 90, a2: 90, ...o });  // supino, gambe tese
  const PRONE = (o) => ({ x: -10, y: 60, t: 90, n: 90, h: 95, l1: -90, l2: -90, f: -90, a1: -90, a2: -90, ...o }); // prono, testa a destra
  const MAT = (x = -95, w = 190) => [{ type: 'mat', x, w }];
  // vista dall'alto di una persona sdraiata (testa a sinistra)
  const TOPV = (o) => ({ x: 74, y: -14, rz: -90, lr: 3, ll: 3, ...o });
  // plank / piegamento: caviglie in A, corpo dritto inclinato di phi gradi sul terreno
  const PL = (A, phi, o) => ({ x: A[0] + 78 * Math.cos(phi * R), y: A[1] - 78 * Math.sin(phi * R), t: 90 - phi, n: 90 - phi, h: 95 - phi, foot: A, f: 15, ...o });
  // quadrupedia
  const QUAD = (o) => ({ x: -10, y: 24, t: 74, n: 74, h: 80, foot: [-48, 64], knee: 1, f: -90, hand: [42, 64], ...o });
  const rep = (a, b, d = 1.3, h1 = .2, h2 = .2) => [{ p: a, d, hold: h1 }, { p: b, d, hold: h2 }];
  const hold = (a, b, d = 2) => [{ p: a, d }, { p: b, d }]; // posizione tenuta con respiro
  const ZOOM_HEAD = '-75 -105 125 105';

  const A = {
    // ---------- gambe ----------
    sitstand: { props: CHAIR, frames: [
      { p: SIT({ foot: [18, 64], t: 4 }), d: .9, hold: .3 }, { p: SIT({ foot: [18, 64], t: 38, y: 22, a1: 60, a2: 70 }), d: .9 },
      { p: ST({ x: 14, foot: [18, 64], a1: 10, a2: 10 }), d: 1.1, hold: .4 }, { p: SIT({ foot: [18, 64], t: 38, y: 22, a1: 60, a2: 70 }), d: .9 }] },
    squat_half: { frames: rep(ST({ a1: 20, a2: 20 }), ST({ x: -14, y: 6, t: 24, a1: 70, a2: 70 })) },
    squat: { frames: rep(ST({ a1: 20, a2: 20 }), ST({ x: -24, y: 22, t: 42, a1: 85, a2: 85 }), 1.4) },
    squat_pause: { frames: rep(ST({ a1: 20, a2: 20 }), ST({ x: -24, y: 22, t: 42, a1: 85, a2: 85 }), 1.4, .3, 3) },
    deep_squat: { frames: hold(ST({ x: -16, y: 34, t: 30, a1: 60, a2: 110 }), ST({ x: -14, y: 36, t: 26, a1: 62, a2: 112 }), 2) },
    squat_jump: { frames: [
      { p: ST({ a1: 10, a2: 10 }), d: .7 }, { p: ST({ x: -22, y: 18, t: 40, a1: -30, a2: -20 }), d: .35 },
      { p: ST({ y: -30, foot: [0, 50], f: 60, a1: 160, a2: 170 }), d: .4 }, { p: ST({ x: -10, y: 2, t: 20, a1: 40, a2: 40 }), d: .6, hold: .2 }] },
    lunge_back: { frames: rep(ST({ foot: [8, 64], footB: [0, 64], a1: 10, a2: 10 }),
      ST({ x: -14, y: 18, t: -4, foot: [12, 64], footB: [-56, 62], kneeB: -1, fb: 20, a1: 10, a2: 10 }), 1.3, .3, .3) },
    bulgaro: { props: [{ type: 'bench', x: -105, y: 30, w: 44 }], frames: rep(
      ST({ x: -8, y: -12, t: 6, foot: [18, 64], footB: [-74, 28], kneeB: -1, fb: -40, a1: 10, a2: 10 }),
      ST({ x: -16, y: 18, t: 14, foot: [18, 64], footB: [-74, 28], kneeB: -1, fb: -40, a1: 20, a2: 20 }), 1.4) },
    pistol: { props: [{ type: 'bar', x1: 62, x2: 62, y: -60 }], frames: rep(
      ST({ foot: [0, 64], footB: [40, 52], a1: 70, a2: 70, hand: [60, -30], handB: [40, -10] }),
      ST({ x: -26, y: 30, t: 40, foot: [0, 64], footB: [56, 50], kneeB: -1, hand: [60, 0], handB: [52, 10] }), 1.8, .3, .3) },
    pistol_free: { frames: rep(ST({ foot: [0, 64], footB: [30, 54], a1: 80, a2: 80 }), ST({ x: -22, y: 22, t: 36, foot: [0, 64], footB: [52, 44], kneeB: -1, a1: 90, a2: 90 }), 1.8) },

    // ---------- spinta ----------
    pushup_wall: { props: [{ type: 'wall', x: 70 }], frames: rep(
      { x: -3.3, y: -9.3, t: 20, n: 20, h: 22, foot: [-30, 64], knee: -1, hand: [70, -50], f: 90 },
      { x: 11.3, y: -2.1, t: 32, n: 32, h: 34, foot: [-30, 64], knee: -1, hand: [70, -50], f: 90 }, 1.3) },
    pushup_high: { props: [{ type: 'bench', x: 36, y: 6, w: 60 }], frames: rep(PL([-60, 62], 34, { hand: [56, 6] }), PL([-60, 62], 24, { hand: [56, 6] }), 1.3) },
    pushup_low: { props: [{ type: 'bench', x: 34, y: 34, w: 60 }], frames: rep(PL([-72, 62], 28, { hand: [52, 34] }), PL([-72, 62], 16, { hand: [52, 34] }), 1.3) },
    pushup: { props: MAT(), frames: rep(PL([-81, 62], 24, { hand: [44, 64] }), PL([-81, 62], 11, { hand: [44, 64] }), 1.2) },
    pushup_slow: { props: MAT(), frames: [{ p: PL([-81, 62], 24, { hand: [44, 64] }), d: 3, hold: .3 }, { p: PL([-81, 62], 11, { hand: [44, 64] }), d: 1, hold: .2 }] },
    pushup_decline: { props: [{ type: 'bench', x: -108, y: 34, w: 44 }], frames: rep(PL([-84, 30], 10, { hand: [44, 64], h: 85 }), PL([-84, 30], -2, { hand: [44, 64], h: 95 }), 1.3) },

    // ---------- glutei ----------
    bridge: { props: MAT(-75, 160), frames: rep(SUP(), SUP({ x: 14, y: 36, t: -116, hand: [20, 64] }), 1.2, .3, .6) },
    bridge_pause: { props: MAT(-75, 160), frames: rep(SUP(), SUP({ x: 14, y: 36, t: -116, hand: [20, 64] }), 1.2, .3, 2) },
    bridge_single: { props: MAT(-75, 160), frames: rep(SUP({ footB: [56, 64], foot: null, l1: 60, l2: 95 }), SUP({ x: 14, y: 36, t: -116, footB: [56, 64], foot: null, l1: 116, l2: 116, hand: [20, 64] }), 1.3, .3, .6) },
    hipthrust: { props: [{ type: 'bench', x: -86, y: 22, w: 44 }], frames: rep(
      { x: -2, y: 58, t: -45, n: -60, h: -70, foot: [40, 64], knee: 1, hand: [-60, 20], elbow: 1 },
      { x: 8, y: 20, t: -86, n: -88, h: -90, foot: [40, 64], knee: 1, hand: [-60, 20], elbow: 1 }, 1.2, .3, .6) },
    hipthrust_single: { props: [{ type: 'bench', x: -86, y: 22, w: 44 }], frames: rep(
      { x: -2, y: 58, t: -45, n: -60, h: -70, footB: [40, 64], kneeB: 1, l1: 112, l2: 112, f: 200, hand: [-60, 20], elbow: 1 },
      { x: 8, y: 20, t: -86, n: -88, h: -90, footB: [40, 64], kneeB: 1, l1: 94, l2: 94, f: 180, hand: [-60, 20], elbow: 1 }, 1.3, .3, .6) },
    rdl_single: { frames: rep(ST({ a1: 0, a2: 0, l1b: 0, l2b: 0, footB: null }),
      ST({ x: 2, y: -12, t: 78, n: 78, h: 84, a1: 0, a2: 0, l1b: -78, l2b: -78, fb: 0, footB: null }), 1.6, .3, .4) },

    // ---------- addome ----------
    deadbug: { props: MAT(-75, 160), frames: [
      { p: { x: 20, y: 60, t: -90, n: -90, h: -90, l1: 180, l2: 90, a1: 180, a2: 180 }, d: 1.2, hold: .2 },
      { p: { x: 20, y: 60, t: -90, n: -90, h: -90, l1: 180, l2: 90, l1b: 98, l2b: 98, a1: 268, a2: 268, a1b: 180, a2b: 180 }, d: 1.2, hold: .4 },
      { p: { x: 20, y: 60, t: -90, n: -90, h: -90, l1: 180, l2: 90, a1: 180, a2: 180 }, d: 1.2, hold: .2 },
      { p: { x: 20, y: 60, t: -90, n: -90, h: -90, l1: 98, l2: 98, l1b: 180, l2b: 90, a1: 180, a2: 180, a1b: 268, a2b: 268 }, d: 1.2, hold: .4 }] },
    plank_fore: { props: MAT(), frames: hold(
      { x: 11, y: 49, t: 80, n: 80, h: 86, a1: 0, a2: 90, l1: -80, l2: -80, f: 10 }, { x: 11, y: 47.5, t: 81, n: 81, h: 87, a1: 0, a2: 90, l1: -79, l2: -79, f: 10 }) },
    plank: { props: MAT(), frames: hold(PL([-81, 62], 24, { hand: [44, 64] }), PL([-81, 62], 23, { hand: [44, 64] })) },
    plank_tap: { props: MAT(), frames: [
      { p: PL([-81, 62], 24, { hand: [44, 64], handB: [44, 64] }), d: .8, hold: .2 },
      { p: PL([-81, 62], 24, { hand: [30, 2], elbow: 1, handB: [44, 64] }), d: .8, hold: .3 }] },
    side_plank: { view: 'front', viewBox: '-120 -120 240 200', frames: hold(
      { x: 80, y: -14, rz: -68, lr: 0, ll: 0, ar: 165, al: 70, el: 90, tilt: 10 }, { x: 80, y: -14, rz: -70, lr: 0, ll: 0, ar: 170, al: 70, el: 90, tilt: 12 }) },
    hollow_tuck: { props: MAT(-75, 160), frames: hold({ x: 18, y: 58, t: -76, n: -70, h: -68, l1: 150, l2: 96, a1: 115, a2: 110 }, { x: 18, y: 58, t: -78, n: -72, h: -70, l1: 152, l2: 98, a1: 116, a2: 112 }) },
    hollow: { props: MAT(-95, 190), frames: hold({ x: 10, y: 58, t: -76, n: -72, h: -70, l1: 102, l2: 102, f: 190, a1: -100, a2: -100 }, { x: 10, y: 58, t: -78, n: -74, h: -72, l1: 104, l2: 104, f: 192, a1: -98, a2: -98 }) },
    hollow_rock: { props: MAT(-95, 190), frames: rep({ x: 10, y: 56, t: -66, n: -62, h: -60, l1: 112, l2: 112, f: 200, a1: -90, a2: -90 }, { x: 10, y: 56, t: -86, n: -82, h: -80, l1: 92, l2: 92, f: 180, a1: -110, a2: -110 }, .7, 0, 0) },

    // ---------- schiena ----------
    superman: { props: MAT(), frames: rep(PRONE({ a1: 88, a2: 88 }), PRONE({ t: 82, n: 80, h: 86, a1: 100, a2: 100, l1: -98, l2: -98, f: -98 }), 1, .2, .8) },
    superman_pause: { props: MAT(), frames: rep(PRONE({ a1: 88, a2: 88 }), PRONE({ t: 82, n: 80, h: 86, a1: 100, a2: 100, l1: -98, l2: -98, f: -98 }), 1, .2, 3) },
    snow_angel: { view: 'front', viewBox: '-110 -60 220 140', frames: rep(TOPV({ ar: 8, al: 8 }), TOPV({ ar: 170, al: 170 }), 1.6, .3, .4) },
    ytw: { view: 'front', viewBox: '-110 -60 220 140', frames: [
      { p: TOPV({ ar: 145, al: 145 }), d: .9, hold: .8 }, { p: TOPV({ ar: 90, al: 90 }), d: .9, hold: .8 },
      { p: TOPV({ ar: 55, al: 55, er: 70, el: 70 }), d: .9, hold: .8 }, { p: TOPV({ ar: 10, al: 10 }), d: .9, hold: .3 }] },
    row_bar: { viewBox: '-110 -130 220 205', props: [{ type: 'bar', x1: -10, x2: 72, y: -22 }], frames: rep(
      { x: -14, y: 44, t: 79, n: 79, h: 72, face: -1, hand: [44, -22], elbow: 1, foot: [-52, 64], knee: -1, f: 90 },
      { x: -8, y: 26, t: 56, n: 56, h: 50, face: -1, hand: [44, -22], elbow: 1, foot: [-52, 64], knee: -1, f: 90 }, 1.1, .2, .5) },
    row_straight: { viewBox: '-120 -130 240 205', props: [{ type: 'bar', x1: -10, x2: 76, y: -22 }], frames: rep(
      PL([-86, 62], 30, { hand: [50, -22], elbow: 1, f: 90, face: -1 }), PL([-86, 62], 44, { hand: [50, -22], elbow: 1, f: 90, face: -1 }), 1.2, .2, .5) },
    pull_neg: { viewBox: '-110 -140 220 215', props: [{ type: 'bar', x1: -40, x2: 40, y: -118 }], frames: [
      { p: { x: -2, y: -42, t: 0, h: 0, n: 0, hand: [6, -118], elbow: -1, l1: -10, l2: 30, f: 100 }, d: 5, hold: .4 },
      { p: { x: 0, y: -12, t: 0, h: 0, n: 0, hand: [6, -118], elbow: -1, l1: 0, l2: 10, f: 100 }, d: .8, hold: .4 }] },

    // ---------- allungamenti ----------
    calf_wall: { props: [{ type: 'wall', x: 74 }], frames: hold(
      ST({ x: 4, y: -4, t: 16, n: 16, h: 18, foot: [26, 64], footB: [-42, 64], kneeB: 1, fb: 90, hand: [74, -46], elbow: -1 }),
      ST({ x: 10, y: -2, t: 18, n: 18, h: 20, foot: [26, 64], footB: [-42, 64], kneeB: 1, fb: 90, hand: [74, -46], elbow: -1 })) },
    quad_stand: { frames: hold(ST({ l1b: -20, l2b: 160, fb: 250, footB: null, a1: 70, a2: 70, a1b: -40, a2b: 150 }), ST({ l1b: -26, l2b: 156, fb: 246, footB: null, a1: 72, a2: 72, a1b: -44, a2b: 146 })) },
    hamstring_stand: { frames: hold(ST({ t: 60, n: 70, h: 80, a1: 8, a2: 8 }), ST({ x: -4, t: 70, n: 80, h: 90, a1: 4, a2: 4 })) },
    ham_step: { props: [{ type: 'step', x: 34, y: 38, w: 40 }], frames: hold(
      ST({ x: -10, foot: [-10, 64], footB: [52, 34], kneeB: 1, fb: 160, t: 12, a1: 30, a2: 30 }), ST({ x: -12, foot: [-10, 64], footB: [52, 34], kneeB: 1, fb: 160, t: 38, n: 44, h: 50, a1: 50, a2: 50 })) },
    hip_flexor: { props: MAT(-90, 180), frames: hold(
      { x: -4, y: 24, t: -2, foot: [36, 64], knee: 1, footB: [-62, 64], kneeB: -1, fb: -90, hand: [30, 20] }, { x: 6, y: 26, t: -6, foot: [36, 64], knee: 1, footB: [-62, 64], kneeB: -1, fb: -90, hand: [30, 20] }) },
    chest_wall: { view: 'front', frames: hold({ ar: 92, er: 88, al: 8, rot: -0.4 }, { ar: 95, er: 85, al: 8, rot: -0.7, lean: -3 }) },
    shoulder_open: { frames: hold(ST({ a1: -40, a2: -40, t: -4 }), ST({ a1: -58, a2: -58, t: -6, h: -8 })) },
    side_bend: { view: 'front', frames: rep({ ar: 8, al: 8 }, { ar: 170, er: -15, al: 12, lean: -18, tilt: -6 }, 1.8, .5, 1.5) },
    catcow: { props: MAT(-90, 180), frames: rep(QUAD({ t: 70, h: 50, n: 60 }), QUAD({ t: 80, h: 140, n: 110 }), 2, .3, .3) },
    catcow_stand: { frames: rep(ST({ x: -18, y: 10, t: 50, n: 30, h: 20, hand: [20, 24] }), ST({ x: -18, y: 10, t: 62, n: 100, h: 130, hand: [20, 24] }), 2, .3, .3) },
    child: { props: MAT(-90, 180), frames: hold(
      { x: -22, y: 48, t: 104, n: 110, h: 125, foot: [-34, 64], knee: -1, f: -90, hand: [72, 64] }, { x: -24, y: 49, t: 106, n: 112, h: 127, foot: [-34, 64], knee: -1, f: -90, hand: [72, 64] }) },
    fig4: { props: MAT(-75, 160), frames: hold(SUP({ foot: null, l1: 160, l2: 70, footB: null, l1b: 170, l2b: 95, a1: 175, a2: 160 }), SUP({ foot: null, l1: 166, l2: 74, footB: null, l1b: 176, l2b: 100, a1: 178, a2: 162 })) },
    twist_lying: { view: 'front', viewBox: '-110 -60 220 140', frames: rep(TOPV({ ar: 90, al: 90, lr: 20, kr: 25, ll: -20, kl: -25 }), TOPV({ ar: 90, al: 90, lr: 70, kr: 45, ll: -40, kl: -45, rot: -0.8 }), 2, .8, 1.5) },
    knees_chest: { props: MAT(-75, 160), frames: hold({ x: 18, y: 60, t: -90, n: -90, h: -90, l1: 150, l2: 80, a1: 150, a2: 110 }, { x: 18, y: 60, t: -90, n: -86, h: -86, l1: 158, l2: 86, a1: 156, a2: 114 }) },
    ham_lying: { props: MAT(-75, 160), frames: hold(SUPL({ l1: 176, l2: 176, a1: 160, a2: 175, f: 270 }), SUPL({ l1: 186, l2: 186, a1: 168, a2: 182, f: 276 })) },
    reach_up: { frames: rep(ST({ a1: 175, a2: 178 }), ST({ y: -22, foot: [0, 58], f: 60, a1: 180, a2: 182 }), 1.6, .5, 1) },
    arm_circles: { linear: true, frames: [{ p: ST({ a1: 0, a2: 0 }), d: .5 }, { p: ST({ a1: 90, a2: 90 }), d: .5 }, { p: ST({ a1: 180, a2: 180 }), d: .5 }, { p: ST({ a1: 270, a2: 270 }), d: .5 }, { p: ST({ a1: 360, a2: 360 }), d: 0 }] },
    hip_circles: { view: 'front', frames: [{ p: { x: 6, lean: -4, ar: 30, al: 30, er: 70, el: 70 }, d: .7 }, { p: { x: 0, y: -16, ar: 30, al: 30, er: 70, el: 70 }, d: .7 }, { p: { x: -6, lean: 4, ar: 30, al: 30, er: 70, el: 70 }, d: .7 }, { p: { x: 0, y: -12, ar: 30, al: 30, er: 70, el: 70 }, d: .7 }] },
    leg_swings: { props: [{ type: 'wall', x: 50 }], frames: rep(ST({ hand: [50, -40], elbow: -1, footB: null, l1b: -38, l2b: -38 }), ST({ hand: [50, -40], elbow: -1, footB: null, l1b: 62, l2b: 62, fb: 150 }), .8, 0, 0) },
    forward_fold: { frames: rep(ST({ t: 10, a1: 0, a2: 0 }), ST({ x: -6, t: 108, n: 120, h: 140, a1: 0, a2: 0 }), 2.2, .5, 1.5) },
    quad_rot: { props: MAT(-90, 180), frames: rep(QUAD({ handB: [42, 64], hand: null, a1: 0, a2: 0 }), QUAD({ handB: [42, 64], hand: null, a1: 175, a2: 175, h: 10, n: 40 }), 1.6, .3, .6) },
    lunge_rot: { props: MAT(-95, 190), frames: rep(
      { x: -6, y: 22, t: 50, n: 50, h: 60, foot: [30, 64], knee: 1, footB: [-72, 62], kneeB: 1, fb: 10, handB: [30, 62], hand: [30, 62] },
      { x: -6, y: 22, t: 50, n: 40, h: 0, foot: [30, 64], knee: 1, footB: [-72, 62], kneeB: 1, fb: 10, handB: [30, 62], hand: null, a1: 175, a2: 175 }, 1.5, .3, .8) },
    hips9090: { view: 'front', frames: hold({ y: 56, lr: 88, kr: 70, ll: 88, kl: 70, ar: 20, al: 20 }, { y: 56, lean: 6, lr: 88, kr: 70, ll: 88, kl: 70, ar: 20, al: 20 }) },
    wall_slides: { view: 'front', frames: rep({ ar: 90, er: 90, al: 90, el: 90 }, { ar: 160, er: 20, al: 160, el: 20 }, 1.6, .3, .3) },
    butterfly: { view: 'front', frames: rep({ y: 54, lr: 70, kr: 60, ll: 70, kl: 60, ar: 30, al: 30, er: -20, el: -20 }, { y: 54, lr: 82, kr: 64, ll: 82, kl: 64, ar: 30, al: 30, er: -20, el: -20 }, 1, .2, .2) },
    cross_arm: { view: 'front', frames: hold({ ar: -70, er: 10, al: 60, el: 80 }, { ar: -78, er: 12, al: 62, el: 82 }) },

    // ---------- cardio ----------
    march: { frames: [{ p: ST({ footB: null, l1b: 0, l2b: 0, foot: null, l1: 80, l2: 0, a1: -30, a2: -60, a1b: 40, a2b: 100 }), d: .45 }, { p: ST({ foot: null, footB: null, l1: 0, l2: 0, l1b: 80, l2b: 0, a1: 40, a2: 100, a1b: -30, a2b: -60 }), d: .45 }] },
    jack: { view: 'front', frames: [{ p: { ar: 10, al: 10, lr: 4, ll: 4 }, d: .32 }, { p: { y: -22, ar: 170, al: 170, lr: 22, ll: 22 }, d: .32 }] },
    skip: { frames: [{ p: ST({ y: -18, foot: null, footB: null, l1: 90, l2: 10, l1b: -10, l2b: 30, a1: -40, a2: 40, a1b: 60, a2b: 140 }), d: .25 }, { p: ST({ y: -18, foot: null, footB: null, l1b: 90, l2b: 10, l1: -10, l2: 30, a1b: -40, a2b: 40, a1: 60, a2: 140 }), d: .25 }] },
    mountain: { props: MAT(), frames: [
      { p: PL([-81, 62], 24, { hand: [44, 64], foot: [-20, 56], footB: [-81, 62], knee: 1 }), d: .35 },
      { p: PL([-81, 62], 24, { hand: [44, 64], footB: [-20, 56], foot: [-81, 62], kneeB: 1 }), d: .35 }] },
    squat_reach: { frames: rep(ST({ x: -22, y: 18, t: 40, a1: 60, a2: 60 }), ST({ y: -20, foot: [0, 58], f: 60, a1: 178, a2: 178 }), .7, 0, .1) },
    burpee: { frames: [
      { p: ST({ a1: 10, a2: 10 }), d: .6 }, { p: ST({ x: -18, y: 30, t: 70, n: 70, h: 80, hand: [30, 64] }), d: .5 },
      { p: PL([-81, 62], 24, { hand: [44, 64] }), d: .5, hold: .2 }, { p: ST({ x: -18, y: 30, t: 70, n: 70, h: 80, hand: [30, 64] }), d: .6 }] },
    punches: { frames: [{ p: ST({ y: -8, t: 5, a1: 90, a2: 90, a1b: 20, a2b: 150 }), d: .3 }, { p: ST({ y: -8, t: 5, a1b: 90, a2b: 90, a1: 20, a2: 150 }), d: .3 }] },

    // ---------- cervicale ----------
    chin_tuck: { viewBox: '-85 -112 150 125', props: CHAIR, ghost: 0, nose: true, arrows: ['M30 -64 h-18 m6 -6 l-6 6 l6 6'], frames: [
      { p: SIT({ n: 30, h: 12 }), d: 1.4, hold: .8 }, { p: SIT({ n: -14, h: 0 }), d: 1.4, hold: 3 }] },
    nod_supine: { viewBox: '-90 0 130 80', props: MAT(-90, 160), ghost: 0, nose: true, frames: [
      { p: SUP({ h: -95, n: -90 }), d: 1, hold: .6 }, { p: SUP({ h: -68, n: -90 }), d: 1, hold: 5 }] },
    scapole: { view: 'front', viewBox: '-80 -120 160 160', ghost: 0, arrows: ['M-34 -92 v12 m-5 -5 l5 5 l5 -5', 'M34 -92 v12 m-5 -5 l5 5 l5 -5'], frames: rep({ shrug: -3, ar: 12, al: 12 }, { shrug: 5, ar: 16, al: 16 }, 1, .4, 5) },
    neck_rot: { view: 'front', viewBox: '-80 -120 160 160', frames: rep({ rot: -0.9 }, { rot: 0.9 }, 2.2, .8, .8) },
    iso_front: { viewBox: '-85 -112 150 125', props: CHAIR, nose: true, arrows: ['M-6 -58 h-10 m5 -5 l-5 5 l5 5'], frames: hold(SIT({ hand: [2, -56], elbow: 1 }), SIT({ hand: [1, -56], elbow: 1, h: -1 }), 1.5) },
    iso_side: { view: 'front', viewBox: '-80 -120 160 160', frames: hold({ ar: 150, er: 115, tilt: 0 }, { ar: 152, er: 116, tilt: 3 }, 1.5) },
    book: { props: MAT(-75, 160), frames: rep(SUP({ a1: 90, a2: 90 }), SUP({ a1: 270, a2: 270, n: -100, h: -120 }), 2, .4, 1.5) },
    thoracic_ext: { viewBox: '-90 -125 180 135', props: CHAIR, frames: rep(SIT({ hand: [-20, -66], elbow: 1 }), SIT({ t: -14, n: -16, h: -18, hand: [-36, -62], elbow: 1 }), 1.6, .4, 1) },
    trapezio: { view: 'front', viewBox: '-80 -120 160 160', frames: [
      { p: { tilt: 0 }, d: 2, hold: .4 }, { p: { tilt: -36, al: 14 }, d: 2, hold: 4 }, { p: { tilt: 0 }, d: 2, hold: .4 }, { p: { tilt: 36, ar: 14 }, d: 2, hold: 4 }] },
    levator: { view: 'front', viewBox: '-80 -120 160 160', frames: [
      { p: { tilt: 0, rot: 0, nod: 0 }, d: 2, hold: .4 }, { p: { tilt: -26, rot: -0.7, nod: 5 }, d: 2, hold: 4 }, { p: { tilt: 0, rot: 0, nod: 0 }, d: 2, hold: .4 }, { p: { tilt: 26, rot: 0.7, nod: 5 }, d: 2, hold: 4 }] },

    // ---------- corsa ----------
    run: { linear: true, frames: [
      { p: ST({ y: -18, t: 12, foot: null, footB: null, l1: 40, l2: 0, l1b: -30, l2b: -70, a1: -40, a2: 40, a1b: 40, a2b: 120 }), d: .22 },
      { p: ST({ y: -14, t: 12, foot: null, footB: null, l1: 0, l2: -20, l1b: 10, l2b: -100, a1: 0, a2: 80, a1b: 0, a2b: 80 }), d: .22 },
      { p: ST({ y: -18, t: 12, foot: null, footB: null, l1b: 40, l2b: 0, l1: -30, l2: -70, a1b: -40, a2b: 40, a1: 40, a2: 120 }), d: .22 },
      { p: ST({ y: -14, t: 12, foot: null, footB: null, l1b: 0, l2b: -20, l1: 10, l2: -100, a1b: 0, a2b: 80, a1: 0, a2: 80 }), d: .22 }] },
    walk: { linear: true, frames: [
      { p: ST({ t: 3, foot: null, footB: null, l1: 22, l2: 10, l1b: -20, l2b: -24, a1: -18, a2: 0, a1b: 18, a2b: 30 }), d: .5 },
      { p: ST({ t: 3, foot: null, footB: null, l1b: 22, l2b: 10, l1: -20, l2: -24, a1b: -18, a2b: 0, a1: 18, a2: 30 }), d: .5 }] },
  };

  // Dal nome dell'esercizio all'animazione (il primo che corrisponde vince)
  const MAP = [
    [/alzati e siediti/, 'sitstand'], [/mezzo squat/, 'squat_half'], [/squat con pausa/, 'squat_pause'], [/squat con salto/, 'squat_jump'],
    [/squat bulgaro/, 'bulgaro'], [/pistol/, 'pistol'], [/squat su una gamba/, 'pistol_free'], [/squat con allungo/, 'squat_reach'],
    [/squat profondo/, 'deep_squat'], [/squat/, 'squat'], [/affondo con rotazione/, 'lunge_rot'], [/affond/, 'lunge_back'],
    [/piegamenti al muro/, 'pushup_wall'], [/rialzati alti/, 'pushup_high'], [/rialzati bassi/, 'pushup_low'], [/piedi rialzati/, 'pushup_decline'],
    [/piegamenti lenti/, 'pushup_slow'], [/piegamenti/, 'pushup'],
    [/hip thrust su una gamba/, 'hipthrust_single'], [/hip thrust/, 'hipthrust'], [/ponte su una gamba/, 'bridge_single'],
    [/ponte.*pausa/, 'bridge_pause'], [/ponte/, 'bridge'], [/stacco/, 'rdl_single'],
    [/dead bug/, 'deadbug'], [/plank laterale/, 'side_plank'], [/plank con tocco/, 'plank_tap'], [/plank sugli avambracci/, 'plank_fore'], [/plank/, 'plank'],
    [/hollow raccolto/, 'hollow_tuck'], [/hollow rock/, 'hollow_rock'], [/hollow/, 'hollow'],
    [/superman a nuoto/, 'snow_angel'], [/superman (con pausa|lungo)/, 'superman_pause'], [/superman/, 'superman'],
    [/y-t-w/, 'ytw'], [/angeli/, 'snow_angel'], [/rematore a gambe tese/, 'row_straight'], [/rematore/, 'row_bar'], [/trazioni/, 'pull_neg'],
    [/polpacc/, 'calf_wall'], [/quadricipite/, 'quad_stand'], [/femorali da sdraiato/, 'ham_lying'], [/femorale/, 'ham_step'], [/femorali/, 'hamstring_stand'],
    [/flessore/, 'hip_flexor'], [/orecchio verso la spalla|trapezio/, 'trapezio'], [/petto al (palo|muro)/, 'chest_wall'],
    [/rotazioni (lente )?del collo/, 'neck_rot'], [/apertura spalle|petto e spalle/, 'shoulder_open'], [/allungamento laterale|fianco/, 'side_bend'],
    [/gatto-mucca in piedi/, 'catcow_stand'], [/gatto-mucca/, 'catcow'], [/bambino/, 'child'], [/figura 4|gluteo/, 'fig4'],
    [/torsione/, 'twist_lying'], [/ginocchia al petto/, 'knees_chest'], [/verso l'alto/, 'reach_up'], [/circonduzioni/, 'arm_circles'],
    [/rotazioni del bacino/, 'hip_circles'], [/slanci/, 'leg_swings'], [/piegamento in avanti/, 'forward_fold'], [/rotazioni del busto/, 'quad_rot'],
    [/90\/90/, 'hips9090'], [/scivolate/, 'wall_slides'], [/marcia/, 'march'], [/jumping/, 'jack'], [/skip/, 'skip'], [/mountain/, 'mountain'],
    [/burpee/, 'burpee'], [/pugni/, 'punches'], [/retrazione del mento/, 'chin_tuck'], [/piccolo sì/, 'nod_supine'], [/scapole/, 'scapole'],
    [/spinta leggera in avanti/, 'iso_front'], [/spinta leggera di lato/, 'iso_side'], [/apertura del libro/, 'book'], [/estensione del dorso/, 'thoracic_ext'],
    [/naso verso/, 'levator'], [/farfalla/, 'butterfly'], [/^spalla/, 'cross_arm'],
    [/^corri|corsa tranquilla/, 'run'], [/cammin|defaticamento/, 'walk'],
  ];
  function forName(name) {
    const n = String(name || '').toLowerCase();
    const hit = MAP.find(([re]) => re.test(n));
    return hit ? A[hit[1]] : null;
  }
  function idForName(name) {
    const n = String(name || '').toLowerCase();
    const hit = MAP.find(([re]) => re.test(n));
    return hit ? hit[1] : null;
  }

  const api = { A, MAP, forName, idForName };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ANIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
