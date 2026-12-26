// node tests/logic.test.js
const E = require('../js/logic.js'), assert = require('assert');
const play = (first, seq) => { const m = E.newShootout(first); let n = 0; for (const g of seq) { assert(E.winner(m) < 0, 'zu früh beendet nach ' + n); E.record(m, g); n++; } return m; };
// 3:0 nach je drei Schüssen: entschieden
assert.equal(E.winner(play(0, [1,0,1,0,1,0])), 0);
// 3:0 nach 3/2 Schüssen: noch offen (B kann noch 3 schießen)
assert.equal(E.winner(play(0, [1,0,1,0,1])), -1);
// 5:4 regulär, letzter Schuss verschossen
assert.equal(E.winner(play(1, [1,1,1,1,1,1,1,1,0,1])), 0);
// 5:5, Verlängerung einzeln
let m = play(0, [1,1,1,1,1,1,1,1,1,1]); assert.equal(E.winner(m), -1); assert(E.suddenDeath(m));
E.record(m, 1); assert.equal(E.winner(m), -1, 'Gegner darf noch antworten'); assert(E.isDecisive(m)); E.record(m, 1); assert.equal(E.winner(m), -1);
E.record(m, 0); E.record(m, 1); assert.equal(E.winner(m), 1);
assert(!E.isDecisive(E.newShootout(0)));
// Vollständig gegen Brute-Force: Entscheidung genau dann, wenn uneinholbar
for (let i = 0; i < 20000; i++) { const m = E.newShootout(i % 2); let k = 0;
  while (E.winner(m) < 0) { const a = m.s[0].length, b = m.s[1].length; assert(Math.abs(a - b) <= 1);
    const dec = E.isDecisive(m); E.record(m, Math.random() < .75); if (E.winner(m) >= 0) assert(dec); assert(++k < 200); }
  assert.notEqual(E.goals(m, 0), E.goals(m, 1)); }
// Turnierbaum
const res = { sieg: 0, aus: 0 };
for (let i = 0; i < 3000; i++) { const T = E.newTournament(i % 8, 'normal'); let g = 0;
  assert.equal(new Set(T.rounds[0].flatMap(g => g.t)).size, 8);
  while (T.state === 'läuft') { const G = E.myGame(T), opp = G.t.find(t => t !== T.team); E.finishRound(T, E.simulate(T.team, opp, Math.random)); assert(++g <= 3); }
  assert.equal(T.rounds.length, 3); assert.equal(T.rounds[2].length, 1); assert(T.rounds[2][0].w >= 0);
  assert.equal(T.state === 'sieg', T.rounds[2][0].w === T.team); JSON.parse(JSON.stringify(T)); res[T.state]++; }
console.log('Turniere', res);
// Balance
const isGoal = (sh, d, r) => { const l = E.atLine(sh); return /tor/.test(l) && !E.saveCheck(sh, d, r).saved; };
for (const k in E.DIFF) { const c = E.DIFF[k], N = 20000;
  const run = (pick, p, cu) => { const mem = E.newMemory(); let g = 0; for (let i = 0; i < N; i++) { const [x, y] = pick(i); const sh = E.makeShot(x + (Math.random()-.5)*.5, y + (Math.random()-.5)*.4, p + (Math.random()-.5)*.3, cu(), c.scatter);
      const d = E.keeperDecide(sh, mem, c, .55); if (isGoal(sh, d, c.keepR)) g++; E.remember(mem, E.zoneOf(sh.x, sh.y)); } return (g / N * 100).toFixed(0); };
  const zs = [[-2.8,.5],[2.8,.5],[-2.8,1.8],[2.8,1.8]], rnd = () => zs[Math.random()*4|0], no = () => 0, eff = () => Math.random() < .5 ? -.8 : .8;
  const keep = f => { let g = 0; for (let i = 0; i < N; i++) { const p = E.cpuPlan(c, .55); const z = f(p); if (isGoal(p.shot, E.humanDive(z, -.05, c), c.humanR)) g++; } return (g / N * 100).toFixed(0); };
  console.log(k.padEnd(7), '| Tore eigener Schuss %: gemischt', run(rnd, .8, no), 'mit Effet', run(rnd, .8, eff), 'immer dieselbe Ecke', run(() => zs[0], .8, no), 'schwach', run(rnd, .4, no),
    'zentral', run(() => [0, 1], .8, no), '| Gegnertore %: richtige Ecke', keep(p => p.zone), 'geraten', keep(() => [0,2,3,5][Math.random()*4|0]), 'nur Seite', keep(p => p.zone % 3 + (Math.random() < .5 ? 3 : 0))); }
console.log('Logik in Ordnung');
