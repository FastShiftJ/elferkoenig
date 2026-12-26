// Spielt echte Turniere über die Oberfläche (Maus/Touch), Zeit wird vorgespult.
// node tests/turnier.test.js <hoch|quer|duo> [leicht|normal|schwer] [Anzahl]
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
const [, , form = 'hoch', diff = 'normal', N = '1'] = process.argv;
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  const touch = form !== 'quer', size = { hoch: [390, 800], quer: [1280, 720], handyquer: [844, 390], duo: [390, 800] }[form];
  const ctx = await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch }), p = await ctx.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && !/ERR_|Failed to load/.test(m.text()) && errs.push(m.text()));
  const cdp = await ctx.newCDPSession(p), load = async () => { await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => window.__EK && __EK.W && __EK.screen === 'home', null, { timeout: 60000 }); await p.evaluate(() => __EK.manual()); };
  const step = s => p.evaluate(s => __EK.step(s), s), tap = s => touch ? p.tap(s) : p.click(s);
  const st = () => p.evaluate(() => { const E = __EK, M = E.M; return { screen: E.screen, slow: E.slow, ph: M && M.phase, role: M && M.role, dec: M && M.dec, res: M && M.res, si: M && M.si, left: M && M.strikeIn, sh: M && M.sh, zone: M && M.plan && M.plan.zone, ball: E.W.ball.position.toArray(), tour: E.D.tour && { r: E.D.tour.round, s: E.D.tour.state } }; });
  const swipe = async (x, y, ms, bow) => { const r = await p.evaluate(([x, y]) => { const W = __EK.W, V = EKScene.V; return [W.project(V(0, .11, 11)), W.project(V(x, y, 0))]; }, [x, y]); const at = k => [r[0].x + (r[1].x - r[0].x) * k + bow * Math.sin(k * Math.PI), r[0].y + (r[1].y - r[0].y) * k], n = 8;
    const ev = (t, q) => touch ? cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: q ? [{ x: q[0], y: q[1], id: 1 }] : [] }) : null;
    if (touch) await ev('touchStart', at(0)); else { await p.mouse.move(...at(0)); await p.mouse.down(); } for (let i = 1; i <= n; i++) { await p.waitForTimeout(ms / n); touch ? await ev('touchMove', at(i / n)) : await p.mouse.move(...at(i / n)); } touch ? await ev('touchEnd') : await p.mouse.up(); };
  const pickAt = async z => { const r = await p.evaluate(z => { const q = EK.ZONE[z]; return __EK.W.project(EKScene.V(q[0], q[1], 0)); }, z); touch ? await p.touchscreen.tap(r.x, r.y) : await p.mouse.click(r.x, r.y); };
  const log = { Spiele: 0, Schüsse: {}, Gegner: {}, Zeitlupen: 0, Verlängerungen: 0, Titel: 0, Neuladen: 0 }, zs = [0, 2, 3, 5];
  async function match(duo) {
    let shots = 0, idle = 0, reloaded = false;
    for (;;) { let s = await st(); if (s.screen) break; assert(++idle < 900, 'Spiel hängt in Phase ' + s.ph);
      if (s.ph === 'aim') { const z = zs[Math.floor(Math.random() * 4)], q = [[-2.9, .5], 0, [2.9, .5], [-2.8, 1.8], 0, [2.8, 1.8]][z]; await step(.4);
        if (duo) { await p.locator(`#pad [data-z="${zs[Math.floor(Math.random() * 4)]}"]`).tap(); assert((await st()).ph === 'aim'); }
        await swipe(q[0], q[1], 150 + Math.random() * 250, (Math.random() - .5) * 70); const a = await st(); assert(['run', 'fly'].includes(a.ph), 'Wischen wurde nicht erkannt'); }
      else if (s.ph === 'run' && s.role === 'keep') { if (s.left > .25) await step(s.left - .2); await pickAt(Math.random() < .6 ? s.zone : zs[Math.floor(Math.random() * 4)]); assert(await p.evaluate(() => !!__EK.M.dive), 'Ecke wurde nicht angenommen'); }
      if ((await st()).ph === 'fly' && s.dec) { if ((await st()).slow < 1) log.Zeitlupen++; }
      const n0 = s.sh.s[0].length + s.sh.s[1].length; await step(.12); s = await st(); if (!s.sh) break; const n1 = s.sh.s[0].length + s.sh.s[1].length;
      if (n1 > n0) { idle = 0; shots++; const L = s.role === 'keep' ? log.Gegner : log.Schüsse; L[s.res] = (L[s.res] || 0) + 1; if (n1 > 10 && n1 % 2) log.Verlängerungen++; if (duo) { const c = await p.evaluate(() => { const M = __EK.M; return M.shot && M.dive ? [EK.zoneOf(M.shot.x, M.shot.y) === M.dive.zone, M.res] : null; }); if (c && c[0]) { log.EckeRichtig = (log.EckeRichtig || 0) + 1; if (c[1] === 'gehalten') log.davonGehalten = (log.davonGehalten || 0) + 1; } } await step(.7); const q = await st(); assert(q.ball.every(Number.isFinite)); if (/tor$/.test(s.res)) assert(q.ball[2] < 0.1 && q.ball[2] > -3.2 && Math.abs(q.ball[0]) < 4.6, 'Ball nicht im Netz: ' + q.ball); else assert(!(q.ball[2] < -.3 && q.ball[2] > -2 && Math.abs(q.ball[0]) < 3.5 && q.ball[1] < 2.3), 'Kein Tor, aber Ball liegt im Tor: ' + s.res + q.ball);
        if (!duo && !reloaded && shots === 3 && !q.screen) { reloaded = true; log.Neuladen++; const before = JSON.stringify(q.sh); await load(); await tap('[data-a=continue]'); await tap('[data-a=play]'); assert.equal(JSON.stringify((await st()).sh), before, 'Spielstand nach Neuladen falsch'); }
        if (shots === 2) { await tap('#bPause'); assert.equal((await st()).screen, 'pause'); const c = await st(); await step(1); assert.deepEqual((await st()).ball, c.ball); await tap('[data-a=resume]'); } } }
    log.Spiele++; }
  await load();
  for (let i = 0; i < +N; i++) {
    if (form === 'duo') { await tap('[data-a=duo]'); await tap('[data-a=playDuo]'); await match(true); assert.equal((await st()).screen, 'duoEnd'); await tap('[data-a=home]'); continue; }
    await tap('[data-a=setup]'); await tap(`[data-k=${diff}]`); await tap('[data-a=newTour]');
    for (;;) { await tap('[data-a=play]'); await match(false); const s = await st(); assert.equal(s.screen, 'result'); if (s.tour.s === 'läuft') { await tap('[data-a=bracket]'); continue; } if (s.tour.s === 'sieg') { log.Titel++; assert(await p.evaluate(() => __EK.W.conf.visible)); } await tap('[data-a=final]'); await tap('[data-a=home]'); break; }
  }
  assert.deepEqual(errs, []); console.log(form, diff, JSON.stringify(log)); await b.close();
})().catch(e => { console.error('FEHLER', form, diff, e.message, (e.stack || '').split('\n').slice(1, 4).join('\n')); process.exit(1); });
