/* Elferkönig – Fast-Shift_J Studios
   Reine Spiellogik ohne Grafik: Teams, Elfmeterregeln, Turnier, Schuss, Torwart.
   Läuft im Browser (window.EK) und in Node (module.exports). */
(function (root) {
  'use strict';

  const GOAL = { hw: 3.66, h: 2.44, post: 0.06, ball: 0.11, spot: 11, keeperZ: 0.4 };

  // Alle Teams sind frei erfunden.
  const TEAMS = [
    { id: 'KAL', name: 'Kometen Kaltenbruck', a: '#2f6fe0', b: '#ffffff', keeper: '#f2d43c', glyph: 'komet', st: 0.55 },
    { id: 'FUN', name: 'FC Funkenflug', a: '#ff7a1a', b: '#23201f', keeper: '#5fd0e8', glyph: 'funke', st: 0.6 },
    { id: 'FIN', name: 'Rotfuchs Finkenloh', a: '#c62b2b', b: '#ffffff', keeper: '#8be05a', glyph: 'fuchs', st: 0.45 },
    { id: 'NOR', name: 'Eisbrecher Nordhall', a: '#e9f3f7', b: '#1d6f8a', keeper: '#ff5c8a', glyph: 'anker', st: 0.7 },
    { id: 'MÖW', name: 'Sturmvögel Möwenhuk', a: '#17a398', b: '#0d2f3a', keeper: '#f08cd0', glyph: 'vogel', st: 0.4 },
    { id: 'ZIS', name: 'Dampflok Zischhausen', a: '#2a2d33', b: '#d8b04a', keeper: '#66d17a', glyph: 'rad', st: 0.5 },
    { id: 'TIE', name: 'Grubenlicht Tiefenschacht', a: '#f0c419', b: '#222222', keeper: '#c04bd6', glyph: 'lampe', st: 0.65 },
    { id: 'SIL', name: 'Mondwölfe Silbertann', a: '#6b3fa0', b: '#d9d4ea', keeper: '#ffb03a', glyph: 'mond', st: 0.75 }
  ];

  const DIFF = {
    leicht: { label: 'Leicht', read: 0.16, mem: 0.5, keepD: 0.62, keepLag: 0.13, keepR: 0.38, scatter: 0.05, aim: true,
      cpuMiss: 0.13, cpuEdge: 0.15, tell: 1, bluff: 0, switchP: 0, runup: 2.1, humanR: 0.92, humanD: 0.5 },
    normal: { label: 'Normal', read: 0.3, mem: 1.1, keepD: 0.55, keepLag: 0.09, keepR: 0.45, scatter: 0.09, aim: false,
      cpuMiss: 0.08, cpuEdge: 0.5, tell: 0.75, bluff: 0.15, switchP: 0.4, runup: 1.8, humanR: 0.56, humanD: 0.52 },
    schwer: { label: 'Schwer', read: 0.42, mem: 2, keepD: 0.5, keepLag: 0.05, keepR: 0.5, scatter: 0.13, aim: false,
      cpuMiss: 0.05, cpuEdge: 0.85, tell: 0.55, bluff: 0.35, switchP: 0.75, runup: 1.5, humanR: 0.45, humanD: 0.54 }
  };

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const gauss = r => { let s = 0; for (let i = 0; i < 6; i++) s += r(); return (s - 3) / 0.7071; };

  /* ---------- Elfmeterregeln ---------- */
  const newShootout = first => ({ first: first || 0, s: [[], []] });
  const goals = (m, i) => m.s[i].filter(Boolean).length;
  const turn = m => {
    const f = m.first, a = m.s[f].length, b = m.s[1 - f].length;
    return a === b ? f : 1 - f;
  };
  function winner(m) {
    const n = [m.s[0].length, m.s[1].length], g = [goals(m, 0), goals(m, 1)];
    if (Math.max(n[0], n[1]) <= 5) {
      if (g[0] > g[1] + (5 - n[1])) return 0;
      if (g[1] > g[0] + (5 - n[0])) return 1;
      return -1; // 5:5 Schüsse und Gleichstand: es geht einzeln weiter
    }
    if (n[0] !== n[1]) return -1;
    return g[0] > g[1] ? 0 : g[1] > g[0] ? 1 : -1;
  }
  const record = (m, goal) => { const i = turn(m); m.s[i].push(goal ? 1 : 0); return i; };
  const copy = o => JSON.parse(JSON.stringify(o));
  // Kann genau dieser Schuss das Spiel beenden?
  function isDecisive(m) {
    return [1, 0].some(g => { const c = copy(m); record(c, g); return winner(c) >= 0; });
  }
  const suddenDeath = m => m.s[0].length >= 5 && m.s[1].length >= 5 ||
    Math.max(m.s[0].length, m.s[1].length) > 5;

  /* ---------- Turnier ---------- */
  const ROUNDS = ['Viertelfinale', 'Halbfinale', 'Finale'];
  function shuffle(a, r) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
  function newTournament(team, diff, r) {
    r = r || Math.random;
    const o = shuffle(TEAMS.map((_, i) => i), r), games = [];
    for (let i = 0; i < 8; i += 2) games.push({ t: [o[i], o[i + 1]], g: null, w: -1 });
    return { team, diff, round: 0, rounds: [games], match: null, state: 'läuft' };
  }
  const myGame = T => T.rounds[T.round].find(g => g.t.includes(T.team));
  function simulate(a, b, r) {
    const m = newShootout(r() < 0.5 ? 0 : 1);
    while (winner(m) < 0) {
      const i = turn(m), me = TEAMS[i ? b : a], op = TEAMS[i ? a : b];
      record(m, r() < 0.74 + (me.st - op.st) * 0.2);
    }
    return m;
  }
  // Trägt das eigene Ergebnis ein, spielt die übrigen Partien aus und baut die nächste Runde.
  function finishRound(T, m, r) {
    r = r || Math.random;
    const mine = myGame(T), mineIdx = mine.t.indexOf(T.team);
    for (const g of T.rounds[T.round]) {
      if (g === mine) { g.g = mineIdx ? [goals(m, 1), goals(m, 0)] : [goals(m, 0), goals(m, 1)]; }
      else { const s = simulate(g.t[0], g.t[1], r); g.g = [goals(s, 0), goals(s, 1)]; }
      g.w = g.t[g.g[0] > g.g[1] ? 0 : 1];
    }
    T.match = null;
    const won = mine.w === T.team;
    if (T.round === 2) { T.state = won ? 'sieg' : 'aus'; return won; }
    build(T);
    if (won) T.round++;
    else { T.state = 'aus'; for (let k = T.round + 1; k < 3; k++) { simRound(T, k, r); if (k < 2) buildFrom(T, k); } }
    return won;
  }
  function buildFrom(T, k) {
    const w = T.rounds[k].map(g => g.w), n = [];
    for (let i = 0; i < w.length; i += 2) n.push({ t: [w[i], w[i + 1]], g: null, w: -1 });
    T.rounds[k + 1] = n;
  }
  const build = T => buildFrom(T, T.round);
  function simRound(T, k, r) {
    for (const g of T.rounds[k]) { const s = simulate(g.t[0], g.t[1], r); g.g = [goals(s, 0), goals(s, 1)]; g.w = g.t[g.g[0] > g.g[1] ? 0 : 1]; }
  }

  /* ---------- Schuss ---------- */
  // Zonen 0..5: Spalte (links, mitte, rechts aus Sicht des Schützen) + 3 * Reihe (0 flach, 1 hoch)
  const zoneOf = (x, y) => (x < -1.22 ? 0 : x > 1.22 ? 2 : 1) + (y > 1.15 ? 3 : 0);
  const ZONE = [[-2.75, 0.45], [0, 0.95], [2.75, 0.45], [-2.65, 1.85], [0, 1.75], [2.65, 1.85]];

  // Wischweg -> Kraft und Effet. pts: [{x,y,t}] in Pixeln und Sekunden, ref: Pixelabstand Ball–Tormitte
  function readSwipe(pts, ref) {
    const a = pts[0], e = pts[pts.length - 1], dx = e.x - a.x, dy = e.y - a.y, len = Math.hypot(dx, dy);
    if (pts.length < 2 || len < Math.max(26, ref * 0.3) || dy > -len * 0.15) return null;
    // Zeit ab dem Moment, in dem sich der Finger wirklich bewegt
    let t0 = a.t;
    for (const p of pts) { if (Math.hypot(p.x - a.x, p.y - a.y) < 8) t0 = p.t; else break; }
    const T = Math.max(0.05, e.t - t0), n = (len / ref) / T;
    const power = clamp(0.4 + 0.3 * Math.log2(Math.max(0.01, n)), 0.2, 1.2);
    let dev = 0;
    for (const p of pts) { const d = (-(dy) * (p.x - a.x) + dx * (p.y - a.y)) / len; if (Math.abs(d) > Math.abs(dev)) dev = d; }
    let c = dev / len, s = Math.sign(c); c = Math.abs(c);
    const curve = c < 0.05 ? 0 : s * clamp((c - 0.05) / 0.25, 0, 1);
    return { dx, dy, power, curve };
  }

  function makeShot(tx, ty, power, curve, scatter, r) {
    r = r || Math.random;
    const over = Math.max(0, power - 1), sig = scatter + over * 0.9;
    const x = clamp(tx + gauss(r) * sig, -11, 11);
    let y = clamp(ty, GOAL.ball, 9) + gauss(r) * sig * 0.7 + over * 3.2;
    y = Math.max(GOAL.ball, y);
    const v = 11 + 13 * Math.min(power, 1.1);
    return { x, y, power, curve, T: GOAL.spot / v, bulge: curve * 1.5 };
  }
  // Ballposition; s = 0 am Punkt, 1 auf der Torlinie
  function ballAt(sh, s, out) {
    const h = 9.81 * sh.T * sh.T / 8, q = 4 * s * (1 - s);
    out = out || {};
    out.x = sh.x * s + sh.bulge * q;
    out.y = Math.max(GOAL.ball, GOAL.ball + (sh.y - GOAL.ball) * s + h * q);
    out.z = GOAL.spot * (1 - s);
    return out;
  }
  // Was passiert an der Torlinie, wenn kein Torwart eingreift?
  function atLine(sh) {
    const inX = GOAL.hw - Math.abs(sh.x), inY = GOAL.h - sh.y, rr = GOAL.post + GOAL.ball;
    if (inX < -rr) return 'vorbei';
    if (inY < -rr) return 'drüber';
    if (Math.abs(inX + GOAL.post) < rr && sh.y < GOAL.h + 0.1) return inX > 0.02 ? 'pfosten-tor' : 'pfosten';
    if (Math.abs(inY + GOAL.post) < rr) return inY > 0.02 ? 'latte-tor' : 'latte';
    return inX > 0 && inY > 0 ? 'tor' : inX <= 0 ? 'vorbei' : 'drüber';
  }

  /* ---------- Torwart ---------- */
  const REACH = 1.15; // Hüfte bis Handschuh
  // Körperhaltung zur Zeit t (Sekunden nach dem Schuss)
  function keeperAt(d, t) {
    const p = d ? clamp((t - d.t0) / d.D, 0, 1) : 0, e = 1 - (1 - p) * (1 - p);
    if (!d) return { p: 0, e: 0, hx: 0, hy: 0.9, a: 0, gx: 0, gy: 1.35 };
    const side = Math.sign(d.tx) || 1, w = clamp((Math.abs(d.tx) - 0.25) / 1.2, 0, 1);
    const aEnd = side * w * (1.48 - 0.6 * clamp(d.ty / 2.2, 0, 1));
    const hxEnd = d.tx - REACH * Math.sin(aEnd), hyEnd = Math.max(0.3, d.ty - REACH * Math.cos(aEnd));
    const a = aEnd * e, hx = hxEnd * e, hy = 0.9 + (w > 0.3 ? (hyEnd - 0.9) * e : (Math.max(0.62, hyEnd) - 0.9) * e) + Math.sin(Math.PI * p) * 0.12 * w;
    // Arme strecken sich im Flug
    const L = REACH * (0.45 + 0.55 * e);
    return { p, e, hx, hy, a, gx: hx + L * Math.sin(a), gy: hy + L * Math.cos(a) };
  }
  function segDist(px, py, ax, ay, bx, by) {
    const vx = bx - ax, vy = by - ay, l = vx * vx + vy * vy, t = l ? clamp(((px - ax) * vx + (py - ay) * vy) / l, 0, 1) : 0;
    return Math.hypot(px - ax - vx * t, py - ay - vy * t);
  }
  // Prüft, ob der Torwart den Ball erreicht
  function saveCheck(sh, d, r) {
    const s = 1 - GOAL.keeperZ / GOAL.spot, b = ballAt(sh, s), k = keeperAt(d, s * sh.T);
    const hands = segDist(b.x, b.y, k.hx, k.hy, k.gx, k.gy);
    const fx = k.hx - 0.85 * Math.sin(k.a), fy = Math.max(0.05, k.hy - 0.85 * Math.cos(k.a));
    const legs = segDist(b.x, b.y, k.hx, k.hy, fx, fy);
    return { saved: hands < r || legs < Math.min(0.3, r * 0.65), hands, legs, k };
  }

  const newMemory = () => [0, 0, 0, 0, 0, 0];
  const remember = (mem, z) => { for (let i = 0; i < 6; i++) mem[i] *= 0.86; mem[z] += 1; };
  // KI-Torwart: liest den Schuss manchmal, sonst tippt er nach Gedächtnis
  function keeperDecide(sh, mem, cfg, st, r) {
    r = r || Math.random;
    const lag = cfg.keepLag + r() * 0.07, D = cfg.keepD * (1.04 - 0.08 * st);
    if (r() < cfg.read * (1.45 - 0.75 * sh.power) + (st - 0.5) * 0.08) {
      // Effet täuscht: Er sieht nur die Anfangsrichtung
      const x = clamp(sh.x + sh.bulge * 0.75 + gauss(r) * 0.18, -2.95, 2.95), y = clamp(sh.y + gauss(r) * 0.15, 0.3, 2.15);
      return { tx: x, ty: y, t0: lag + 0.05, D, why: 'gelesen', zone: zoneOf(x, y) };
    }
    const base = [1.25, 0.45, 1.25, 0.7, 0.2, 0.7], w = base.map((b, i) => b + cfg.mem * mem[i]);
    let q = r() * w.reduce((a, b) => a + b, 0), z = 0;
    while (z < 5 && (q -= w[z]) > 0) z++;
    return { tx: ZONE[z][0], ty: ZONE[z][1], t0: lag - 0.12, D, why: 'geahnt', zone: z };
  }
  const humanDive = (z, t0, cfg) => ({ tx: ZONE[z][0], ty: ZONE[z][1], t0, D: cfg.humanD, zone: z });

  // KI-Schütze legt Ziel, Kraft und Körpersprache fest
  function cpuPlan(cfg, st, r) {
    r = r || Math.random;
    const w = [1.3, 0.35, 1.3, 0.9, 0.15, 0.9]; let q = r() * w.reduce((a, b) => a + b, 0), z = 0;
    while (z < 5 && (q -= w[z]) > 0) z++;
    const sh = cpuShotTo(z, cfg, st, r), bluff = r() < cfg.bluff;
    return { zone: z, shot: sh, glance: (bluff ? -1 : 1) * [-1, 0, 1][z % 3], bluff, run: cfg.runup * (0.92 + r() * 0.16) };
  }
  function cpuShotTo(z, cfg, st, r) {
    r = r || Math.random;
    const c = z % 3 - 1, high = z > 2, edge = cfg.cpuEdge;
    let x = c ? c * (2.35 + r() * (0.45 + 0.4 * edge)) : (r() - 0.5) * 1.2;
    let y = high ? 1.5 + r() * (0.4 + 0.25 * edge) : 0.15 + r() * 0.55;
    if (r() < cfg.cpuMiss * (1.3 - 0.6 * st)) { if (high || !c) y = 2.46 + r() * 0.9; else x = c * (3.68 + r() * 0.7); }
    return makeShot(x, y, 0.55 + r() * 0.4, r() < 0.3 ? (r() - 0.5) * 1.1 : 0, 0.02, r);
  }

  const api = { GOAL, TEAMS, DIFF, ROUNDS, ZONE, REACH, clamp, newShootout, goals, turn, winner, record, isDecisive, suddenDeath, copy,
    newTournament, myGame, finishRound, simulate, zoneOf, readSwipe, makeShot, ballAt, atLine, keeperAt, saveCheck, newMemory, remember,
    keeperDecide, humanDive, cpuPlan, cpuShotTo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.EK = api;
})(typeof window !== 'undefined' ? window : globalThis);
