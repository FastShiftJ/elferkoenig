/* Elferkönig – Klang, komplett im Browser erzeugt (keine Audiodateien) */
(function () {
  'use strict';
  let c = null, out, bed, bedHi, noise, on = true;
  const S = window.EKSound = {
    get on() { return on; },
    set(v) { on = v; if (out) out.gain.setTargetAtTime(v ? 0.8 : 0, c.currentTime, 0.03); },
    // Darf erst nach einer Berührung starten
    unlock() {
      if (!c) {
        const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
        try { c = new A(); } catch (e) { return; }
        out = c.createGain(); out.gain.value = on ? 0.8 : 0; const cp = c.createDynamicsCompressor(); out.connect(cp); cp.connect(c.destination);
        const n = c.sampleRate * 4, b = noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let l = 0;
        for (let i = 0; i < n; i++) { l = l * 0.96 + (Math.random() * 2 - 1) * 0.22; d[i] = l; }
        for (let i = 0; i < 4000; i++) d[i] = d[i] * i / 4000 + d[n - 4000 + i] * (1 - i / 4000);
        const lay = (f, q, g) => { const s = c.createBufferSource(), bp = c.createBiquadFilter(), v = c.createGain(); s.buffer = b; s.loop = true; bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q; v.gain.value = g; s.connect(bp); bp.connect(v); v.connect(out); s.start(0, Math.random() * 3); return v; };
        bed = lay(420, 0.5, 0.25); bedHi = lay(1300, 0.7, 0.03);
      }
      if (c.state !== 'running') c.resume().catch(() => {});
    },
    suspend() { if (c && c.state === 'running') c.suspend().catch(() => {}); },
    resume() { if (c && c.state !== 'running') c.resume().catch(() => {}); },
    // Grundpegel der Fans, 0..1
    level(v) { if (!c) return; bed.gain.setTargetAtTime(0.16 + v * 0.75, c.currentTime, 0.25); bedHi.gain.setTargetAtTime(0.02 + v * v * 0.85, c.currentTime, 0.3); },
    burst(f, q, g, dur, at, type) { if (!c) return; const t = c.currentTime + (at || 0), s = c.createBufferSource(), b = c.createBiquadFilter(), v = c.createGain(); s.buffer = noise; b.type = type || 'bandpass'; b.frequency.value = f; b.Q.value = q; v.gain.setValueAtTime(g, t); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); s.connect(b); b.connect(v); v.connect(out); s.start(t, Math.random() * 3, dur + 0.05); },
    tone(f0, f1, g, dur, at, type) { if (!c) return; const t = c.currentTime + (at || 0), o = c.createOscillator(), v = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur); v.gain.setValueAtTime(0.0008, t); v.gain.linearRampToValueAtTime(g, t + 0.006); v.gain.exponentialRampToValueAtTime(0.0008, t + dur); o.connect(v); v.connect(out); o.start(t); o.stop(t + dur + 0.02); },
    kick() { S.tone(170, 48, 0.9, 0.16); S.burst(1700, 0.8, 1.6, 0.05); },
    catch() { S.tone(120, 60, 0.6, 0.12); S.burst(700, 0.7, 2, 0.09); },
    post() { for (const [f, g] of [[512, 0.35], [1187, 0.22], [2063, 0.12]]) S.tone(f, f * 0.99, g, 0.9); S.burst(3000, 1, 1, 0.04); },
    net() { S.burst(3600, 0.6, 1.6, 0.32); S.burst(1800, 0.8, 1, 0.2, 0.05); },
    whistle() { if (!c) return; const t = c.currentTime; for (const f of [2780, 2960]) { const o = c.createOscillator(), l = c.createOscillator(), lg = c.createGain(), v = c.createGain(); o.frequency.value = f; l.frequency.value = 38; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(0.09, t + 0.02); v.gain.setValueAtTime(0.09, t + 0.34); v.gain.linearRampToValueAtTime(0, t + 0.42); o.connect(v); v.connect(out); o.start(t); l.start(t); o.stop(t + 0.45); l.stop(t + 0.45); } },
    drum(strong) { S.tone(strong ? 105 : 88, 44, strong ? 0.34 : 0.2, 0.2); },
    voices(up, g) { if (!c) return; const t = c.currentTime; for (let i = 0; i < 7; i++) { const o = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(), b = 150 + Math.random() * 190; o.type = 'sawtooth'; o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * (up ? 1.32 : 0.68), t + (up ? 0.35 : 1)); f.type = 'bandpass'; f.frequency.value = up ? 850 : 480; f.Q.value = 2.2; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 0.09 + Math.random() * 0.12); v.gain.exponentialRampToValueAtTime(0.0008, t + (up ? 1.7 : 1.2)); o.connect(f); f.connect(v); v.connect(out); o.start(t); o.stop(t + 1.8); } },
    cheer() { S.voices(true, 0.075); }, groan() { S.voices(false, 0.09); },
    click() { S.tone(620, 380, 0.14, 0.06, 0, 'triangle'); },
    fanfare() { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => { const d = [0, 0.16, 0.32, 0.48, 0.78, 0.94][i]; S.tone(f, f, 0.14, i > 4 ? 1.1 : 0.26, d, 'sawtooth'); S.tone(f / 2, f / 2, 0.1, i > 4 ? 1.1 : 0.26, d, 'triangle'); }); }
  };
})();
