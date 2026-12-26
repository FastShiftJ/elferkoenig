/* Elferkönig – Spielablauf, Eingabe, Anzeige, Menüs, Speichern */
(function () {
  'use strict';
  const E = EK, S = EKSound, $ = id => document.getElementById(id), { World, POSES, V } = EKScene, G = E.GOAL, clamp = E.clamp;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = ms => new Promise(r => setTimeout(r, ms));

  /* ---------- Speichern ---------- */
  const KEY = 'elferkoenig.v1';
  const fresh = () => ({ v: 1, at: 0, set: { sound: true, diff: 'normal', team: 1, duo: [1, 0], q: 0 }, seen: { shoot: 0, keep: 0 }, mem: E.newMemory(),
    stats: { titles: { leicht: 0, normal: 0, schwer: 0 }, wins: 0, games: 0, shots: 0, goals: 0, faced: 0, saves: 0 }, tour: null });
  function adopt(o) { // fehlende oder kaputte Felder mit Standardwerten auffüllen
    const f = fresh(); if (!o || o.v !== 1) return f;
    for (const k of ['set', 'seen']) Object.assign(f[k], o[k]); if (o.stats) { Object.assign(f.stats, o.stats); f.stats.titles = Object.assign(fresh().stats.titles, o.stats.titles); }
    if (Array.isArray(o.mem) && o.mem.length === 6 && o.mem.every(Number.isFinite)) f.mem = o.mem;
    if (!E.DIFF[f.set.diff]) f.set.diff = 'normal';
    const t = o.tour; if (t && E.DIFF[t.diff] && E.TEAMS[t.team] && Array.isArray(t.rounds) && t.rounds[t.round]) f.tour = t; f.at = o.at || 0; return f;
  }
  let D; try { D = adopt(JSON.parse(localStorage.getItem(KEY))); } catch (e) { D = fresh(); }
  let cloud = null, cloudBusy = false, cloudDirty = false;
  function save() { D.at = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { /* privater Modus: Spiel läuft trotzdem */ } cloudDirty = true; pushCloud(); }
  // Zusätzliche Sicherung im privaten Bereich des Kontos, falls die Seite auf claude.ai läuft
  async function pushCloud() { if (!cloud || cloudBusy || !cloudDirty) return; cloudBusy = true; cloudDirty = false; try { await cloud.set({ json: JSON.stringify(D) }); } catch (e) { cloudDirty = false; } await wait(1500); cloudBusy = false; pushCloud(); }
  async function initCloud() {
    if (!window.claude || !window.claude.use) return;
    try { const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return; const id = await user.id(); if (!id) return;
      const doc = db.doc('data/users/' + id + '/save'), snap = await doc.get(); if (snap.exists) { const o = adopt(JSON.parse(snap.data().json)); if (o.at > D.at && screen === 'home') { D = o; try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) {} S.set(D.set.sound); show('home'); } } else if (snap.metadata && snap.metadata.fromCache) return;
      cloud = doc; if (D.at) { cloudDirty = true; pushCloud(); }
    } catch (e) { /* ohne Kontospeicher geht es lokal weiter */ }
  }

  /* ---------- Symbole ---------- */
  const GLYPH = { komet: '<circle cx="15" cy="17" r="4.5"/><path d="M4 5l9 7-3 3zM10 4l6 7-2 1z"/>', funke: '<path d="M12 4l2 6 6 2-6 2-2 7-2-7-6-2 6-2z"/>', fuchs: '<path d="M4 6l5 3h6l5-3-2 9-6 6-6-6z"/>', anker: '<path d="M11 8h2v9c3 0 4-2 4-4h2c0 4-3 7-7 7s-7-3-7-7h2c0 2 1 4 4 4z"/><circle cx="12" cy="6.5" r="2.4"/>', vogel: '<path d="M2 9c4-2 8 0 10 4 2-4 6-6 10-4-4 1-7 4-8 9h-4c-1-5-4-8-8-9z"/>', rad: '<path fill-rule="evenodd" d="M12 4a8 8 0 100 16 8 8 0 000-16zm0 2.6a5.4 5.4 0 110 10.8 5.4 5.4 0 010-10.8zM11 7h2v4h4v2h-4v4h-2v-4H7v-2h4z"/>', lampe: '<path d="M9 5h6v2H9zM8 8h8l1.5 9h-11zM7 18h10v2H7z"/>', mond: '<path d="M15 4a8.5 8.5 0 100 16A7.5 7.5 0 0115 4z"/>' };
  const crest = i => { const t = E.TEAMS[i]; return `<svg viewBox="0 0 24 27" aria-hidden="true"><path d="M1.5 2h21v12.5c0 6-5 9.6-10.500 11.500C6.500 24.100 1.500 20.500 1.500 14.500z" fill="${t.a}" stroke="#0f2220" stroke-width="1.4"/><g fill="${t.b}" transform="translate(2.400 2.200) scale(.8)">${GLYPH[t.glyph]}</g></svg>`; };
  const arrow = d => `<svg viewBox="0 0 24 24" style="transform:rotate(${d}deg)"><path d="M12 3l8 9h-5v9H9v-9H4z"/></svg>`;
  const ICON = { x: '<svg viewBox="0 0 24 24"><path d="M6.200 4.500L12 10.300l5.800-5.800 1.700 1.700-5.800 5.800 5.800 5.800-1.700 1.700-5.800-5.800-5.800 5.800-1.700-1.700 5.800-5.800-5.800-5.800z"/></svg>',
    on: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3zM15 8.500a5 5 0 010 7l1.400 1.400a7 7 0 000-9.800zM17.800 5.700a9 9 0 010 12.600l1.400 1.400a11 11 0 000-15.400z"/></svg>', off: '<svg viewBox="0 0 24 24"><path d="M3 9h4l5-5v16l-5-5H3zM15 9.200l1.300-1.300 2.200 2.300 2.200-2.300L22 9.200 19.800 11.500 22 13.700 20.700 15l-2.200-2.200L16.300 15 15 13.700l2.200-2.200z"/></svg>' };

  /* ---------- Zustand ---------- */
  let W, screen = 'home', M = null, paused = false, slow = 1, timers = [], beat = 0;
  const drag = { id: null, pts: [] };
  const later = (s, f) => timers.push({ t: s, f });
  const cfg = () => E.DIFF[M.mode === 'duo' ? 'normal' : M.diff];
  const other = i => 1 - i;

  function call(big, small, goal) { const c = $('call'); c.classList.remove('show'); c.firstElementChild.textContent = big; c.lastElementChild.textContent = small || ''; c.classList.toggle('goal', !!goal); void c.offsetWidth; c.classList.add('show'); }
  const uncall = () => $('call').classList.remove('show');
  const hint = t => { if ($('hint').textContent !== t) $('hint').textContent = t; };

  function drawScore() {
    const si = E.winner(M.sh) < 0 ? E.turn(M.sh) : -1;
    $('score').innerHTML = [0, 1].map(i => { const a = M.sh.s[i], n = Math.max(5, Math.max(M.sh.s[0].length, M.sh.s[1].length) + (E.suddenDeath(M.sh) && M.sh.s[0].length === M.sh.s[1].length && si >= 0 ? 1 : 0)), from = Math.max(0, n - 5); let d = ''; for (let k = from; k < n; k++) d += `<i class="${k < a.length ? (a[k] ? 'g' : 'm') : ''}"></i>`; const t = E.TEAMS[M.teams[i]]; return `<div class="row ${i === si ? 'on' : ''}" aria-label="${t.name} ${E.goals(M.sh, i)} Tore">${crest(M.teams[i])}<span>${t.id}</span><span class="dots">${d}</span><em>${E.goals(M.sh, i)}</em></div>`; }).join('');
  }
  function drawMem() { const m = D.mem, mx = Math.max(1, ...m); $('mem').firstElementChild.innerHTML = [3, 4, 5, 0, 1, 2].map(z => `<i style="opacity:${(m[z] / mx * 0.95).toFixed(2)}"></i>`).join(''); }
  function icons() { document.querySelectorAll('[data-a=sound]').forEach(b => { if (b.classList.contains('ico')) b.innerHTML = D.set.sound ? ICON.on : ICON.off; else b.firstChild.textContent = D.set.sound ? 'Ton aus' : 'Ton an'; b.setAttribute('aria-pressed', D.set.sound); }); }

  /* ---------- Spielablauf ---------- */
  function startMatch(o) {
    M = Object.assign({ phase: 'intro', t: 0, sh: E.newShootout(Math.random() < 0.5 ? 0 : 1), nums: [0, 0] }, o); timers = []; slow = 1; paused = false;
    show(null); $('hud').hidden = false; $('hud').className = M.mode; uncall(); W.teams(E.TEAMS[M.teams[0]], E.TEAMS[M.teams[1]]); W.crown.visible = W.conf.visible = false; W.shooter.root.visible = W.keeper.root.visible = true;
    drawScore(); hudFor(null); reset(0); W.view('intro', true); W.cheerTo = [0.75, 0.75]; S.level(0.55);
    const resume = M.sh.s[0].length + M.sh.s[1].length > 0; if (M.mode === 'tour') { D.tour.match = { sh: M.sh }; save(); }
    if (E.winner(M.sh) >= 0) return endMatch();
    call(M.mode === 'duo' ? 'Duell' : E.ROUNDS[D.tour.round], resume ? 'Weiter geht’s' : `${E.TEAMS[M.teams[M.sh.first]].name} beginnt`);
    W.to.pos = V(4, 3, 19); later(2.1, () => wipeTo(beginTurn));
  }
  function wipeTo(f) { $('wipe').classList.add('on'); later(0.17, () => { f(); $('wipe').classList.remove('on'); }); }
  function reset(si) {
    W.roles(si, [9, 10, 7, 11, 8, 4, 6, 3, 5, 2][M.sh.s[si].length % 10]); W.ball.position.set(0, G.ball, G.spot); W.ball.rotation.set(0.4, 0.3, 0); W.ball.visible = true; W.trailOn = false; W.tp = []; W.drawTrail();
    W.shooter.root.position.set(-1.45, 0, 14); W.shooter.root.rotation.y = Math.PI - 0.35; W.shooter.pose(POSES.hips(0), 1); W.shooter.root.rotation.x = 0; W.keeper.root.position.set(0, 0, G.keeperZ); W.keeper.root.rotation.set(0, 0, 0); W.keeper.pose(POSES.ready(0), 1);
    Object.assign(M, { shot: null, dive: null, res: null, v: null, inGoal: false, plan: null, pick: null, strikeIn: 0, spin: [0, 0], early: false, landed: false });
  }
  function hudFor(p) { $('pad').hidden = !(p === 'shoot' && M.mode === 'duo'); $('mem').hidden = !(p === 'shoot' && M.mode === 'tour'); $('power').hidden = true; W.zoneG.visible = p === 'keep'; W.aim.visible = false; $('cam').hidden = !(p === 'keep' && W.portrait); }
  function beginTurn() {
    const si = E.turn(M.sh); M.si = si; M.dec = E.isDecisive(M.sh); M.role = M.mode === 'duo' || si === 0 ? 'shoot' : 'keep'; reset(si); uncall(); $('bars').classList.toggle('on', M.dec); slow = 1;
    W.view(M.role, true); hudFor(M.role); drawScore(); W.cheerTo = [0.15, 0.15]; W.cheerTo[si] = 0.4; S.level(M.dec ? 0.3 : 0.14); layout();
    const sd = E.suddenDeath(M.sh) && M.sh.s[0].length === M.sh.s[1].length && M.sh.s[0].length === 5;
    if (M.dec) flash('Entscheidender Schuss'); else if (sd) flash('Jetzt einzeln!');
    if (M.role === 'shoot') { M.phase = 'aim'; M.t = 0; drawMem();
      hint(M.mode === 'duo' ? `Spieler ${si + 1} schießt: vom Ball zum Tor wischen. Spieler ${other(si) + 1} hält: ein Feld im kleinen Tor wählen.` : D.seen.shoot < 3 ? 'Vom Ball zum Tor wischen oder ziehen. Schnell gibt Kraft, ein Bogen gibt Effet.' : 'Du schießt'); S.whistle(); }
    else { M.phase = 'ready'; M.t = 0; M.plan = E.cpuPlan(cfg(), E.TEAMS[M.teams[1]].st); hint(D.seen.keep < 3 ? 'Achte auf Blick und Hüfte des Schützen. Tippe kurz vor dem Schuss auf eine Ecke.' : 'Du hältst'); W.rings.forEach(r => { r.userData.f.opacity = 0; r.userData.m.opacity = 0.75; }); later(1, () => { S.whistle(); M.phase = 'run'; M.t = 0; M.strikeIn = M.plan.run; }); }
  }
  function flash(t) { call(t, '', false); $('call').classList.add('mini'); later(1.3, uncall); }

  function shoot(sw, aim) {
    const c = cfg(); M.shot = E.makeShot(aim.x, aim.y, sw.power, sw.curve, c.scatter); M.phase = 'run'; M.t = 0; M.strikeIn = 0.62; M.runDur = 0.62; hint(''); $('power').hidden = true; W.aim.visible = false; uncall();
    if (M.mode === 'tour') { M.dive = E.keeperDecide(M.shot, D.mem, c, E.TEAMS[M.teams[1]].st); D.seen.shoot++; } else if (M.pick !== null) M.dive = E.humanDive(M.pick, -0.05, c);
  }
  // Der Mensch im Tor wählt eine Ecke
  function pickZone(z) {
    if (!M || paused || screen) return;
    if (M.mode === 'duo') { if (M.phase === 'aim' || (M.phase === 'run')) { M.pick = z; if (M.phase === 'run') M.dive = E.humanDive(z, Math.max(-0.05, -M.strikeIn), cfg()); } else if (M.phase === 'fly' && !M.dive && !M.res) M.dive = E.humanDive(z, M.t, cfg()); S.click(); return; }
    if (M.role !== 'keep' || M.dive || M.res || (M.phase !== 'run' && M.phase !== 'fly')) return;
    const t = M.phase === 'run' ? -M.strikeIn : M.t; M.dive = E.humanDive(z, Math.max(-0.1, t), cfg()); D.seen.keep++; S.click(); hint('');
    W.rings.forEach(r => { const me = r.userData.z === z; r.userData.f.opacity = me ? 0.75 : 0; r.userData.m.opacity = me ? 1 : 0.2; });
    if (t < -0.55 && Math.random() < cfg().switchP && M.plan.zone % 3 === z % 3) { M.early = true; const o = [0, 2, 3, 5].filter(q => q % 3 !== z % 3); M.plan.zone = o[Math.floor(Math.random() * o.length)]; M.plan.shot = E.cpuShotTo(M.plan.zone, cfg(), E.TEAMS[M.teams[1]].st); M.plan.glance = Math.sign(M.plan.zone % 3 - 1); }
  }
  function strike() {
    if (!M.shot) M.shot = M.plan.shot; M.phase = 'fly'; M.t = 0; S.kick(); W.trailOn = true; M.spin = [-14 - M.shot.power * 10, M.shot.curve * 26]; W.cheerTo = [0.3, 0.3];
    if (M.dec && !calm) { slow = 0.3; W.to.fov = W.cur.fov * 0.84; }
  }
  function resolve(kind) {
    M.res = kind; const goal = /tor$/.test(kind), sh = M.shot, si = M.si; M.goal = goal; const why = M.dive && M.dive.why;
    E.record(M.sh, goal); M.phase = 'after'; M.t = 0; M.wasDec = M.dec;
    if (M.mode === 'tour') { const s = D.stats; if (si === 0) { s.shots++; if (goal) s.goals++; E.remember(D.mem, E.zoneOf(sh.x, sh.y)); } else { s.faced++; if (kind === 'gehalten') s.saves++; } save(); }
    const T = { tor: 'Tor!', 'pfosten-tor': 'Tor!', 'latte-tor': 'Tor!', pfosten: 'Pfosten!', latte: 'Latte!', vorbei: 'Vorbei!', 'drüber': 'Drüber!', gehalten: 'Gehalten!' }[kind]; let s = '';
    if (kind === 'pfosten-tor') s = 'Vom Innenpfosten ins Netz'; else if (kind === 'latte-tor') s = 'Von der Latte ins Netz';
    else if (M.role === 'shoot' && M.mode === 'tour') { if (kind === 'gehalten') s = why === 'gelesen' ? 'Der Torwart hat den Schuss gelesen' : D.mem[M.dive.zone] > 1.6 ? 'Er kennt deine Lieblingsecke' : 'Richtig geahnt'; else if (goal && Math.abs(sh.curve) > 0.45) s = 'Mit Effet um den Torwart'; else if (sh.power > 1.02 && kind === 'drüber') s = 'Zu viel Kraft'; }
    else if (M.role === 'keep') { if (goal) s = !M.dive ? 'Keine Ecke gewählt' : M.early ? 'Zu früh gewählt, er hat es gesehen' : M.dive.t0 > 0.18 ? 'Zu spät gewählt' : M.dive.zone % 3 === M.plan.zone % 3 ? 'Richtige Seite, falsche Höhe' : ''; else if (kind === 'gehalten') s = 'Starke Parade'; }
    drawScore(); W.zoneG.visible = false; hint(''); $('mem').hidden = $('pad').hidden = true;
    const mineGood = M.mode === 'duo' || (si === 0) === goal; call(T, s, mineGood && (goal || kind === 'gehalten')); $('call').classList.remove('mini');
    W.cheerTo = [0.05, 0.05]; W.cheerTo[goal ? si : other(si)] = 1; S.level(1); (M.mode === 'duo' ? goal : mineGood) ? S.cheer() : S.groan(); later(0.9, () => S.level(0.55));
    if (goal) W.shakeT = calm ? 0 : 0.35;
    const over = E.winner(M.sh) >= 0;
    if (M.dec && !calm) { slow = 0.32; later(0.28, () => { slow = 1; }); }
    M.next = false; later(over ? 3 : 2.05, advance); later(0.75, () => { M.next = true; }); later(0.8, () => { $('cam').hidden = true; });
  }
  function advance() { if (!M || M.phase !== 'after' || M.gone) return; M.gone = true; timers = []; $('bars').classList.remove('on'); const over = E.winner(M.sh) >= 0; wipeTo(() => { M.gone = false; over ? endMatch() : beginTurn(); }); }

  function endMatch() {
    const w = E.winner(M.sh); timers = []; slow = 1; uncall(); $('hud').hidden = true; $('bars').classList.remove('on'); $('wipe').classList.remove('on'); hudFor(null); S.level(0.5); M.phase = 'done';
    const g = [E.goals(M.sh, 0), E.goals(M.sh, 1)]; M.final = g; W.roles(w, 10); scenePodium(M.mode === 'duo' || w === 0);
    if (M.mode === 'duo') return show('duoEnd');
    const s = D.stats; s.games++; if (w === 0) s.wins++; M.round = D.tour.round; E.finishRound(D.tour, M.sh); if (D.tour.state === 'sieg') s.titles[D.tour.diff]++; save();
    if (D.tour.state === 'sieg') { S.fanfare(); S.level(1); W.conf.visible = W.crown.visible = true; } show('result');
  }
  function scenePodium(happy) { W.view('champ', true); W.ball.visible = true; W.ball.position.set(0, G.ball, G.spot); W.trailOn = false; W.keeper.root.visible = false; W.shooter.root.visible = true; W.shooter.root.position.set(W.portrait ? 0.15 : -1.5, 0, W.portrait ? 6.6 : 8.6); W.shooter.root.rotation.y = 0.12; W.crown.visible = M.mode === 'tour' && !!D.tour && D.tour.state === 'sieg'; M.happy = happy; W.cheerTo = [1, 1]; W.cheerTo[E.winner(M.sh) === 0 ? 1 : 0] = 0.1; }

  /* ---------- Ball nach dem Schuss ---------- */
  const nB = V(0, 1.1, -2.44).normalize();
  function freeBall(dt) {
    const b = W.ball.position, v = M.v, n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n; let deep = null, ds = 0;
    for (let i = 0; i < n; i++) {
      v.y -= 9.81 * h;
      if (M.inGoal) for (const [q, s] of [[nB, b.y * nB.y + (b.z + 2.05) * nB.z + G.ball], [V(Math.sign(b.x), 0, 0), Math.abs(b.x) - G.hw + G.ball], [V(0, 1, 0), b.y - G.h + G.ball]]) if (s > 0) { const vn = v.dot(q); v.addScaledVector(q, (-850 * s - 26 * vn) * h); v.multiplyScalar(1 - 3.5 * h); if (s > ds) { ds = s; deep = q; } if (!M.landed && vn > 3) { M.landed = true; S.net(); } }
      b.addScaledVector(v, h);
      if (b.y < G.ball) { b.y = G.ball; if (v.y < -0.8) v.y *= -0.52; else v.y = 0; v.x *= 1 - 1.6 * h * 10; v.z *= 1 - 1.6 * h * 10; }
      if (!M.inGoal && b.z < -5.2 && b.y < 0.95 && v.z < 0 && W.boardEnd.visible) { v.z *= -0.35; b.z = -5.2; }
      if (b.z < -9 && v.z < -2) v.multiplyScalar(0.02);
      if (!M.inGoal && M.phase === 'after' && b.z > 0 && b.z + v.z * h < 0.15 && Math.abs(b.x) < G.hw + 0.2 && b.y < 2.6) v.z = Math.abs(v.z) * 0.3 + 0.3;
    }
    if (deep) W.net.push(b, deep, Math.min(0.85, ds));
    W.ball.rotation.x += v.z * dt / G.ball * 0.4; W.ball.rotation.z -= v.x * dt / G.ball * 0.4;
  }

  /* ---------- Figuren ---------- */
  function animate(dt, t) {
    const s = W.shooter, k = W.keeper, f = r => 1 - Math.exp(-dt * r), p = M ? M.phase : 'idle';
    if (p === 'done') { s.pose(M.happy ? POSES.cheer(t) : POSES.sad(t), f(9)); return; }
    if (!M) return;
    // Schütze
    const tell = cfg().tell, gl = M.plan ? -M.plan.glance : 0, real = M.plan ? -(M.plan.zone % 3 - 1) : M.shot ? -Math.sign(M.shot.x) : 0;
    if (p === 'aim' || p === 'intro') s.pose(POSES.hips(t), f(8));
    else if (p === 'ready') { const o = POSES.hips(t); o.head = [0.02, M.t > 0.35 ? gl * 0.75 * tell : 0]; s.pose(o, f(8)); }
    else if (p === 'run') {
      const R = M.plan ? M.plan.run : M.runDur, x0 = -1.45, z0 = 14, u = clamp(M.t / R, 0, 1), e = M.plan ? (u < 0.25 ? 0.05 * u / 0.25 : 0.05 + 0.95 * Math.pow((u - 0.25) / 0.75, 1.25)) : u, tx = -0.17, tz = 11.3, left = M.strikeIn;
      const px = x0 + (tx - x0) * e, pz = z0 + (tz - z0) * e, sp = Math.hypot(px - s.root.position.x, pz - s.root.position.z); s.root.position.set(px, 0, pz); s.ph += sp * 3.7; s.root.rotation.y = Math.PI - 0.42 * (1 - u * 0.7);
      if (left < 0.17) { s.pose(POSES.windup, f(24)); } else { const o = POSES.run(s.ph, clamp(sp / dt / 3.2, 0.12, 1)); if (M.plan && u < 0.55) o.head = [-0.05, gl * 0.8 * tell]; s.pose(o, f(26)); }
      if (M.plan && left < 0.42) s.hip.rotation.y += (real * 0.62 * tell - s.hip.rotation.y) * f(14); // Hüfte dreht sich zur Ecke
    }
    else if (p === 'fly') { s.pose(POSES.kick, f(M.t < 0.12 ? 38 : 9)); s.root.position.z += (10.75 - s.root.position.z) * f(4); }
    else if (p === 'after') { s.pose(M.goal ? POSES.cheer(t) : POSES.sad(t), f(7)); }
    // Torwart
    const ft = p === 'fly' ? M.t : p === 'after' ? M.t + M.shot.T : p === 'run' ? -M.strikeIn : -9;
    if (M.dive && ft >= M.dive.t0) {
      const q = E.keeperAt(M.dive, ft), sd = Math.sign(q.a) || 1, fall = clamp((ft - M.dive.t0 - M.dive.D) / 0.38, 0, 1), low = Math.abs(q.a) > 0.3 ? fall * fall : 0, a = q.a + (sd * 1.5 - q.a) * low;
      k.hip.position.set(q.hx, q.hy + ((Math.abs(q.a) > 0.3 ? 0.2 : 0.86) - q.hy) * (Math.abs(q.a) > 0.3 ? low : fall), 0); k.hip.rotation.set(0, 0, -a);
      const e = q.e, up = 2.95 * e + 0.85 * (1 - e), mid = Math.abs(M.dive.tx) < 0.5;
      const o = mid ? { tor: [0.1], aL: [-1.5 * e, 0, 0.25], aR: [-1.5 * e, 0, -0.25], fL: [-0.4], fR: [-0.4], lL: [-0.3, 0, 0.2], lR: [-0.3, 0, -0.2], kL: [0.5], kR: [0.5] }
        : { tor: [0.06], head: [-0.15], aL: [-0.15, 0, up], aR: [-0.15, 0, -up], fL: [-0.1], fR: [-0.1], lL: [-0.1, 0, sd > 0 ? 0.35 : 0.1], lR: [-0.1, 0, sd > 0 ? -0.1 : -0.35], kL: [sd > 0 ? 0.9 : 0.15], kR: [sd > 0 ? 0.15 : 0.9] };
      const hx = k.hip.rotation.clone(), hp = k.hip.position.clone(); k.pose(o, f(20)); k.hip.rotation.copy(hx); k.hip.position.copy(hp);
    } else if (p === 'after' && M.res !== 'gehalten') k.pose(M.goal ? POSES.sad(t) : POSES.cheer(t), f(5)); else k.pose(POSES.ready(t), f(10));
  }

  /* ---------- Takt ---------- */
  function tick(dt, real) {
    for (const x of timers.slice()) { x.t -= dt; if (x.t <= 0 && timers.includes(x)) { timers.splice(timers.indexOf(x), 1); x.f(); } }
    if (M && M.phase !== 'done') {
      M.t += dt;
      if (M.phase === 'aim' || M.phase === 'ready') { beat -= real; if (beat <= 0) { M.bn = (M.bn || 0) + 1; beat = M.dec ? 0.42 : 0.6; S.drum(M.bn % 4 === 1); } }
      if (M.phase === 'run') { M.strikeIn -= dt; if (M.strikeIn <= 0) strike(); }
      else if (M.phase === 'fly') {
        const sh = M.shot, s = M.t / sh.T, sk = 1 - G.keeperZ / G.spot, b = W.ball.position;
        if (s >= sk && !M.checked) { M.checked = true; const c = cfg(), r = M.mode === 'duo' ? c.humanR + 0.04 : M.role === 'keep' ? c.humanR : c.keepR, k = E.saveCheck(sh, M.dive, r);
          if (k.saved && !/vorbei|drüber/.test(E.atLine(sh))) { E.ballAt(sh, sk, b); const sd = Math.sign(sh.x) || 1, soft = Math.abs(sh.x) < 0.9; M.v = V(soft ? sh.x : sd * (2.5 + Math.random() * 3), 1.2 + Math.random() * 2, soft ? 2.2 : 3 + Math.random() * 3); S.catch(); W.shakeT = calm ? 0 : 0.2; resolve('gehalten'); } }
        if (!M.res) { if (s < 1) E.ballAt(sh, s, b); else {
          const a = E.ballAt(sh, 0.97), z = E.ballAt(sh, 1), h = sh.T * 0.03; M.v = V((z.x - a.x) / h, (z.y - a.y) / h, (z.z - a.z) / h); b.set(z.x, z.y, z.z); const k = E.atLine(sh), sx = Math.sign(sh.x) || 1; M.inGoal = /tor$/.test(k);
          if (/pfosten/.test(k)) { S.post(); W.net.shake(sx * 3.66, 5); M.v.x = -sx * (M.inGoal ? 7 : 4); M.v.z *= M.inGoal ? 0.7 : -0.45; if (!M.inGoal) b.z = 0.2; }
          if (/latte/.test(k)) { S.post(); W.net.shake(sh.x, 5); M.v.y = M.inGoal ? -9 : 4; M.v.z *= M.inGoal ? 0.55 : -0.4; if (!M.inGoal) { b.z = 0.2; } }
          resolve(k); } }
        W.ball.rotation.x += M.spin[0] * dt; W.ball.rotation.y += M.spin[1] * dt;
      } else if (M.phase === 'after' && M.v) freeBall(dt);
      if (M.phase === 'after' && M.t > 0.5) W.trailOn = false;
      if (M.phase !== 'fly') M.checked = false;
      // Kamera folgt dem Ball ein wenig
      if ((M.phase === 'fly' || M.phase === 'after') && !calm && W.mode === 'shoot') { const b = W.ball.position; W.to.look.x = clamp(b.x, -4, 4) * 0.22; if (M.phase === 'after' && M.goal) W.to.look.y = W.portrait ? 0.7 : 0.95; }
    }
    if (!M && screen === 'home') W.to.look.x += (Math.sin(W.t * 0.25) * 0.05 + (W.portrait ? 0.02 : -0.72) - W.to.look.x) * Math.min(1, real);
    animate(Math.max(dt, 1e-4), W.t); W.update(dt, real);
  }

  /* ---------- Eingabe ---------- */
  const ref = () => { const b = W.project(V(0, G.ball, G.spot)), g = W.project(V(0, 1.2, 0)); return { b, len: Math.hypot(b.x - g.x, b.y - g.y) }; };
  function swipe(now) { const p = drag.pts.slice(); if (now && p.length) { const l = p[p.length - 1]; p.push({ x: l.x, y: l.y, t: now }); } const r = ref(), sw = E.readSwipe(p, r.len); return sw && { sw, aim: W.pick(r.b.x + sw.dx, r.b.y + sw.dy) }; }
  function down(e) {
    S.unlock(); if (!M || paused || screen || e.button > 0) return;
    if (M.phase === 'after' && M.next) return advance();
    if (M.phase === 'aim' && drag.id === null) { drag.id = e.pointerId; drag.pts = [{ x: e.clientX, y: e.clientY, t: e.timeStamp / 1000 }]; try { $('c').setPointerCapture(e.pointerId); } catch (x) {} $('power').hidden = false; $('pad').style.opacity = 1; }
    else if (M.role === 'keep' && (M.phase === 'run' || M.phase === 'fly')) { const p = W.pick(e.clientX, e.clientY); pickZone(Math.abs(p.x) < 1.15 ? 1 : (p.x < 0 ? 0 : 2) + (p.y > 1.22 ? 3 : 0)); }
  }
  function move(e) { if (e.pointerId !== drag.id) return; const l = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of l.length ? l : [e]) drag.pts.push({ x: q.clientX, y: q.clientY, t: q.timeStamp / 1000 }); }
  function up(e) {
    if (e.pointerId !== drag.id) return; move(e); drag.id = null; $('power').hidden = true; W.aim.visible = false; const s = M && M.phase === 'aim' && !paused ? swipe() : null; drag.fade = 1;
    if (s) shoot(s.sw, s.aim); else if (M && M.phase === 'aim' && !paused) hint('Etwas weiter nach oben zum Tor wischen.');
  }
  const cancel = e => { if (!e || e.pointerId === drag.id) { drag.id = null; drag.pts = []; $('power').hidden = true; if (W) W.aim.visible = false; } };
  const KEYS = { q: 3, e: 5, a: 0, d: 2, s: 1, w: 1 };
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (M && !screen) return pause(); if (screen === 'pause') return act('resume'); if (screen && screen !== 'home' && screen !== 'result' && screen !== 'duoEnd') return act('home'); return; }
    if (e.repeat || !M || screen) return; if (e.key === 'p') return pause(); const z = KEYS[e.key.toLowerCase()];
    // Beim Halten sind links und rechts aus Sicht der Kamera hinter dem Tor gemeint
    if (z !== undefined) pickZone(M.role === 'keep' && z !== 1 ? z + (z % 3 ? -2 : 2) : z); else if ((e.key === ' ' || e.key === 'Enter') && M.phase === 'after' && M.next) { e.preventDefault(); advance(); }
  });

  /* ---------- Wischspur ---------- */
  const ink = $('ink'), ictx = ink.getContext('2d'); let inkDirty = false;
  function drawInk(t) {
    const live = drag.id !== null, ghost = M && !screen && M.phase === 'aim' && !live && M.t > 0.8 && M.mode === 'tour' && D.seen.shoot < 2;
    if (!live && !ghost && !(drag.fade > 0)) { if (inkDirty) { ictx.clearRect(0, 0, W.w, W.h); inkDirty = false; } return; }
    ictx.clearRect(0, 0, W.w, W.h); inkDirty = true; let p = drag.pts, a = live ? 1 : drag.fade;
    if (ghost) { const r = ref(), g = W.project(V(2.6, 1.7, 0)), u = (t * 0.55) % 1, n = Math.floor(clamp(u * 1.7, 0, 1) * 24); p = []; for (let i = 0; i <= n; i++) { const s = i / 24; p.push({ x: r.b.x + (g.x - r.b.x) * s + 34 * 4 * s * (1 - s) * 0.5, y: r.b.y + (g.y - r.b.y) * s }); } a = u > 0.75 ? (1 - u) * 4 : 1; const e = p[p.length - 1]; ictx.globalAlpha = a; ictx.strokeStyle = '#fff'; ictx.lineWidth = 3; ictx.beginPath(); ictx.arc(e.x, e.y, 17, 0, 7); ictx.stroke(); }
    ictx.lineCap = 'round'; for (let i = 1; i < p.length; i++) { const k = i / p.length; ictx.globalAlpha = a * (0.25 + 0.75 * k); ictx.strokeStyle = '#ff7a1a'; ictx.lineWidth = 3 + 9 * k; ictx.beginPath(); ictx.moveTo(p[i - 1].x, p[i - 1].y); ictx.lineTo(p[i].x, p[i].y); ictx.stroke(); } ictx.globalAlpha = 1;
    if (!live && drag.fade > 0) { drag.fade -= 0.07; if (drag.fade <= 0) drag.pts = []; }
    if (live) { const s = swipe(performance.now() / 1000), pw = s ? s.sw.power : 0; $('power').firstElementChild.style.transform = `scaleX(${clamp(pw / 1.25, 0, 1)})`; $('power').classList.toggle('hot', pw > 1); if (s && M.mode === 'tour' && cfg().aim) { W.aim.visible = true; W.aim.position.set(clamp(s.aim.x, -6, 6), clamp(s.aim.y, 0.11, 5), 0.05); } }
  }

  /* ---------- Menüs ---------- */
  const btn = (a, t, s, c) => `<button class="btn ${c || ''}" data-a="${a}"><span>${t}</span>${s ? `<small>${s}</small>` : ''}</button>`;
  const head = (t, a) => `<div class="head"><h2>${t}</h2><button class="ico" data-a="${a || 'home'}" aria-label="Schließen">${ICON.x}</button></div>`;
  const teamGrid = (sel, a, dis) => `<div class="teams">${E.TEAMS.map((t, i) => `<button class="team" data-a="${a}" data-i="${i}" aria-label="${t.name}" aria-pressed="${i === sel}" ${i === dis ? 'disabled' : ''}>${crest(i)}<span>${t.name}</span><b>${t.id}</b></button>`).join('')}</div>`;
  const tree = T => { const tie = g => { const me = g && g.t.includes(T.team); return g ? `<div class="tie ${me ? 'me' : ''}">${g.t.map((t, k) => `<div class="${g.g && g.w !== t ? 'out' : ''}">${crest(t)}${E.TEAMS[t].id}<b>${g.g ? g.g[k] : ''}</b></div>`).join('')}</div>` : '<div class="tie"><div class="open">offen</div><div class="open">offen</div></div>'; };
    return `<div class="labels">${E.ROUNDS.map(r => `<h3>${r}</h3>`).join('')}</div><div class="tree">${[4, 2, 1].map((n, k) => `<div>${Array.from({ length: n }, (_, i) => tie(T.rounds[k] && T.rounds[k][i])).join('')}</div>`).join('')}</div>`; };
  const oppo = () => E.myGame(D.tour).t.find(t => t !== D.tour.team);
  const vs = (a, b, mid) => `<div class="vs"><div>${crest(a)}${E.TEAMS[a].name}</div><strong>${mid}</strong><div>${crest(b)}${E.TEAMS[b].name}</div></div>`;
  const running = () => D.tour && D.tour.state === 'läuft';
  const VIEW = {
    home() { const t = D.stats.titles, n = t.leicht + t.normal + t.schwer; return `<section class="home"><header><h1>Elferkönig</h1><p>${n ? `${n === 1 ? 'Ein Titel' : n + ' Titel'} geholt. Die Krone will verteidigt werden.` : 'Fünf Schüsse, ein Torwart mit gutem Gedächtnis und eine Krone.'}</p></header><nav>
      ${running() ? btn('continue', 'Turnier fortsetzen', `${E.ROUNDS[D.tour.round]}<br>${E.DIFF[D.tour.diff].label}`, 'p') + btn('setup', 'Neues Turnier') : btn('setup', 'Turnier starten', '8 Teams, 3 Runden', 'p')}
      ${btn('duo', 'Zwei Spieler', 'an einem Gerät')}<div class="two">${btn('help', 'So geht’s')}${btn('stats', 'Statistik')}<button class="btn" data-a="sound"><span></span></button>${btn('full', 'Vollbild')}</div>
      <footer><span>Fast-Shift_J Studios</span><span>Alle Teams sind erfunden</span><claude-share></claude-share></footer></nav></section>`; },
    setup: () => `<div class="shade"><div class="card">${head('Neues Turnier')}<div><h3>Dein Team</h3>${teamGrid(D.set.team, 'team')}</div><div><h3>Schwierigkeit</h3><div class="seg">${Object.keys(E.DIFF).map(k => `<button data-a="diff" data-k="${k}" aria-pressed="${k === D.set.diff}">${E.DIFF[k].label}</button>`).join('')}</div><p class="note" style="margin-top:8px">${{ leicht: 'Mit Zielmarke. Schützen verraten sich deutlich.', normal: 'Der Torwart merkt sich deine Ecken. Wer zu früh springt, wird verladen.', schwer: 'Flinker Torwart mit starkem Gedächtnis. Schützen täuschen mit dem Blick.' }[D.set.diff]}</p></div>${running() ? '<p class="note">Das laufende Turnier wird dadurch ersetzt.</p>' : ''}${btn('newTour', 'Auslosen', '', 'p')}</div></div>`,
    bracket() { const o = oppo(); return `<div class="shade"><div class="card">${head(E.ROUNDS[D.tour.round])}${vs(D.tour.team, o, D.tour.match ? D.tour.match.sh.s.map(a => a.filter(Boolean).length).join(':') : 'gegen')}${tree(D.tour)}${btn('play', D.tour.match ? 'Weiterspielen' : 'Anpfiff', E.DIFF[D.tour.diff].label, 'p')}</div></div>`; },
    result() { const T = D.tour, w = M.final[0] > M.final[1], champ = T.state === 'sieg'; return `<div class="shade low"><div class="card">${champ ? '<h2>Du bist Elferkönig!</h2>' : `<h2>${w ? 'Gewonnen!' : 'Ausgeschieden'}</h2>`}${vs(M.teams[0], M.teams[1], M.final.join(':'))}${champ ? `<p>${E.TEAMS[T.team].name} holt den Titel auf „${E.DIFF[T.diff].label}“.</p>` : w ? '' : `<p>Aus im ${E.ROUNDS[M.round]}. Den Titel holt ${E.TEAMS[T.rounds[2][0].w].name}.</p>`}<div class="stack">${w && !champ ? btn('bracket', 'Weiter ins ' + E.ROUNDS[T.round], '', 'p') : btn('again', 'Neues Turnier', '', 'p')}${w && !champ ? btn('home', 'Hauptmenü') : `<div class="two">${btn('final', 'Turnierbaum')}${btn('home', 'Hauptmenü')}</div>`}</div></div></div>`; },
    final: () => `<div class="shade"><div class="card">${head('Turnierbaum')}${tree(D.tour)}${btn('again', 'Neues Turnier', '', 'p')}</div></div>`,
    duo: () => `<div class="shade"><div class="card duocard">${head('Zwei Spieler')}<div><h3>Spieler 1</h3>${teamGrid(D.set.duo[0], 'd0', D.set.duo[1])}</div><div><h3>Spieler 2</h3>${teamGrid(D.set.duo[1], 'd1', D.set.duo[0])}</div><p class="note">Ihr spielt gleichzeitig: Einer wischt den Schuss, der andere wählt im kleinen Tor eine Ecke. Vor dem Schuss darf der Torwart umentscheiden. An der Tastatur: Q E oben, A D unten, S Mitte.</p>${btn('playDuo', 'Anpfiff', '', 'p')}</div></div>`,
    duoEnd() { const w = M.final[0] > M.final[1] ? 0 : 1; return `<div class="shade low"><div class="card"><h2>Spieler ${w + 1} gewinnt!</h2>${vs(M.teams[0], M.teams[1], M.final.join(':'))}<div class="stack">${btn('playDuo', 'Revanche', '', 'p')}${btn('home', 'Hauptmenü')}</div></div></div>`; },
    pause: () => `<div class="shade"><div class="card" style="width:min(100%,420px)"><h2>Pause</h2>${btn('resume', 'Weiter', '', 'p')}<button class="btn" data-a="sound"><span></span></button>${btn('helpP', 'So geht’s')}${btn('quit', 'Hauptmenü', M.mode === 'tour' ? 'Spielstand bleibt' : 'Duell endet')}</div></div>`,
    help: b => `<div class="shade"><div class="card">${head('So geht’s', b === 'pause' ? 'pauseBack' : 'home')}<div class="help">
      <svg viewBox="0 0 44 44"><circle cx="12" cy="35" r="6" fill="none" stroke="currentColor" stroke-width="3"/><path d="M15 27C17 15 24 9 36 8" fill="none" stroke="#ff7a1a" stroke-width="5" stroke-linecap="round"/></svg><p><b>Schießen.</b> Wische oder ziehe vom Ball ins Tor. Dort, wo du loslässt, soll er hin.</p>
      <svg viewBox="0 0 44 44"><path d="M4 30h36v8H4z" opacity=".25"/><path d="M4 30h27v8H4z" fill="#ff7a1a"/><path d="M31 25h3v18h-3zM6 20L20 6l3 3-14 14z"/></svg><p><b>Kraft.</b> Schnelles Wischen schießt hart. Über der roten Marke steigt der Ball und wird ungenau.</p>
      <svg viewBox="0 0 44 44"><path d="M10 40C36 32 36 16 14 5" fill="none" stroke="#ff7a1a" stroke-width="5" stroke-linecap="round"/><path d="M10 40L14 5" stroke="currentColor" stroke-width="2" stroke-dasharray="4 4"/></svg><p><b>Effet.</b> Wische einen Bogen. Der Torwart springt oft in die falsche Richtung.</p>
      <svg viewBox="0 0 44 44"><path d="M4 38V8h36v30" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="32" cy="17" r="6" fill="#ff7a1a"/></svg><p><b>Halten.</b> Lies Blick und Hüfte des Schützen und tippe kurz vor dem Schuss auf eine Ecke. Zu früh verrät dich, zu spät reicht nicht.</p>
      <svg viewBox="0 0 44 44"><path d="M4 38V8h36v30" fill="none" stroke="currentColor" stroke-width="4"/><path d="M8 24h9v14H8z" fill="#ff7a1a"/><path d="M18 24h9v14h-9z" fill="#ff7a1a" opacity=".35"/></svg><p><b>Gedächtnis.</b> Das kleine Tor zeigt, welche Ecken sich der Torwart gemerkt hat. Wechsle ab.</p></div>
      <p class="note">Tastatur beim Halten: Q E oben, A D unten, S Mitte. Esc für Pause.</p></div></div>`,
    stats() { const s = D.stats, q = (a, b) => b ? Math.round(a / b * 100) + ' %' : '–'; return `<div class="shade"><div class="card">${head('Statistik')}<div><h3>Titel</h3><div class="fig" style="grid-template-columns:repeat(3,1fr)">${Object.keys(E.DIFF).map(k => `<div><b>${s.titles[k]}</b>${E.DIFF[k].label}</div>`).join('')}</div></div><div><h3>Turnierspiele</h3><div class="fig"><div><b>${s.games}</b>Spiele</div><div><b>${s.wins}</b>Siege</div><div><b>${q(s.goals, s.shots)}</b>Schüsse drin</div><div><b>${q(s.saves, s.faced)}</b>gehalten</div></div></div>${btn('wipeAsk', 'Fortschritt löschen')}</div></div>`; },
    wipeAsk: () => `<div class="shade"><div class="card" style="width:min(100%,420px)"><h2>Alles löschen?</h2><p>Titel, Statistik, laufendes Turnier und das Gedächtnis des Torwarts werden entfernt.</p>${btn('wipeYes', 'Löschen')}${btn('stats', 'Behalten', '', 'p')}</div></div>`
  };
  function show(name, arg) { const f = document.activeElement, fa = f && f.dataset && f.dataset.a, fi = f && f.dataset && (f.dataset.i || f.dataset.k), old = screen, top = $('ui').scrollTop; screen = name; $('ui').innerHTML = name ? VIEW[name](arg) : ''; if (old === name) $('ui').scrollTop = top; else $('ui').scrollTop = 0; icons();
    if (name === 'home') homeScene(); if (old === name && fa) { const b = [...$('ui').querySelectorAll(`[data-a="${fa}"]`)].find(x => (x.dataset.i || x.dataset.k) === fi); if (b) b.focus({ preventScroll: true }); } }
  function homeScene() { M = null; timers = []; slow = 1; paused = false; $('hud').hidden = true; uncall(); $('bars').classList.remove('on'); $('wipe').classList.remove('on'); W.zoneG.visible = W.aim.visible = W.conf.visible = false; W.shooter.root.visible = W.keeper.root.visible = false; W.ball.visible = W.crown.visible = true; W.ball.position.set(0, G.ball, G.spot); W.ball.rotation.set(0.5, 0.4, 0); W.trailOn = false; W.cheerTo = [0.3, 0.3]; S.level(0.12); if (W.mode !== 'home') W.view('home', true); }
  function pause() { if (!M || screen || M.phase === 'done') return; paused = true; cancel(); show('pause'); S.suspend(); }
  function act(a, el) {
    const i = el && +el.dataset.i;
    switch (a) {
      case 'home': case 'quit': S.resume(); show('home'); break;
      case 'setup': case 'again': if (M) homeScene(); show('setup'); break;
      case 'team': D.set.team = i; save(); show('setup'); break;
      case 'diff': D.set.diff = el.dataset.k; save(); show('setup'); break;
      case 'newTour': D.tour = E.newTournament(D.set.team, D.set.diff); save(); show('bracket'); break;
      case 'continue': show('bracket'); break;
      case 'bracket': homeScene(); show('bracket'); break;
      case 'play': startMatch({ mode: 'tour', diff: D.tour.diff, teams: [D.tour.team, oppo()], ...(D.tour.match ? { sh: D.tour.match.sh } : {}) }); break;
      case 'd0': case 'd1': D.set.duo[+a[1]] = i; save(); show('duo'); break;
      case 'playDuo': startMatch({ mode: 'duo', teams: D.set.duo.slice() }); break;
      case 'pause': pause(); break;
      case 'resume': S.resume(); show(null); paused = false; break;
      case 'pauseBack': show('pause'); break;
      case 'helpP': show('help', 'pause'); break;
      case 'sound': D.set.sound = !D.set.sound; S.set(D.set.sound); save(); icons(); break;
      case 'full': { const d = document, e = d.documentElement, p = d.fullscreenElement ? d.exitFullscreen() : e.requestFullscreen ? e.requestFullscreen() : null; if (p && p.catch) p.catch(() => {}); break; }
      case 'wipeYes': { const s = D.set; D = fresh(); D.set = s; save(); show('stats'); break; }
      default: show(a);
    }
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; S.unlock(); S.click(); act(b.dataset.a, b); });

  function layout() {
    const w = W.w, h = W.h, d = Math.min(devicePixelRatio || 1, 2); if (ink.width !== Math.round(w * d) || ink.height !== Math.round(h * d)) { ink.width = w * d; ink.height = h * d; ictx.scale(d, d); }
    const pw = Math.min(w * 0.68, 340), ph = Math.min(pw * 1.05, h * 0.34), y = $('top').offsetHeight + 24; W.pipR = { x: Math.round((w - pw) / 2), y, w: Math.round(pw), h: Math.round(ph) };
    const c = $('cam').style; c.left = W.pipR.x - 3 + 'px'; c.top = y - 3 + 'px'; c.width = W.pipR.w + 6 + 'px'; c.height = W.pipR.h + 6 + 'px'; if (M && M.role === 'keep' && (M.phase === 'ready' || M.phase === 'run')) $('cam').hidden = !W.portrait;
  }
  function onResize() { W.resize(); layout(); if (M && M.phase === 'done') { const h = M.happy; scenePodium(h); } }

  // Bildrate messen und die Grafik bei Bedarf stufenweise vereinfachen
  const perf = { n: 0, sum: 0, base: 0, stop: false, skip: 40 };
  function measure(ms) { if (perf.stop || paused || document.hidden || ms > 1500) return; if (perf.skip > 0) { perf.skip -= Math.max(1, ms / 16); return; } perf.sum += ms; if (++perf.n < 80 && !(perf.n >= 12 && perf.sum > 1800)) return; const a = perf.sum / perf.n; perf.n = perf.sum = 0;
    if (W.q === 0) perf.base = a;
    // Bringt auch die einfachste Stufe nichts, ist der Bildschirm selbst gedrosselt (z. B. Stromsparmodus): volle Qualität zurück
    if (W.q === 3) { perf.stop = true; if (perf.base && a > perf.base * 0.85) { W.setQuality(0); D.set.q = 0; } return; }
    if (a > 23) { W.setQuality(W.q + 1); D.set.q = W.q; perf.skip = 20; } }
  let last = 0, auto = true;
  function frame(now) {
    requestAnimationFrame(frame); const ms = now - last; last = now; if (!auto) return; measure(ms); const real = Math.min(ms / 1000, 0.05);
    if (!paused) tick(real * slow, real); drawInk(now / 1000); W.render(!$('cam').hidden && !$('hud').hidden ? W.pipR : null);
  }

  async function boot() {
    try { await Promise.race([Promise.all(['900 40px "Sofia Sans Extra Condensed"', '800 40px "Sofia Sans Extra Condensed"'].map(f => document.fonts.load(f))), wait(1800)]); } catch (e) {}
    try { W = new World($('c')); } catch (e) { console.error(e); $('ui').innerHTML = '<section class="home"><h1>Elferkönig</h1><p class="load">Dieses Gerät oder dieser Browser stellt kein WebGL bereit. Bitte einen aktuellen Browser verwenden oder die Hardwarebeschleunigung einschalten.</p></section>'; return; }
    S.set(D.set.sound); if (D.set.q) W.setQuality(clamp(D.set.q, 0, 3)); W.teams(E.TEAMS[D.set.team], E.TEAMS[D.set.team ? 0 : 3]);
    $('pad').innerHTML = [[3, -45, 'Q', 'oben links'], [1, 0, 'S', 'Mitte'], [5, 45, 'E', 'oben rechts'], [0, -90, 'A', 'unten links'], [2, 90, 'D', 'unten rechts']].map(([z, d, k, l]) => `<button data-z="${z}" aria-label="${l}">${z === 1 ? '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/></svg>' : arrow(d)}<kbd>${k}</kbd></button>`).join('');
    $('pad').addEventListener('pointerdown', e => { const b = e.target.closest('[data-z]'); if (b) { e.preventDefault(); S.unlock(); pickZone(+b.dataset.z); } });
    const c = $('c'); c.addEventListener('pointerdown', down); c.addEventListener('pointermove', move); c.addEventListener('pointerup', up); c.addEventListener('pointercancel', cancel); c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('webglcontextlost', e => { e.preventDefault(); pause(); }); addEventListener('resize', onResize); document.addEventListener('visibilitychange', () => { if (document.hidden) { pause(); S.suspend(); } else if (!paused) S.resume(); });
    document.addEventListener('touchmove', e => { if (!e.target.closest('#ui')) e.preventDefault(); }, { passive: false });
    layout(); show('home');
    const h = window.claude && window.claude.hot; if (h && h.snapshot) h.snapshot(() => ({ in: !!(M && M.mode === 'tour' && M.phase !== 'done') })); const go = d => { if (d && d.in && running()) show('bracket'); }; if (h) h.ready ? h.ready(go) : go(h.data);
    requestAnimationFrame(t => { last = t; frame(t); }); initCloud();
  }
  // Zugriff für automatische Tests
  window.__EK = { get W() { return W; }, get M() { return M; }, get D() { return D; }, get screen() { return screen; }, get slow() { return slow; }, get paused() { return paused; }, manual() { auto = false; }, step(s) { const n = Math.round(s * 60); for (let i = 0; i < n; i++) if (!paused) tick(slow / 60, 1 / 60); }, draw() { drawInk(performance.now() / 1000); W.render(!$('cam').hidden && !$('hud').hidden ? W.pipR : null); }, act, tick };
  boot();
})();
