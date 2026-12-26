// Sicherung im Konto mit nachgebautem Speicher: speichern, auf "neuem Gerät" laden
const { chromium } = require('playwright'), assert = require('assert'), path = require('path');
(async () => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); let store = null;
  const open = async () => { const c = await b.newContext({ viewport: { width: 390, height: 700 } }), p = await c.newPage(); p.on('pageerror', e => { throw e; });
    await p.exposeFunction('_get', () => store); await p.exposeFunction('_set', v => { store = v; });
    await p.addInitScript(() => { window.claude = { use: async n => n === 'user' ? { id: async () => 'u1' } : n === 'db' ? { doc: q => { if (q.split('/').length % 2) throw new Error('kein Dokumentpfad'); return { get: async () => { const v = await _get(); return { exists: !!v, data: () => v, metadata: { fromCache: false } }; }, set: v => _set(v) }; } } : null }; });
    await p.goto('file://' + path.resolve(__dirname, '../index.html')); await p.waitForFunction(() => window.__EK && __EK.W && __EK.screen === 'home'); await p.waitForTimeout(600); return p; };
  const a = await open(); assert.equal(store, null, 'Ohne Fortschritt darf nichts gespeichert werden');
  await a.click('[data-a=setup]'); await a.click('[data-k=schwer]'); await a.click('[data-a=newTour]'); await a.waitForTimeout(3600); assert(JSON.parse(store.json).tour);
  const c = await open(); assert(await c.isVisible('[data-a=continue]'), 'Turnier fehlt auf zweitem Gerät'); assert.equal(await c.evaluate(() => __EK.D.tour.diff), 'schwer');
  console.log('Kontosicherung in Ordnung'); await b.close(); })().catch(e => { console.error('FEHLER', e.message); process.exit(1); });
