/* ============================================================
   효과음 (sfx.js) — Web Audio 합성 효과음 (용량 0, 오프라인 동작)
   ============================================================ */
(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem("dingderp_muted") === "1"; } catch (e) {}
  let humNodes = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(type, f0, f1, dur, vol, delay, curve) {
    const c = ac(); if (!c || muted) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    if (curve === "exp") o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    else o.frequency.linearRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  function noise(dur, vol, f0, f1, delay) {
    const c = ac(); if (!c || muted) return;
    const t = c.currentTime + (delay || 0);
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = c.createBufferSource(); src.buffer = buf;
    const flt = c.createBiquadFilter(); flt.type = "bandpass";
    flt.frequency.setValueAtTime(f0, t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.2);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(c.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }

  const SFX = {
    unlock() { ac(); },
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem("dingderp_muted", muted ? "1" : "0"); } catch (e) {}
      if (muted) SFX.vacuumStop();
      return muted;
    },
    tap()       { tone("sine", 700, 1100, 0.08, 0.24); },
    pop()       { tone("triangle", 420, 960, 0.1, 0.28, 0, "exp"); },
    click()     { tone("square", 1800, 900, 0.04, 0.18); tone("square", 1200, 600, 0.05, 0.15, 0.04); },
    good()      { tone("sine", 880, 1320, 0.12, 0.25); },
    bad()       { tone("sawtooth", 220, 130, 0.2, 0.18); },
    boing()     { tone("sine", 180, 560, 0.18, 0.3, 0, "exp"); tone("sine", 560, 290, 0.13, 0.22, 0.15); },
    stretch()   { tone("sine", 240, 520, 0.14, 0.22, 0, "exp"); },
    slap()      { noise(0.11, 0.45, 2200, 500); tone("triangle", 420, 140, 0.1, 0.28); },
    bite()      { tone("square", 320, 160, 0.07, 0.22); tone("sawtooth", 260, 110, 0.08, 0.16, 0.05); },
    slip()      { tone("sine", 750, 220, 0.22, 0.22, 0, "exp"); },
    pinch()     { tone("triangle", 540, 880, 0.09, 0.24); tone("sine", 880, 620, 0.08, 0.18, 0.07); },
    hop()       { tone("sine", 240, 480, 0.11, 0.24, 0, "exp"); },
    tug()       { tone("triangle", 300, 430, 0.07, 0.24); },
    beep()      { tone("square", 1250, 1250, 0.07, 0.13); },
    achoo()     { tone("sine", 620, 960, 0.22, 0.16); noise(0.36, 0.52, 3200, 380, 0.2); },
    whoosh()    { noise(0.28, 0.28, 450, 2400); },
    crash()     { noise(0.36, 0.58, 950, 80); tone("sine", 130, 48, 0.32, 0.4); },
    win()       { [523, 659, 784, 1046].forEach((f, i) => tone("triangle", f, f, 0.16, 0.25, i * 0.085)); },
    fail()      { [392, 370, 349, 311].forEach((f, i) => tone("sawtooth", f, f * 0.97, 0.22, 0.14, i * 0.16)); },
    levelUp()   { [587, 740, 880, 1175].forEach((f, i) => tone("triangle", f, f * 1.03, 0.14, 0.24, i * 0.07)); },
    tick()      { tone("square", 1500, 1500, 0.03, 0.08); },
    transition(){ tone("triangle", 500, 1020, 0.15, 0.2, 0, "exp"); },

    vacuumStart() {
      const c = ac(); if (!c || muted || humNodes) return;
      const o = c.createOscillator(); o.type = "sawtooth"; o.frequency.value = 95;
      const o2 = c.createOscillator(); o2.type = "sine"; o2.frequency.value = 190;
      const flt = c.createBiquadFilter(); flt.type = "lowpass"; flt.frequency.value = 500;
      const g = c.createGain(); g.gain.value = 0.06;
      o.connect(flt); o2.connect(flt); flt.connect(g).connect(c.destination);
      o.start(); o2.start();
      humNodes = { o, o2, g };
    },
    vacuumStop() {
      if (!humNodes) return;
      try { humNodes.o.stop(); humNodes.o2.stop(); } catch (e) {}
      humNodes = null;
    },
  };
  window.SFX = SFX;
})();
