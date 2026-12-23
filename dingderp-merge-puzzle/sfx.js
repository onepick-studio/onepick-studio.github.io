/* ============================================================
   효과음 (sfx.js) - Web Audio 절차적 사운드 (완전 오프라인)
   ============================================================ */
(function () {
  let ctx = null;
  let muted = false;
  try { muted = localStorage.getItem("dingderp_merge_muted") === "1"; } catch (e) {}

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
    o.frequency.setValueAtTime(Math.max(20, f0), t);
    if (curve === "exp") o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    else o.frequency.linearRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.01);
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
    flt.frequency.setValueAtTime(Math.max(60, f0), t);
    flt.frequency.exponentialRampToValueAtTime(Math.max(60, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(flt).connect(g).connect(c.destination);
    src.start(t); src.stop(t + dur + 0.02);
  }

  const SFX = {
    isMuted() { return muted; },
    toggleMute() {
      muted = !muted;
      try { localStorage.setItem("dingderp_merge_muted", muted ? "1" : "0"); } catch (e) {}
      if (!muted) this.click();
      return muted;
    },
    unlock() { ac(); },
    click() { tone("triangle", 620, 880, 0.06, 0.14, 0, "exp"); },
    drop() {
      tone("sine", 540, 260, 0.11, 0.16, 0, "exp");
      noise(0.05, 0.05, 900, 350, 0);
    },
    bounce(strength) {
      const v = Math.min(0.14, 0.03 + strength * 0.00025);
      if (v < 0.035) return;
      tone("sine", 180 + Math.random() * 40, 95, 0.06, v, 0, "exp");
    },
    mergeStart() {
      tone("sine", 320, 520, 0.14, 0.12, 0, "exp");
    },
    merge(tier, combo) {
      const base = 280 + tier * 75 + Math.min(combo, 6) * 45;
      tone("triangle", base, base * 1.48, 0.16, 0.22, 0, "exp");
      tone("sine", base * 1.25, base * 1.9, 0.20, 0.18, 0.06, "exp");
      if (combo >= 2) {
        tone("triangle", base * 1.5, base * 2.25, 0.22, 0.16, 0.12, "exp");
      }
      if (tier >= 5) {
        // 2단 눈사람 합체 대축하 팡파레!
        const notes = [523, 659, 784, 1046, 1318];
        notes.forEach((n, i) => tone("triangle", n, n * 1.03, 0.25, 0.2, 0.06 * i, "lin"));
      }
    },
    scurry() {
      tone("sine", 780, 960, 0.035, 0.05, 0, "exp");
      tone("sine", 860, 1040, 0.035, 0.05, 0.04, "exp");
    },
    shell() {
      tone("triangle", 220, 110, 0.09, 0.14, 0, "exp");
    },
    nudge() {
      tone("sine", 260, 410, 0.10, 0.11, 0, "exp");
    },
    pull() {
      tone("sine", 420, 660, 0.12, 0.09, 0, "exp");
    },
    vacuum() {
      noise(0.14, 0.06, 400, 1200, 0);
      tone("sine", 580, 880, 0.08, 0.09, 0.05, "exp");
    },
    shake() {
      noise(0.28, 0.18, 220, 650, 0);
      tone("sawtooth", 120, 70, 0.22, 0.12, 0, "lin");
    },
    snatch() {
      tone("sine", 340, 920, 0.18, 0.18, 0, "exp");
      tone("triangle", 720, 1180, 0.12, 0.14, 0.08, "exp");
    },
    stageClear() {
      [523, 659, 784, 1046].forEach((n, i) => tone("triangle", n, n * 1.02, 0.24, 0.2, i * 0.09, "lin"));
    },
    levelUp() {
      [440, 554, 659, 880].forEach((n, i) => tone("sine", n, n * 1.02, 0.16, 0.15, i * 0.06, "lin"));
    },
    gameover() {
      [392, 349, 311, 246].forEach((n, i) => tone("triangle", n, n * 0.92, 0.24, 0.18, i * 0.11, "lin"));
    },
  };

  window.SFX = SFX;
})();
