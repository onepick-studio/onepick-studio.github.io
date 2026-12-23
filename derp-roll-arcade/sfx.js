/* ============================================================
   효과음 (sfx.js) — Web Audio 프로시저럴 사운드
   ============================================================ */
(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem("derproll_muted") === "1"; } catch (e) {}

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
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(dur, vol, f0, f1, delay) {
    const c = ac(); if (!c || muted) return;
    const t = c.currentTime + (delay || 0);
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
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
    src.start(t); src.stop(t + dur + 0.03);
  }

  const SFX = {
    unlock() { ac(); },
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem("derproll_muted", muted ? "1" : "0"); } catch (e) {}
      return muted;
    },
    tap()       { tone("sine", 680, 1080, 0.07, 0.22); },
    hop()       { tone("sine", 240, 620, 0.16, 0.28, 0, "exp"); tone("triangle", 340, 520, 0.1, 0.15, 0.04); },
    land()      { tone("sine", 190, 95, 0.09, 0.22, 0, "exp"); noise(0.06, 0.14, 700, 220); },
    pickup()    { tone("triangle", 540, 1080, 0.11, 0.24, 0, "exp"); },
    grow()      { tone("sine", 420, 840, 0.12, 0.22, 0, "exp"); tone("sine", 660, 1320, 0.14, 0.2, 0.07, "exp"); },
    hamster()   { [740, 980, 1320].forEach((f, i) => tone("triangle", f, f * 1.12, 0.09, 0.22, i * 0.06)); },
    turtle()    { tone("sine", 620, 310, 0.28, 0.24, 0, "exp"); tone("triangle", 460, 280, 0.26, 0.16, 0.08); },
    noodle()    { tone("sine", 280, 740, 0.16, 0.22, 0, "exp"); tone("sine", 740, 420, 0.12, 0.18, 0.13); },
    rescue()    { [440, 587, 880, 1174].forEach((f, i) => tone("sine", f, f * 1.05, 0.12, 0.24, i * 0.06)); },
    smash()     { noise(0.2, 0.42, 1200, 180); tone("triangle", 280, 90, 0.16, 0.3); },
    slip()      { tone("sine", 860, 340, 0.22, 0.22, 0, "exp"); tone("sine", 340, 920, 0.18, 0.18, 0.14); },
    closeCall() { tone("sine", 920, 1380, 0.1, 0.2); },
    levelUp()   { [523, 659, 784, 1046].forEach((f, i) => tone("triangle", f, f, 0.14, 0.24, i * 0.075)); },
    crash()     { noise(0.38, 0.55, 1100, 80); tone("sawtooth", 180, 48, 0.35, 0.32, 0, "exp"); tone("sine", 300, 90, 0.28, 0.25, 0.12); },
    gameover()  { [392, 349, 311, 261].forEach((f, i) => tone("sawtooth", f, f * 0.96, 0.19, 0.14, i * 0.15)); },
  };
  window.SFX = SFX;
})();
