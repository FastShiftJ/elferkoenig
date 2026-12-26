/* Elferkönig – 3D-Welt: Stadion, Fans, Tor mit Netz, Spieler, Ball, Kamera */
(function () {
  'use strict';
  const T = THREE, E = EK, V = (x, y, z) => new T.Vector3(x, y, z), clamp = E.clamp, G = E.GOAL;

  const canvasTex = (w, h, draw, o) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; Object.assign(t, o || {}); return t;
  };
  const rnd = (seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647)(4711);

  // Mehrere Meshes zu einer Geometrie mit Farben pro Ecke verschmelzen
  function bake(rootObj) {
    rootObj.updateMatrixWorld(true);
    const inv = rootObj.matrixWorld.clone().invert(), P = [], N = [], C = [], c = new T.Color();
    rootObj.traverse(o => {
      if (!o.isMesh || o.userData.noBake) return;
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(inv.clone().multiply(o.matrixWorld));
      c.copy(o.material.color);
      P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array);
      for (let i = 0; i < g.attributes.position.count; i++) C.push(c.r, c.g, c.b);
    });
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    return g;
  }

  /* ---------- Spielerfigur ---------- */
  // Blickrichtung +z. "R" ist die rechte Körperseite (−x).
  const SKIN = ['#f0c39e', '#c98d62', '#8d5a3a', '#e3ab80', '#5f3b26'], HAIR = ['#2a1a12', '#5a3a1f', '#c9a25a', '#141414', '#8a3c1c'];
  const geo = {};
  function shape(k, make) { return geo[k] || (geo[k] = make()); }
  class Rig {
    constructor(gloves) {
      const L = c => new T.MeshLambertMaterial({ color: c });
      this.m = { shirt: L('#fff'), shorts: L('#fff'), socks: L('#fff'), skin: L(SKIN[0]), hair: L(HAIR[0]), boot: L('#1b1b1f'), glove: L('#f7f7f2'), eye: L('#14181c') };
      const m = this.m, root = this.root = new T.Group(), hip = this.hip = new T.Group(); root.add(hip); hip.position.y = 0.92;
      const mesh = (g, mat, p, x, y, z, sx, sy, sz) => { const o = new T.Mesh(g, mat); o.position.set(x || 0, y || 0, z || 0); if (sx) o.scale.set(sx, sy, sz); o.castShadow = true; p.add(o); return o; };
      const cap = (r, l) => shape('c' + r + '_' + l, () => new T.CapsuleGeometry(r, l, 3, 10));
      mesh(cap(0.15, 0.08), m.shorts, hip, 0, 0, 0, 1.12, 0.9, 0.85);
      const tor = this.tor = new T.Group(); tor.position.y = 0.06; hip.add(tor);
      mesh(cap(0.165, 0.26), m.shirt, tor, 0, 0.24, 0, 1.18, 1, 0.78);
      mesh(cap(0.1, 0.26), m.shirt, tor, 0, 0.45, 0, 1, 1, 0.9).rotation.z = Math.PI / 2;
      const num = this.num = mesh(shape('num', () => new T.PlaneGeometry(0.27, 0.27)), new T.MeshLambertMaterial({ transparent: true }), tor, 0, 0.3, -0.136); num.rotation.y = Math.PI; num.castShadow = false; num.userData.noBake = true;
      const head = this.head = new T.Group(); head.position.y = 0.6; tor.add(head);
      mesh(cap(0.055, 0.08), m.skin, head, 0, -0.02, 0);
      mesh(shape('head', () => new T.SphereGeometry(0.125, 18, 14)), m.skin, head, 0, 0.14, 0.005, 0.92, 1.12, 1);
      mesh(shape('hair', () => new T.SphereGeometry(0.133, 18, 10, 0, 7, 0, 1.65)), m.hair, head, 0, 0.158, -0.018, 0.96, 1.08, 1).rotation.x = -0.28;
      for (const s of [-1, 1]) mesh(shape('eye', () => new T.SphereGeometry(0.016, 8, 6)), m.eye, head, s * 0.044, 0.15, 0.119);
      mesh(shape('nose', () => new T.SphereGeometry(0.019, 8, 6)), m.skin, head, 0, 0.12, 0.132);
      for (const s of [-1, 1]) {
        const k = s < 0 ? 'R' : 'L', a = this['a' + k] = new T.Group(), f = this['f' + k] = new T.Group(), l = this['l' + k] = new T.Group(), n = this['k' + k] = new T.Group();
        a.position.set(s * 0.235, 0.46, 0); tor.add(a);
        mesh(cap(0.062, 0.17), m.shirt, a, 0, -0.1, 0); f.position.y = -0.27; a.add(f);
        mesh(cap(0.046, 0.2), gloves ? m.shirt : m.skin, f, 0, -0.1, 0);
        gloves ? mesh(cap(0.07, 0.07), m.glove, f, 0, -0.27, 0.01, 1.1, 1, 0.7) : mesh(cap(0.043, 0.04), m.skin, f, 0, -0.245, 0);
        l.position.set(s * 0.1, -0.04, 0); hip.add(l);
        mesh(cap(0.098, 0.16), m.shorts, l, 0, -0.12, 0); mesh(cap(0.075, 0.24), m.skin, l, 0, -0.23, 0); n.position.y = -0.42; l.add(n);
        mesh(cap(0.063, 0.27), m.socks, n, 0, -0.19, 0);
        mesh(cap(0.05, 0.14), m.boot, n, 0, -0.41, 0.055, 1, 1, 0.85).rotation.x = Math.PI / 2;
      }
      this.ph = 0;
    }
    kit(shirt, shorts, socks, n, seed) {
      const m = this.m; m.shirt.color.set(shirt); m.shorts.color.set(shorts); m.socks.color.set(socks);
      m.skin.color.set(SKIN[seed % SKIN.length]); m.hair.color.set(HAIR[(seed * 3 + 1) % HAIR.length]);
      if (n !== undefined) {
        const lum = new T.Color(shirt), dark = lum.r * 0.3 + lum.g * 0.6 + lum.b * 0.1 > 0.32;
        if (this.num.material.map) this.num.material.map.dispose();
        this.num.material.map = canvasTex(96, 96, g => { g.font = '900 84px "Sofia Sans Extra Condensed", Impact, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = dark ? '#15191c' : '#fff'; g.fillText(n, 48, 52); });
        this.num.material.needsUpdate = true;
      }
    }
    // Gelenke weich zur Zielhaltung bewegen
    pose(p, k) {
      for (const j of ['tor', 'head', 'aL', 'aR', 'fL', 'fR', 'lL', 'lR', 'kL', 'kR']) {
        const r = this[j].rotation, q = p[j] || [0, 0, 0];
        r.x += ((q[0] || 0) - r.x) * k; r.y += ((q[1] || 0) - r.y) * k; r.z += ((q[2] || 0) - r.z) * k;
      }
      const h = p.hip || [0, 0, 0], y = p.y === undefined ? 0.92 : p.y;
      this.hip.rotation.x += (h[0] - this.hip.rotation.x) * k; this.hip.rotation.y += (h[1] - this.hip.rotation.y) * k; this.hip.rotation.z += (h[2] - this.hip.rotation.z) * k;
      this.hip.position.y += (y - this.hip.position.y) * k; this.hip.position.x += ((p.x || 0) - this.hip.position.x) * k;
    }
  }
  const POSES = {
    stand: t => ({ tor: [0.03 + Math.sin(t * 2) * 0.012], aL: [0.05, 0, 0.16], aR: [0.05, 0, -0.16], fL: [-0.25], fR: [-0.25], lL: [0, 0, 0.09], lR: [0, 0, -0.09] }),
    hips: t => ({ tor: [0.04 + Math.sin(t * 1.8) * 0.015], head: [0.05, Math.sin(t * 0.7) * 0.12], aL: [0.25, 0, 0.75], aR: [0.25, 0, -0.75], fL: [-0.5, 0, -1.55], fR: [-0.5, 0, 1.55], lL: [0, 0, 0.13], lR: [0, 0, -0.13] }),
    run: (ph, v) => { const s = Math.sin(ph), c = Math.cos(ph), a = 0.85 * v; return { tor: [0.2 * v, s * 0.12], head: [-0.12 * v], aL: [s * a, 0, 0.12], aR: [-s * a, 0, -0.12], fL: [-1.3 * v], fR: [-1.3 * v], lL: [-s * a - 0.1], lR: [s * a - 0.1], kL: [0.25 + Math.max(0, -c) * 1.3 * v], kR: [0.25 + Math.max(0, c) * 1.3 * v], y: 0.9 + Math.abs(c) * 0.04 * v }; },
    windup: { tor: [0.12, -0.35, -0.12], aL: [-0.5, 0, 1.25], aR: [0.7, 0, -0.4], fL: [-0.3], fR: [-0.5], lL: [-0.3, 0, 0.05], kL: [0.35], lR: [0.95, 0, -0.1], kR: [1.35], y: 0.87 },
    kick: { tor: [0.18, 0.4, 0.05], aL: [0.6, 0, 0.9], aR: [-0.75, 0, -0.5], fL: [-0.4], fR: [-0.3], lL: [0.18], kL: [0.18], lR: [-1.15, 0, 0.12], kR: [0.12], y: 0.9 },
    cheer: t => ({ tor: [-0.12], head: [-0.2], aL: [0, 0, 2.6 + Math.sin(t * 11) * 0.15], aR: [0, 0, -2.6 - Math.sin(t * 11) * 0.15], fL: [-0.2], fR: [-0.2], lL: [-0.15 * Math.abs(Math.sin(t * 5.5)), 0, 0.12], lR: [0, 0, -0.12], kL: [0.4 * Math.abs(Math.sin(t * 5.5))], kR: [0.3 * Math.abs(Math.sin(t * 5.5))], y: 0.9 + Math.abs(Math.sin(t * 5.5)) * 0.24 }),
    sad: t => ({ tor: [0.42], head: [0.6, Math.sin(t * 1.6) * 0.2], aL: [-0.35, 0, 0.1], aR: [-0.35, 0, -0.1], fL: [-0.2], fR: [-0.2], lL: [0, 0, 0.1], lR: [0, 0, -0.1] }),
    ready: t => { const b = Math.abs(Math.sin(t * 4.2)); return { x: Math.sin(t * 2.1) * 0.12, y: 0.76 + b * 0.05, tor: [0.35], head: [-0.25], aL: [-0.35, 0, 0.85], aR: [-0.35, 0, -0.85], fL: [-0.75], fR: [-0.75], lL: [-0.55, 0, 0.26], lR: [-0.55, 0, -0.26], kL: [0.85], kR: [0.85] }; }
  };

  /* ---------- Tornetz: Wellengleichung auf einem Punktgitter ---------- */
  class Net {
    constructor(scene) {
      const nx = 36, map = new Map(), P = this.P = [], quads = [], uv = [];
      const pt = (x, y, z, pin) => { const k = [x, y, z].map(v => v.toFixed(3)).join(); let i = map.get(k); if (i === undefined) { i = P.length; P.push({ r: V(x, y, z), d: V(), v: V(), pin: 0, n: [] }); map.set(k, i); } P[i].pin = Math.max(P[i].pin, pin); return i; };
      const hw = G.hw, H = G.h, topD = 0.95, botD = 2.05;
      const sheet = (nu, nv, f, su, sv) => {
        const g = []; for (let j = 0; j <= nv; j++) { g[j] = []; for (let i = 0; i <= nu; i++) g[j][i] = f(i / nu, j / nv); }
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
          quads.push(g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]);
          uv.push([i / nu * su, j / nv * sv], [(i + 1) / nu * su, j / nv * sv], [(i + 1) / nu * su, (j + 1) / nv * sv], [i / nu * su, (j + 1) / nv * sv]);
          for (const [a, b] of [[g[j][i], g[j][i + 1]], [g[j][i], g[j + 1][i]], [g[j + 1][i], g[j + 1][i + 1]], [g[j][i + 1], g[j + 1][i + 1]]]) { if (!P[a].n.includes(b)) { P[a].n.push(b); P[b].n.push(a); } }
        }
      };
      const X = u => (u - 0.5) * 2 * hw, dz = v => -(botD + (topD - botD) * v);
      sheet(nx, 12, (u, v) => pt(X(u), v * H, dz(v), v === 0 ? 0.75 : 0), 7.32 / 0.13, 2.7 / 0.13);
      sheet(nx, 5, (u, v) => pt(X(u), H, -topD * v, v === 0 ? 1 : 0), 7.32 / 0.13, 0.95 / 0.13);
      for (const s of [-1, 1]) sheet(8, 12, (u, v) => pt(s * hw, v * H, dz(v) * u, u === 0 ? 1 : v === 0 ? 0.75 : 0), 1.5 / 0.13, 2.44 / 0.13);
      const n = quads.length, g = new T.BufferGeometry(), idx = [], U = new Float32Array(n * 2);
      this.q = quads; this.pos = new Float32Array(n * 3);
      uv.forEach((a, i) => { U[i * 2] = a[0]; U[i * 2 + 1] = a[1]; });
      for (let i = 0; i < n; i += 4) idx.push(i, i + 1, i + 2, i, i + 2, i + 3);
      g.setAttribute('position', new T.BufferAttribute(this.pos, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2)); g.setIndex(idx);
      const tex = canvasTex(64, 64, c => { c.strokeStyle = '#fff'; c.lineWidth = 7; c.strokeRect(0, 0, 64, 64); }, { wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, anisotropy: 8 });
      this.mat = new T.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false });
      this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 3; scene.add(this.mesh);
      this.energy = 1; this.write();
    }
    write() { const p = this.pos; for (let i = 0; i < this.q.length; i++) { const a = this.P[this.q[i]]; p[i * 3] = a.r.x + a.d.x; p[i * 3 + 1] = a.r.y + a.d.y; p[i * 3 + 2] = a.r.z + a.d.z; } this.mesh.geometry.attributes.position.needsUpdate = true; }
    // Ball drückt mit Tiefe s entlang n ins Netz
    push(b, n, s) {
      this.energy = 1;
      for (const p of this.P) { const dx = p.r.x - b.x, dy = p.r.y - b.y, dz = p.r.z - b.z, along = dx * n.x + dy * n.y + dz * n.z, r2 = dx * dx + dy * dy + dz * dz - along * along; if (r2 > 1.7 || Math.abs(along) > 1.2) continue;
        const want = s * Math.exp(-r2 * 3.2) * (1 - p.pin), have = p.d.x * n.x + p.d.y * n.y + p.d.z * n.z; if (have < want) { p.d.addScaledVector(n, want - have); p.v.addScaledVector(n, (want - have) * 8); } }
    }
    shake(x, k) { this.energy = 1; for (const p of this.P) { const f = Math.exp(-((p.r.x - x) ** 2) * 0.35) * k * (1 - p.pin); p.v.z += Math.sin(p.r.y * 5) * f; p.v.y -= f * 0.7; } }
    step(dt) {
      if (this.energy < 1e-5) return; let e = 0; const n = Math.ceil(dt / 0.009), h = dt / n;
      for (let s = 0; s < n; s++) {
        for (const p of this.P) { if (p.pin === 1) continue; let ax = 0, ay = 0, az = 0; for (const j of p.n) { const q = this.P[j].d; ax += q.x - p.d.x; ay += q.y - p.d.y; az += q.z - p.d.z; }
          const k = 700, r = 26 + p.pin * 400, f = 1.9; p.v.x += (ax * k - p.d.x * r - p.v.x * f) * h; p.v.y += (ay * k - p.d.y * r - p.v.y * f) * h; p.v.z += (az * k - p.d.z * r - p.v.z * f) * h; }
        for (const p of this.P) { if (p.pin === 1) continue; p.d.x += p.v.x * h; p.d.y += p.v.y * h; p.d.z += p.v.z * h; const l = p.d.length(); if (l > 1.1) { p.d.multiplyScalar(1.1 / l); p.v.multiplyScalar(0.5); } if (p.r.y + p.d.y < 0.01) p.d.y = 0.01 - p.r.y; e = Math.max(e, p.d.lengthSq(), p.v.lengthSq() * 0.01); }
      }
      this.energy = e; this.write();
    }
  }

  /* ---------- Fans ---------- */
  const crowdU = { uT: { value: 0 }, uJ: { value: new T.Vector2(0.15, 0.15) } };
  function fanGeometry() {
    const g = new T.Group(), M = c => new T.MeshLambertMaterial({ color: c }), white = M('#fff'), skin = M('#d9a27c'), box = (w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); g.add(o); return o; };
    box(0.4, 0.62, 0.24, white, 0, 0.72, 0); const h = new T.Mesh(new T.IcosahedronGeometry(0.135, 1), skin); h.position.set(0, 1.18, 0); g.add(h);
    const nArm = box(0.1, 0.5, 0.1, white, -0.27, 1.2, 0.02) && box(0.1, 0.5, 0.1, white, 0.27, 1.2, 0.02) && 72;
    const b = bake(g), n = b.attributes.position.count, arm = new Float32Array(n); for (let i = n - nArm; i < n; i++) arm[i] = 1;
    b.setAttribute('aArm', new T.BufferAttribute(arm, 1)); return b;
  }
  const crowdMat = new T.MeshLambertMaterial({ vertexColors: true });
  crowdMat.onBeforeCompile = s => {
    s.uniforms.uT = crowdU.uT; s.uniforms.uJ = crowdU.uJ;
    s.vertexShader = 'uniform float uT; uniform vec2 uJ; attribute float aArm; attribute vec2 aP;\n' + s.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      float j = mix(uJ.x, uJ.y, aP.y), on = smoothstep(aP.x * .75, aP.x * .75 + .25, j);
      transformed.y += abs(sin(uT * (5.2 + aP.x * 1.6) + aP.x * 31.)) * (.03 + .38 * on);
      transformed.x += sin(uT * 1.7 + aP.x * 40.) * .05;
      transformed.y -= aArm * (.52 * (1. - on));
      transformed.x += aArm * sin(uT * 9. + aP.x * 17.) * .1 * on * sign(position.x);`);
  };
  class Stand {
    constructor(scene, w, rows, x, z, ry, colors, open) {
      const g = this.g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g);
      const D = 0.86, R = 0.46, base = 1.15, dep = rows * D, top = base + rows * R, con = new T.MeshLambertMaterial({ color: '#27393b' });
      const add = (geom, m, px, py, pz, rx) => { const o = new T.Mesh(geom, m); o.position.set(px, py, pz); if (rx) o.rotation.x = rx; g.add(o); return o; };
      add(new T.BoxGeometry(w, base, 0.3), con, 0, base / 2, 0.15);
      add(new T.PlaneGeometry(w, Math.hypot(dep, rows * R)), con, 0, base + rows * R / 2 - 0.05, -dep / 2, -Math.PI / 2 + Math.atan(R / D));
      add(new T.PlaneGeometry(w, open ? 1.5 : 7), new T.MeshLambertMaterial({ color: '#1d3639' }), 0, top + (open ? 0.6 : 3), -dep);
      if (!open) {
      add(new T.BoxGeometry(w + 2, 0.3, dep * 0.78), new T.MeshLambertMaterial({ color: '#0f1e20' }), 0, top + 5.4, -dep * 0.66, -0.07);
      add(new T.BoxGeometry(w * 0.96, 0.16, 0.14), new T.MeshBasicMaterial({ color: '#f3ffff' }), 0, top + 5.25, -dep * 0.27 + 0.1); }
      const list = []; for (let r = 0; r < rows; r++) for (let i = 0; i < Math.floor(w / 0.62); i++) if (rnd() < 0.9) list.push([(i + 0.5) * 0.62 - w / 2 + (rnd() - 0.5) * 0.12, base + r * R - 0.1, -(r + 0.5) * D, rnd()]);
      for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
      const geom = Stand.geom || (Stand.geom = fanGeometry()), gg = geom.clone(), aP = new Float32Array(list.length * 2), m = this.fans = new T.InstancedMesh(gg, crowdMat, list.length), M = new T.Matrix4(), q = new T.Quaternion(), up = V(0, 1, 0);
      list.forEach((p, i) => { q.setFromAxisAngle(up, (rnd() - 0.5) * 0.5); const s = 0.92 + rnd() * 0.2; m.setMatrixAt(i, M.compose(V(p[0], p[1], p[2]), q, V(s, s, s))); aP[i * 2] = p[3]; aP[i * 2 + 1] = p[0] > 0 ? 1 : 0; });
      gg.setAttribute('aP', new T.InstancedBufferAttribute(aP, 2)); this.list = list; this.n = list.length; m.computeBoundingSphere(); m.boundingSphere.radius += 1; g.add(m); this.paint(colors);
    }
    paint(c) { const k = new T.Color(); this.list.forEach((p, i) => { const s = c[p[0] > 0 ? 1 : 0], r = (p[3] * 97) % 1; k.set(r < 0.62 ? s[0] : r < 0.78 ? s[1] : ['#33464a', '#7f8c8d', '#59423a', '#d7dde0'][Math.floor(r * 50) % 4]).multiplyScalar(0.3 + ((p[3] * 53) % 1) * 0.5); this.fans.setColorAt(i, k); }); this.fans.instanceColor.needsUpdate = true; }
  }

  function crown() {
    const g = new T.Group(), gold = new T.MeshStandardMaterial({ color: '#ffc23d', metalness: 0.55, roughness: 0.28, emissive: '#7a3a00', emissiveIntensity: 0.55, side: T.DoubleSide }), gem = new T.MeshStandardMaterial({ color: '#ff7a1a', roughness: 0.15, emissive: '#ff5a00', emissiveIntensity: 0.5 });
    const n = 80, p = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, sp = Math.abs(((i / n * 5) % 1) - 0.5) * 2, h = 0.4 + 0.42 * Math.pow(sp, 1.3), o = 1 + h * 0.22; p.push(Math.sin(a), 0, Math.cos(a), Math.sin(a) * o, h, Math.cos(a) * o); if (i < n) ix.push(i * 2, i * 2 + 2, i * 2 + 1, i * 2 + 1, i * 2 + 2, i * 2 + 3); }
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(p, 3)); b.setIndex(ix); b.computeVertexNormals(); g.add(new T.Mesh(b, gold));
    for (const y of [0.02, 0.2]) { const r = new T.Mesh(new T.TorusGeometry(1.02 + y * 0.2, 0.05, 10, 60), gold); r.rotation.x = Math.PI / 2; r.position.y = y; g.add(r); }
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2, s = new T.Mesh(new T.SphereGeometry(0.1, 14, 10), gold); s.position.set(Math.sin(a) * 1.19, 0.88, Math.cos(a) * 1.19); g.add(s); const c = new T.Mesh(new T.OctahedronGeometry(0.1), gem), a2 = a + Math.PI / 5; c.position.set(Math.sin(a) * 1.07, 0.32, Math.cos(a) * 1.07); g.add(c); const d = new T.Mesh(new T.SphereGeometry(0.05, 10, 8), gem); d.position.set(Math.sin(a2) * 1.05, 0.11, Math.cos(a2) * 1.05); g.add(d); }
    return g;
  }

  /* ---------- Welt ---------- */
  class World {
    constructor(canvas) {
      const r = this.r = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
      r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.12; r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.autoClear = false; r.setScissorTest(true);
      const s = this.scene = new T.Scene(); s.background = new T.Color('#0a1f24'); s.fog = new T.Fog('#12353a', 45, 150);
      this.cam = new T.PerspectiveCamera(40, 1, 0.1, 300); this.pip = new T.PerspectiveCamera(20, 1, 0.1, 300); this.t = 0; this.shakeT = 0; this.cheer = [0.15, 0.15]; this.cheerTo = [0.15, 0.15];
      s.add(new T.HemisphereLight('#a9d3e0', '#16302a', 0.95));
      const sun = this.sun = new T.DirectionalLight('#fff6e8', 2.35); sun.position.set(-11, 20, 20); sun.target.position.set(0, 0, 5); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 12, bottom: -9, near: 5, far: 60 }); sun.shadow.bias = -0.0012; sun.shadow.normalBias = 0.02; s.add(sun, sun.target);
      const back = new T.DirectionalLight('#bfe4ff', 1.1); back.position.set(14, 16, -18); s.add(back);
      this.sky(); this.pitch(); this.goal(); this.stadium(); this.makeBall();
      this.shooter = new Rig(); this.keeper = new Rig(true); s.add(this.shooter.root, this.keeper.root);
      this.shooter.root.rotation.y = Math.PI; this.keeper.root.position.z = G.keeperZ;
      this.zones();
      this.crown = crown(); this.crown.scale.setScalar(0.13); this.crown.visible = false; s.add(this.crown);
      this.makeConfetti();
      this.q = 0; this.setQuality(0); this.resize();
    }
    sky() {
      const g = new T.SphereGeometry(200, 24, 16), m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, vertexShader: 'varying vec3 p; void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: `varying vec3 p; float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.23)))*43758.5);} void main(){float y=max(p.y,0.); vec3 c=mix(vec3(.045,.15,.175),vec3(.006,.024,.045),smoothstep(0.,.55,y)); vec2 g=vec2(atan(p.x,p.z)*90.,p.y*110.); float s=step(.9965,h(floor(g)))*smoothstep(.5,.1,length(fract(g)-.5)); gl_FragColor=vec4(pow(c,vec3(.75))+s*.5*smoothstep(.15,.5,y),1.);}` });
      const o = new T.Mesh(g, m); o.renderOrder = -10; this.scene.add(o);
    }
    pitch() {
      // Textur deckt x −30..30, z −10..50 ab
      const S = 2048, W = 60, k = S / W, X = x => (x + 30) * k, Z = z => (z + 10) * k;
      const tex = canvasTex(S, S, g => {
        for (let i = 0; i < 24; i++) { g.fillStyle = i % 2 ? '#23753a' : '#1a6230'; g.fillRect(0, Z(-10.5 + i * 2.75), S, 2.75 * k + 1); }
        for (let i = 0; i < 90000; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(12,60,20,.16)' : 'rgba(150,220,140,.09)'; g.fillRect(rnd() * S, rnd() * S, 1.5, 2 + rnd() * 5); }
        const l = g.createRadialGradient(X(0), Z(7), 0, X(0), Z(7), 24 * k); l.addColorStop(0, 'rgba(215,255,205,.22)'); l.addColorStop(1, 'rgba(0,18,22,.55)'); g.fillStyle = l; g.fillRect(0, 0, S, S);
        for (let i = 0; i < 260; i++) { const a = rnd() * 6.28, d = rnd() * rnd() * 0.75; g.fillStyle = 'rgba(96,74,40,.22)'; g.beginPath(); g.ellipse(X(Math.cos(a) * d), Z(11.2 + Math.sin(a) * d), 2.5, 1.6, a, 0, 7); g.fill(); }
        for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(96,74,40,.13)'; g.beginPath(); g.ellipse(X((rnd() - 0.5) * 5), Z(0.35 + rnd() * rnd() * 0.9), 4, 2, 0, 0, 7); g.fill(); }
        g.strokeStyle = g.fillStyle = 'rgba(250,255,250,.93)'; g.lineWidth = 0.12 * k;
        const rect = (w, d) => g.strokeRect(X(-w / 2), Z(0), w * k, d * k);
        g.beginPath(); g.moveTo(0, Z(0)); g.lineTo(S, Z(0)); g.stroke(); rect(18.32, 5.5); rect(40.32, 16.5);
        g.beginPath(); g.arc(X(0), Z(11), 0.13 * k, 0, 7); g.fill();
        g.beginPath(); const a = Math.acos(5.5 / 9.15); g.arc(X(0), Z(11), 9.15 * k, Math.PI / 2 - a, Math.PI / 2 + a); g.stroke();
        g.beginPath(); g.moveTo(0, Z(45)); g.lineTo(S, Z(45)); g.stroke(); g.beginPath(); g.arc(X(0), Z(45), 9.15 * k, 0, 7); g.stroke();
      }, { anisotropy: 16 });
      const m = new T.Mesh(new T.PlaneGeometry(W, W), new T.MeshLambertMaterial({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0, 20); m.receiveShadow = true; this.scene.add(m);
      const o = new T.Mesh(new T.PlaneGeometry(260, 260), new T.MeshLambertMaterial({ color: '#154f2d' })); o.rotation.x = -Math.PI / 2; o.position.y = -0.03; this.scene.add(o);
    }
    goal() {
      const m = new T.MeshPhongMaterial({ color: '#ffffff', emissive: '#58605f', shininess: 60 }), g = this.goalG = new T.Group(), thin = new T.MeshLambertMaterial({ color: '#aebabb' });
      const rod = (a, b, r, mat) => { const d = b.clone().sub(a), o = new T.Mesh(new T.CylinderGeometry(r, r, d.length(), 14), mat); o.position.copy(a).addScaledVector(d, 0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); o.castShadow = true; g.add(o); };
      const w = G.hw + G.post, h = G.h + G.post; rod(V(-w, 0, 0), V(-w, h + 0.06, 0), G.post, m); rod(V(w, 0, 0), V(w, h + 0.06, 0), G.post, m); rod(V(-w, h, 0), V(w, h, 0), G.post, m);
      for (const s of [-1, 1]) { rod(V(s * w, G.h, 0), V(s * w, G.h, -0.95), 0.022, thin); rod(V(s * w, G.h, -0.95), V(s * w, 0, -2.05), 0.022, thin); }
      this.scene.add(g); this.net = new Net(this.scene);
    }
    stadium() {
      const s = this.scene, c = [['#ff7a1a', '#fff'], ['#2f6fe0', '#fff']];
      this.end = new Stand(s, 62, 10, 0, -7.2, 0, c, true); this.left = new Stand(s, 46, 13, -28, 17, Math.PI / 2, c); this.right = new Stand(s, 46, 13, 28, 17, -Math.PI / 2, [c[1], c[0]]); this.far = new Stand(s, 46, 15, 0, 51, Math.PI, [c[1], c[0]]);
      this.stands = [this.end, this.left, this.right, this.far];
      // Werbebanden
      const names = ['ELFERKÖNIG', 'Fast-Shift_J Studios', 'Flutlicht-Brause', 'Elf Meter. Ein Schuss.'];
      const tex = canvasTex(2048, 64, (g, w) => { for (let i = 0; i < 4; i++) { const o = i % 2 === 0; g.fillStyle = o ? '#ff7a1a' : '#f1f6f3'; g.fillRect(i * w / 4, 0, w / 4, 64); g.fillStyle = '#10211f'; g.font = '800 44px "Sofia Sans Extra Condensed", "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(names[i], (i + 0.5) * w / 4, 35); } }, { wrapS: T.RepeatWrapping, anisotropy: 8 });
      const board = (len, x, z, ry) => { const t = tex.clone(); t.repeat.x = len / 26; t.offset.x = -(len / 26 - 1) / 2; const b = new T.Mesh(new T.BoxGeometry(len, 0.85, 0.12), [0, 0, 0, 0, 1, 0].map(f => f ? new T.MeshBasicMaterial({ map: t, color: '#d5d5d5' }) : new T.MeshLambertMaterial({ color: '#182a2b' }))); b.position.set(x, 0.43, z); b.rotation.y = ry; s.add(b); return b; };
      this.boardEnd = board(39, 0, -5.4, 0); board(42, -23.5, 17, Math.PI / 2); board(42, 23.5, 17, -Math.PI / 2); board(39, 0, 47.5, Math.PI);
      // Flutlichtmasten
      const glow = canvasTex(128, 128, g => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(235,250,255,.55)'); r.addColorStop(0.5, 'rgba(190,230,240,.13)'); r.addColorStop(1, 'rgba(160,220,235,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
      const lamp = new T.MeshBasicMaterial({ color: '#ffffff', fog: false }), steel = new T.MeshLambertMaterial({ color: '#4b6265' }), ld = new T.SphereGeometry(0.42, 10, 8);
      this.towers = [];
      for (const [x, z, h] of [[-8.3, -24, 10.6], [8.3, -24, 10.6], [-25, -24, 11.5], [25, -24, 11.5], [-38, -14, 22], [38, -14, 22], [-24, 66, 22], [24, 66, 22]]) {
        const g = new T.Group(); g.position.set(x, 0, z); const p = new T.Mesh(new T.CylinderGeometry(0.28, 0.5, h, 8), steel); p.position.y = h / 2; g.add(p);
        const head = new T.Group(); head.position.y = h; head.lookAt(V(-x, -h + 0, 12 - z)); g.add(head); const fr = new T.Mesh(new T.BoxGeometry(5.4, 3.3, 0.25), steel); head.add(fr);
        const im = new T.InstancedMesh(ld, lamp, 15), M = new T.Matrix4(); for (let i = 0; i < 15; i++) im.setMatrixAt(i, M.makeTranslation((i % 5 - 2) * 1.02, (Math.floor(i / 5) - 1) * 1.02, 0.2)); head.add(im);
        const sp = new T.Sprite(new T.SpriteMaterial({ map: glow, blending: T.AdditiveBlending, depthWrite: false, fog: false, opacity: 0.85 })); sp.scale.set(19, 15, 1); sp.position.y = h; g.add(sp);
        s.add(g); this.towers.push(g);
      }
      // Blitzlichter der Fans
      const n = 90, P = new Float32Array(n * 3), F = new Float32Array(n), side = [[0, -7.2, 0], [-28, 17, 1], [28, 17, -1], [0, 51, 2]];
      for (let i = 0; i < n; i++) { const [x, z, d] = side[i % 4], u = (rnd() - 0.5) * 42, r = Math.floor(rnd() * 10), dep = (r + 0.5) * 0.86, y = 1.15 + r * 0.46 + 1.35; P.set(d === 0 ? [x + u, y, z - dep] : d === 2 ? [x + u, y, z + dep] : [x - d * dep, y, z + u], i * 3); F[i] = rnd(); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('f', new T.BufferAttribute(F, 1)); this.flashU = { uT: crowdU.uT, uA: { value: 0.5 }, uS: { value: 1 } };
      const fl = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: this.flashU, vertexShader: 'attribute float f; uniform float uT,uA,uS; varying float a; void main(){ float k=fract(uT*(.21+f*.3)+f*13.7); a=smoothstep(.06*uA,0.,k); vec4 m=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*m; gl_PointSize=uS*(260.*a+1.)/-m.z*4.; }', fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(vec3(1.,1.,.95)*smoothstep(.5,0.,d)*a,a); }' })); fl.frustumCulled = false; s.add(fl);
      // Schwenkfahnen
      this.flags = []; const fm = c => { const m = new T.MeshLambertMaterial({ color: c, side: T.DoubleSide }); m.onBeforeCompile = sh => { sh.uniforms.uT = crowdU.uT; sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n float u=uv.x; transformed.z+=sin(u*6.-uT*7.)*.28*u; transformed.y+=sin(u*4.-uT*5.)*.14*u;'); }; return m; };
      for (let i = 0; i < 10; i++) { const x = [-19, -14.5, -10, -6, -2.8, 2.8, 6, 10, 14.5, 19][i], r = 2 + (i * 5) % 7, f = new T.Group(), pole = new T.Mesh(new T.CylinderGeometry(0.03, 0.03, 3, 5), steel), cl = new T.Mesh(new T.PlaneGeometry(1.9, 1.15, 10, 1), fm('#fff')); pole.position.y = 1.5; cl.position.set(0.95, 2.4, 0); f.add(pole, cl); f.position.set(x, 1.15 + r * 0.46 + 0.4, -7.2 - (r + 0.3) * 0.86); f.userData = { side: x > 0 ? 1 : 0, ph: i * 1.7, cl, alt: i % 2 }; s.add(f); this.flags.push(f); }
      // Mitspieler an der Mittellinie
      this.squads = [0, 1].map(k => { const m = new T.Mesh(new T.BufferGeometry(), new T.MeshLambertMaterial({ vertexColors: true })); m.position.set(k ? 6.5 : -6.5, 0, 44); s.add(m); return m; });
    }
    squad(k, team) {
      const g = new T.Group(), rig = new Rig(), all = []; rig.root.rotation.y = Math.PI;
      for (let i = 0; i < 7; i++) { rig.kit(team.a, team.b, team.a, undefined, i * 7 + k * 3); rig.pose(Object.assign(POSES.stand(i), { aL: [0, 0, 1.35], aR: [0, 0, -1.35], fL: [0], fR: [0] }), 1); rig.root.position.x = (i - 3) * 0.92; g.add(rig.root); const b = bake(g); all.push(b); g.remove(rig.root); }
      const out = new T.BufferGeometry(); for (const a of ['position', 'normal', 'color']) { const n = all.reduce((s, b) => s + b.attributes[a].array.length, 0), f = new Float32Array(n); let o = 0; for (const b of all) { f.set(b.attributes[a].array, o); o += b.attributes[a].array.length; } out.setAttribute(a, new T.BufferAttribute(f, 3)); }
      this.squads[k].geometry.dispose(); this.squads[k].geometry = out;
    }
    teams(a, b) {
      this.kits = [a, b]; const c = [[a.a, a.b], [b.a, b.b]], d = [c[1], c[0]];
      this.end.paint(c); this.far.paint(d); this.left.paint([c[0], c[0]]); this.right.paint([c[1], c[1]]);
      this.flags.forEach(f => f.userData.cl.material.color.set(c[f.userData.side][f.userData.alt])); this.squad(0, a); this.squad(1, b);
    }
    roles(si, num) {
      const s = this.kits[si], k = this.kits[1 - si]; this.shooter.kit(s.a, s.b, s.a, num, num + si * 2); this.keeper.kit(k.keeper, '#1d2426', k.keeper, 1, 4 + si * 3);
    }
    makeBall() {
      const ph = (1 + Math.sqrt(5)) / 2, vs = []; for (const a of [-1, 1]) for (const b of [-ph, ph]) vs.push(V(0, a, b).normalize(), V(a, b, 0).normalize(), V(b, 0, a).normalize());
      const tex = canvasTex(512, 256, (g, w, h) => { const im = g.createImageData(w, h), p = V(); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w * Math.PI * 2, v = y / h * Math.PI; p.set(-Math.cos(u) * Math.sin(v), Math.cos(v), Math.sin(u) * Math.sin(v)); let a = -1, b = -1, id = 0; vs.forEach((q, i) => { const d = p.dot(q); if (d > a) { b = a; a = d; id = i; } else if (d > b) b = d; }); let c = [250, 252, 250]; if (a > 0.938) c = id % 3 === 0 ? [255, 122, 26] : [22, 32, 36]; else if (a > 0.926 || a - b < 0.012) c = [168, 180, 180]; const i = (y * w + x) * 4; im.data[i] = c[0]; im.data[i + 1] = c[1]; im.data[i + 2] = c[2]; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); }, { anisotropy: 4 });
      const b = this.ball = new T.Mesh(new T.SphereGeometry(G.ball, 32, 24), new T.MeshPhongMaterial({ map: tex, shininess: 40, specular: '#445', emissive: '#202626' })); b.castShadow = true; b.position.set(0, G.ball, G.spot); this.scene.add(b);
      const tm = new T.MeshBasicMaterial({ color: '#ffe3cc', transparent: true, opacity: 0.38, depthWrite: false }); this.trail = new T.InstancedMesh(new T.SphereGeometry(G.ball, 10, 8), tm, 16); this.trail.frustumCulled = false; this.scene.add(this.trail); this.tp = []; this.trailOn = false; this.drawTrail();
      const bl = canvasTex(64, 64, g => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(0,18,10,.55)'); r.addColorStop(1, 'rgba(0,18,10,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); this.blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: bl, transparent: true, depthWrite: false })); this.blob.rotation.x = -Math.PI / 2; this.scene.add(this.blob);
    }
    drawTrail() { const M = new T.Matrix4(), q = new T.Quaternion(), n = 16; for (let i = 0; i < n; i++) { const p = this.tp[this.tp.length - 1 - i], s = p ? 0.92 * (1 - i / n) : 0; this.trail.setMatrixAt(i, M.compose(p || V(), q, V(s, s, s))); } this.trail.instanceMatrix.needsUpdate = true; }
    // Zielringe für den Torwart und Zielmarke für „Leicht“
    zones() {
      this.zoneG = new T.Group(); this.zoneG.visible = false; const ring = new T.RingGeometry(0.4, 0.47, 40), disc = new T.CircleGeometry(0.4, 32);
      this.rings = [0, 1, 2, 3, 5].map(z => { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: T.DoubleSide, depthTest: false }), f = new T.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0, side: T.DoubleSide, depthTest: false }); g.add(new T.Mesh(ring, m), new T.Mesh(disc, f)); const p = z === 1 ? [0, 1.15] : [Math.sign(E.ZONE[z][0]) * 2.9, z > 2 ? 1.9 : 0.55]; g.position.set(p[0], p[1], 0.02); g.children.forEach(c => c.renderOrder = 9); g.userData = { z, m, f }; this.zoneG.add(g); return g; });
      this.scene.add(this.zoneG);
      const m = new T.MeshBasicMaterial({ color: '#ff7a1a', transparent: true, opacity: 0.95, side: T.DoubleSide, depthTest: false }); this.aim = new T.Group(); this.aim.add(new T.Mesh(new T.RingGeometry(0.2, 0.27, 32), m), new T.Mesh(new T.CircleGeometry(0.06, 16), m)); this.aim.visible = false; this.aim.children.forEach(c => c.renderOrder = 9); this.scene.add(this.aim);
    }
    makeConfetti() {
      const n = 420, m = this.conf = new T.InstancedMesh(new T.PlaneGeometry(0.09, 0.055), new T.MeshBasicMaterial({ side: T.DoubleSide }), n), c = new T.Color(); this.cp = []; for (let i = 0; i < n; i++) { this.cp.push([(rnd() - 0.5) * 12, rnd() * 9, 4 + rnd() * 12, rnd() * 6, 0.7 + rnd() * 0.8]); m.setColorAt(i, c.set(['#ff7a1a', '#ffffff', '#ffc23d', '#36c5b0'][i % 4])); } m.visible = false; m.frustumCulled = false; this.scene.add(m);
    }
    setQuality(q) { this.q = q; const d = window.devicePixelRatio || 1; this.pr = [Math.min(d, 2), Math.min(d, 1.5), Math.min(d, 1.15), Math.min(d, 0.9)][q]; if (this.stands) this.stands.forEach(s => { s.fans.count = Math.floor(s.n * [1, 1, 0.7, 0.45][q]); }); const sh = q < 3; if (this.sun.castShadow !== sh) this.sun.castShadow = sh; this.r.setPixelRatio(this.pr); if (this.w) this.resize(true); }
    resize(force) { const w = innerWidth, h = innerHeight; if (!force && w === this.w && h === this.h) return; this.w = w; this.h = h; this.r.setPixelRatio(this.pr); this.r.setSize(w, h, false); this.flashU.uS.value = this.pr * h / 900; this.view(this.mode || 'home', true); }
    get portrait() { return this.w / this.h < 0.85; }
    // Kameraeinstellungen: so gewählt, dass das Tor in jedem Seitenverhältnis passt
    view(mode, cut) {
      this.mode = mode; const a = this.w / this.h, p = this.portrait; let pos, look, half, zref, minV = 0.2;
      if (mode === 'shoot') { p ? (pos = V(0.35, 4.7, 24.5), look = V(0, 0.55, 0), half = 4.35, zref = 24.5) : (pos = V(0.5, 2.9, 19.5), look = V(0, 0.75, 0), half = 4.6, zref = 19.5, minV = 0.325); }
      else if (mode === 'keep') { pos = V(0, p ? 3.1 : 2.7, p ? -20 : -15); look = V(0, p ? 3.7 : 1.35, 4); half = p ? 4.05 : 4.4; zref = -pos.z; minV = 0.2; }
      else if (mode === 'champ') { pos = V(0, 1.25, p ? 15.6 : 14.6); look = V(0, p ? 0.15 : 0.9, 11); half = 1; zref = 4; minV = 0.34; }
      else if (mode === 'intro') { pos = V(-7, 3.4, 21); look = V(1, 2.6, 0); half = p ? 5 : 6; zref = 21; minV = 0.33; }
      else { p ? (pos = V(0.1, 0.62, 13), look = V(0.02, -0.5 - clamp((a - 0.49) * 4, 0, 0.32), 9)) : (pos = V(-0.4, 0.5, 13.1), look = V(-0.72, 0.58, 9)); half = 0.62; zref = 2; minV = 0.33; }
      const tan = Math.max(minV, half / zref / a);
      this.to = { pos, look, fov: Math.min(80, Math.atan(tan) * 2 * 180 / Math.PI) };
      if (cut || !this.cur) this.cur = { pos: pos.clone(), look: look.clone(), fov: this.to.fov };
      this.end.g.visible = this.boardEnd.visible = mode !== 'keep'; this.flags.forEach(f => f.visible = mode !== 'keep'); this.towers.slice(0, 4).forEach(t => t.visible = mode !== 'keep'); this.net.mat.opacity = mode === 'keep' ? 0.3 : 0.62; this.aimCam();
    }
    aimCam() { const c = this.cam, u = this.cur; c.aspect = this.w / this.h; c.fov = u.fov; c.position.copy(u.pos); c.lookAt(u.look); c.updateProjectionMatrix(); c.updateMatrixWorld(); }
    project(v) { const p = v.clone().project(this.cam); return { x: (p.x + 1) / 2 * this.w, y: (1 - p.y) / 2 * this.h }; }
    // Bildschirmpunkt -> Punkt in der Torebene
    pick(x, y) { const d = V(x / this.w * 2 - 1, 1 - y / this.h * 2, 0.5).unproject(this.cam).sub(this.cam.position), t = -this.cam.position.z / d.z; return t > 0 ? { x: this.cam.position.x + d.x * t, y: this.cam.position.y + d.y * t } : { x: 0, y: 99 }; }
    update(dt, real) {
      this.t += dt; crowdU.uT.value += dt; for (let i = 0; i < 2; i++) this.cheer[i] += (this.cheerTo[i] - this.cheer[i]) * Math.min(1, dt * 3.5); crowdU.uJ.value.set(this.cheer[0], this.cheer[1]); this.flashU.uA.value = 0.5 + Math.max(this.cheer[0], this.cheer[1]) * 1.6;
      this.flags.forEach(f => { const u = f.userData; f.rotation.z = Math.sin(this.t * 2.2 + u.ph) * (0.25 + this.cheer[u.side] * 0.35); });
      this.net.step(Math.min(dt, 0.05));
      const b = this.ball.position; this.blob.position.set(b.x, 0.012, b.z); const s = 0.42 + b.y * 0.35; this.blob.scale.set(s, s, 1); this.blob.material.opacity = clamp(0.95 - b.y * 0.35, 0.1, 1); this.blob.visible = this.ball.visible;
      if (this.trailOn) { this.tp.push(b.clone()); if (this.tp.length > 16) this.tp.shift(); this.drawTrail(); } else if (this.tp.length) { this.tp.shift(); this.drawTrail(); }
      if (this.crown.visible) { this.crown.rotation.y += dt * 0.55; if (this.mode === 'champ') { const h = this.shooter.head; h.updateWorldMatrix(true, false); this.crown.scale.setScalar(0.155); this.crown.position.set(0, 0.235, -0.01).applyMatrix4(h.matrixWorld); } else { this.crown.scale.setScalar(0.13); this.crown.position.set(b.x, b.y + 0.05 + Math.sin(this.t * 1.7) * 0.006, b.z); } }
      if (this.conf.visible) { const M = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), one = V(1, 1, 1), p = V(); this.cp.forEach((c, i) => { c[1] -= dt * c[4]; if (c[1] < 0) c[1] = 8 + (i % 7) * 0.2; q.setFromEuler(e.set(this.t * 3 + c[3], c[3], this.t * 2 + c[3])); this.conf.setMatrixAt(i, M.compose(p.set(c[0] + Math.sin(this.t + c[3]) * 0.4, c[1], c[2]), q, one)); }); this.conf.instanceMatrix.needsUpdate = true; }
      const k = 1 - Math.exp(-real * 3.2), u = this.cur, o = this.to; u.pos.lerp(o.pos, k); u.look.lerp(o.look, k); u.fov += (o.fov - u.fov) * k; this.aimCam();
      if (this.shakeT > 0) { this.shakeT -= real; const a = this.shakeT * 0.16; this.cam.position.x += Math.sin(real * 9999 + this.shakeT * 90) * a; this.cam.position.y += Math.cos(this.shakeT * 77) * a; }
    }
    render(pip) {
      const r = this.r; r.setViewport(0, 0, this.w, this.h); r.setScissor(0, 0, this.w, this.h); r.clear(); r.render(this.scene, this.cam);
      if (pip) { const c = this.pip, sp = this.shooter.root.position; c.aspect = pip.w / pip.h; c.position.set(sp.x * 0.35, 1.5, 3.4); c.lookAt(sp.x * 0.92, 0.98, sp.z); c.fov = 2 * Math.atan(1.12 / Math.hypot(sp.z - 3.4, sp.x)) * 180 / Math.PI; c.updateProjectionMatrix(); const y = this.h - pip.y - pip.h, au = r.shadowMap.autoUpdate, zv = this.zoneG.visible; r.shadowMap.autoUpdate = false; this.zoneG.visible = false; this.keeper.root.visible = false; r.setViewport(pip.x, y, pip.w, pip.h); r.setScissor(pip.x, y, pip.w, pip.h); r.clear(); r.render(this.scene, c); r.shadowMap.autoUpdate = au; this.zoneG.visible = zv; this.keeper.root.visible = true; }
    }
  }
  window.EKScene = { World, POSES, V };
})();
