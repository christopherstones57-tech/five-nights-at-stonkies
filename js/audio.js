/* Five Nights at STONKIES — tiny procedural sound engine (no audio files). */
const Snd = (() => {
  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let soundOn = true;
  let voiceOn = true;

  let staticSrc = null;
  let staticGain = null;
  let humSrc = null;
  let humSrc2 = null;
  let humGain = null;

  function ensure() {
    if (!soundOn) return false;
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    try { ctx = new AC(); } catch (e) { return false; }
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
    const n = Math.floor(ctx.sampleRate * 2);
    noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  function destroy() {
    try { if (staticSrc) staticSrc.stop(); } catch (e) {}
    try { if (humSrc) humSrc.stop(); } catch (e) {}
    try { if (humSrc2) humSrc2.stop(); } catch (e) {}
    staticSrc = staticGain = humSrc = humSrc2 = humGain = null;
  }

  function unlock() {
    ensure();
  }

  function tone(freq, dur, type, gain, when, glide) {
    if (!ensure()) return;
    const t = when != null ? when : now();
    const o = ctx.createOscillator();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (glide === 'down') o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * 0.6), t + dur);
    if (glide === 'up') o.frequency.exponentialRampToValueAtTime(freq * 1.8, t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(gain || 0.1, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  function click() { tone(1100, 0.045, 'square', 0.025); }

  function door(closed) {
    if (!ensure()) return;
    const t = now();
    if (closed) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(900, t);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.38, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      src.connect(lp).connect(g).connect(master);
      src.start(t); src.stop(t + 0.4);
      tone(72, 0.3, 'sine', 0.26, t);
      tone(185, 0.13, 'square', 0.055, t, 'down');
    } else {
      tone(130, 0.16, 'sine', 0.07, t);
      tone(280, 0.08, 'square', 0.02, t);
    }
  }

  function clank() {
    if (!ensure()) return;
    const t = now();
    tone(430, 0.1, 'square', 0.045, t);
    tone(322, 0.22, 'square', 0.03, t + 0.06);
    tone(92, 0.4, 'sine', 0.14, t + 0.03);
  }

  function step(pan) {
    if (!ensure()) return;
    const t = now();
    const p = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    if (p) p.pan.value = Math.max(-1, Math.min(1, pan || 0));
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 330;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.15, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    let node = src.connect(lp).connect(g);
    if (p) node = node.connect(p);
    node.connect(master);
    src.start(t); src.stop(t + 0.4);
    tone(58, 0.28, 'sine', 0.1, t);
  }

  function ring() {
    if (!ensure()) return;
    const t0 = now();
    for (let k = 0; k < 2; k++) {
      const t = t0 + k * 1.05;
      tone(680, 0.12, 'square', 0.045, t);
      tone(900, 0.12, 'square', 0.035, t + 0.15);
    }
  }

  function flee() {
    if (!ensure()) return;
    const t = now();
    [880, 1180].forEach((f) => {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f, t);
      o.frequency.exponentialRampToValueAtTime(f * 0.38, t + 0.55);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.06, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.65);
    });
  }

  function screech() {
    if (!ensure()) return;
    const t = now();

    const boom = ctx.createOscillator();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(130, t);
    boom.frequency.exponentialRampToValueAtTime(34, t + 1.5);
    const bg = ctx.createGain();
    bg.gain.setValueAtTime(0.0001, t);
    bg.gain.linearRampToValueAtTime(0.8, t + 0.05);
    bg.gain.exponentialRampToValueAtTime(0.001, t + 1.7);
    boom.connect(bg).connect(master);
    boom.start(t); boom.stop(t + 1.75);

    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.7;
    bp.frequency.setValueAtTime(520, t);
    bp.frequency.exponentialRampToValueAtTime(4300, t + 0.45);
    bp.frequency.exponentialRampToValueAtTime(700, t + 1.5);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.0001, t);
    ng.gain.linearRampToValueAtTime(0.55, t + 0.04);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    src.connect(bp).connect(ng).connect(master);
    src.start(t); src.stop(t + 1.7);

    [622, 940, 1245].forEach((f, i) => {
      const o = ctx.createOscillator();
      o.type = i === 1 ? 'sawtooth' : 'square';
      o.frequency.setValueAtTime(f * 0.55, t);
      o.frequency.exponentialRampToValueAtTime(f * 1.7, t + 0.2);
      o.frequency.exponentialRampToValueAtTime(f * 0.4, t + 1.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.1, t + 0.07);
      g.gain.exponentialRampToValueAtTime(0.001, t + 1.55);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 1.6);
    });
  }

  function blackout() {
    if (!ensure()) return;
    const t = now();
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.setValueAtTime(250, t);
    o.frequency.exponentialRampToValueAtTime(26, t + 1.9);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.28, t + 0.03);
    g.gain.exponentialRampToValueAtTime(0.001, t + 2.1);
    o.connect(g).connect(master);
    o.start(t); o.stop(t + 2.15);
  }

  function chime() {
    if (!ensure()) return;
    const t = now();
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, 0.55, 'sine', 0.08, t + i * 0.16);
    });
  }

  function staticOn() {
    if (!ensure() || staticSrc) return;
    staticSrc = ctx.createBufferSource();
    staticSrc.buffer = noiseBuf;
    staticSrc.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 0.5;
    staticGain = ctx.createGain();
    staticGain.gain.value = 0;
    staticSrc.connect(bp).connect(staticGain).connect(master);
    staticSrc.start();
    staticGain.gain.setTargetAtTime(0.14, ctx.currentTime, 0.15);
  }

  function staticOff() {
    if (!staticGain) return;
    const g = staticGain;
    const s = staticSrc;
    staticGain = null;
    staticSrc = null;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
    setTimeout(() => { try { s.stop(); } catch (e) {} }, 700);
  }

  function humStart() {
    if (!ensure() || humSrc) return;
    humSrc = ctx.createOscillator();
    humSrc.type = 'sine';
    humSrc.frequency.value = 51;
    humSrc2 = ctx.createOscillator();
    humSrc2.type = 'sine';
    humSrc2.frequency.value = 54.5;
    humGain = ctx.createGain();
    humGain.gain.value = 0;
    humSrc.connect(humGain);
    humSrc2.connect(humGain);
    humGain.connect(master);
    humSrc.start();
    humSrc2.start();
    humGain.gain.setTargetAtTime(0.045, ctx.currentTime, 0.5);
  }

  function humStop() {
    if (!humGain) return;
    const g = humGain;
    humGain = null;
    g.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    setTimeout(() => {
      try { if (humSrc) humSrc.stop(); } catch (e) {}
      try { if (humSrc2) humSrc2.stop(); } catch (e) {}
      humSrc = humSrc2 = null;
    }, 1200);
  }

  function speak(text) {
    if (!voiceOn || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.pitch = 0.4;
      u.rate = 0.92;
      u.volume = 0.9;
      window.speechSynthesis.speak(u);
    } catch (e) {}
  }

  function shush() {
    try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {}
  }

  function vibe(pattern) {
    try { if (navigator.vibrate) navigator.vibrate(pattern); } catch (e) {}
  }

  function setSound(on) {
    soundOn = !!on;
    if (!soundOn) {
      shush();
      staticOff();
      humStop();
      if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    } else {
      ensure();
      if (ctx && master) master.gain.setTargetAtTime(0.8, ctx.currentTime, 0.05);
    }
  }

  function setVoice(on) {
    voiceOn = !!on;
    if (!voiceOn) shush();
  }

  return {
    unlock, click, door, clank, step, ring, flee, screech, blackout, chime,
    staticOn, staticOff, humStart, humStop, speak, shush, vibe,
    setSound, setVoice,
    soundEnabled: () => soundOn,
    voiceEnabled: () => voiceOn,
    destroy
  };
})();
