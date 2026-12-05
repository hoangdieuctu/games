// Âm thanh: hiệu ứng tổng hợp bằng WebAudio (không cần tệp), âm thanh vòm theo vị trí (biết ma ở bên trái hay phải),
// tiếng rè / tiếng thở khi ma tới gần, nhịp tim theo nỗi sợ, và lời dẫn mp3 (voice/<vi|en>/<khoá>.mp3; thiếu tệp thì dùng giọng máy).
const Sound = (() => {
  let ctx = null, master = null, sfx = null, amb = null, noiseBuf = null, on = true, resumeAt = 0;
  try { on = localStorage.getItem('ghosthunt.sound') !== '0'; } catch (e) {}
  function ac() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain(); master.gain.value = on ? 0.9 : 0; master.connect(ctx.destination);
        sfx = ctx.createGain(); sfx.connect(master);
        amb = ctx.createGain(); amb.gain.value = 0.0001; amb.connect(master);
        const n = ctx.sampleRate * 2; noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      } catch (e) { return null; }
    }
    if (ctx.state !== 'running') { const now = Date.now(); if (now - resumeAt > 1000) { resumeAt = now; ctx.resume().catch(() => {}); } } // thử đánh thức, tối đa 1 lần/giây
    return ctx;
  }
  const T = () => ctx.currentTime;
  function env(g, t, a, peak, len) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + len); }
  function tone(type, f0, t, len, vol, f1, out) {
    const c = ac(); if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, T() + t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, T() + t + len);
    env(g, T() + t, Math.min(0.03, len / 3), vol, len);
    o.connect(g).connect(out || sfx); o.start(T() + t); o.stop(T() + t + len + 0.05);
  }
  function noise(t, len, vol, freq, q = 1, type = 'bandpass', f1, out) {
    const c = ac(); if (!c) return;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(freq, T() + t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, T() + t + len);
    env(g, T() + t, 0.01, vol, len);
    s.connect(f).connect(g).connect(out || sfx); s.start(T() + t, Math.random()); s.stop(T() + t + len + 0.05);
  }
  // nút âm thanh theo vị trí trong thế giới (tự huỷ sau len giây)
  function spot(x, z, len = 2) {
    const c = ac(); if (!c) return null;
    const p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = 2; p.rolloffFactor = 1.3; p.maxDistance = 60;
    if (p.positionX) { p.positionX.value = x; p.positionY.value = 1.4; p.positionZ.value = z; } else p.setPosition(x, 1.4, z);
    p.connect(sfx);
    setTimeout(() => { try { p.disconnect(); } catch (e) {} }, (len + 0.5) * 1000);
    return p;
  }
  let lx = 1e9, lz = 1e9, lyaw = 1e9;
  function setListener(x, z, yaw) {
    // gọi mỗi khung hình: không đánh thức AudioContext ở đây, và chỉ ghi khi người nghe thật sự dịch chuyển
    const c = ctx; if (!c || c.state !== 'running') return;
    if (Math.abs(x - lx) < 0.05 && Math.abs(z - lz) < 0.05 && Math.abs(yaw - lyaw) < 0.01) return;
    lx = x; lz = z; lyaw = yaw;
    const L = c.listener, fx = -Math.sin(yaw), fz = -Math.cos(yaw);
    if (L.positionX) { L.positionX.value = x; L.positionY.value = 1.6; L.positionZ.value = z; L.forwardX.value = fx; L.forwardY.value = 0; L.forwardZ.value = fz; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
    else { L.setPosition(x, 1.6, z); L.setOrientation(fx, 0, fz, 0, 1, 0); }
  }
  function giggle(t, out) { for (let i = 0; i < 5; i++) tone('sine', 900 + Math.random() * 200, t + i * 0.11, 0.09, 0.08, 700, out); }
  function steps(t, n, out, vol = 0.25) { for (let i = 0; i < n; i++) noise(t + i * 0.42, 0.09, vol, 180 + Math.random() * 60, 1.2, 'lowpass', 90, out); }

  const fx = {
    click() { tone('triangle', 660, 0, 0.06, 0.1); },
    select() { tone('sine', 520, 0, 0.08, 0.12, 780); },
    tick() { tone('square', 1200, 0, 0.03, 0.04); },
    wrong() { tone('sawtooth', 160, 0, 0.25, 0.1, 110); },
    good() { tone('sine', 660, 0, 0.1, 0.12); tone('sine', 990, 0.08, 0.16, 0.12); },
    lit(x, z) { const o = spot(x, z, 1.5); noise(0, 0.05, 0.4, 3000, 2, 'bandpass', 0, o); tone('sine', 120, 0.02, 0.9, 0.12, 120, o); tone('square', 60, 0.02, 0.5, 0.05, 60, o); },
    breaker() { noise(0, 0.12, 0.6, 1500, 1, 'lowpass', 400); tone('sawtooth', 50, 0.1, 1.6, 0.15, 60); tone('sine', 100, 0.1, 2, 0.12, 120); },
    sabo(x, z) { const o = spot(x, z, 1.5); for (let i = 0; i < 6; i++) noise(i * 0.07, 0.05, 0.4, 2500 + Math.random() * 2000, 3, 'bandpass', 0, o); tone('sawtooth', 120, 0.3, 0.8, 0.12, 30, o); },
    scareMe(big) { noise(0, 1.1, 0.9, 1800, 0.8, 'bandpass', 600); tone('sawtooth', 900, 0, 0.9, 0.35, 220); tone('square', 70, 0, 0.6, 0.35, 40); if (big) tone('sawtooth', 1350, 0.05, 0.8, 0.2, 300); },
    scare(x, z) { const o = spot(x, z, 1.5); tone('sawtooth', 700, 0, 0.7, 0.25, 250, o); noise(0, 0.6, 0.3, 1200, 1, 'bandpass', 500, o); },
    gScare() { tone('sine', 220, 0, 0.5, 0.2, 110); giggle(0.1); },
    down(x, z) { const o = spot(x, z, 2); noise(0, 0.3, 0.5, 200, 1, 'lowpass', 80, o); tone('sine', 300, 0, 1, 0.12, 80, o); },
    rev() { tone('sine', 440, 0, 0.15, 0.12); tone('sine', 660, 0.12, 0.2, 0.12); tone('sine', 880, 0.24, 0.3, 0.12); },
    door(x, z) { const o = spot(x, z, 1.5); noise(0, 0.25, 1, 400, 1, 'lowpass', 120, o); tone('sine', 70, 0, 0.4, 0.4, 40, o); },
    fake(x, z) { const o = spot(x, z, 4); steps(0, 5, o, 0.5); giggle(2.2, o); },
    flash() { noise(0, 0.05, 0.5, 4000, 1, 'highpass'); tone('sine', 2000, 0.03, 0.6, 0.06, 6000); },
    ban(x, z) { const o = spot(x, z, 3); for (let i = 0; i < 8; i++) tone('sine', 400 + i * 120, i * 0.06, 0.6, 0.06, 1600 + i * 200, o); noise(0, 1.4, 0.2, 3000, 0.5, 'bandpass', 8000, o); },
    banMe() { tone('sawtooth', 600, 0, 1.6, 0.2, 60); noise(0, 1.5, 0.3, 2000, 0.6, 'bandpass', 200); },
    back() { tone('sine', 110, 0, 1.4, 0.15, 220); },
    tal() { for (let i = 0; i < 4; i++) tone('sine', 520 * (1 + i * 0.25), i * 0.08, 0.5, 0.1); },
    place() { tone('sine', 300, 0, 2.2, 0.18); tone('sine', 451, 0, 2.2, 0.08); tone('sine', 602, 0, 2.2, 0.05); },
    pick() { tone('triangle', 880, 0, 0.08, 0.12); tone('triangle', 1320, 0.06, 0.1, 0.1); },
    phase() { tone('sine', 200, 0, 0.8, 0.12, 900); noise(0, 0.8, 0.15, 800, 2, 'bandpass', 3000); },
    hide(x, z) { const o = spot(x, z, 1.5); noise(0, 0.9, 0.3, 500, 2, 'bandpass', 2500, o); tone('sine', 300, 0, 0.9, 0.08, 1200, o); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone('triangle', f, i * 0.14, 0.5, 0.15)); },
    lose() { [392, 330, 262, 196].forEach((f, i) => tone('sawtooth', f, i * 0.2, 0.6, 0.08)); },
    ritual() { tone('sine', 110, 0, 3, 0.15); tone('sine', 165, 0.2, 3, 0.1); tone('sine', 220, 0.4, 3, 0.06); },
    step(x, z, vol = 0.15) { const o = x === undefined ? sfx : spot(x, z, 0.4); noise(0, 0.08, vol, 160 + Math.random() * 80, 1.2, 'lowpass', 90, o); },
    heart(v) { tone('sine', 62, 0, 0.12, v); tone('sine', 55, 0.18, 0.14, v * 0.8); },
    start() { tone('sine', 98, 0, 3, 0.2, 49); noise(0, 3, 0.15, 400, 0.5, 'lowpass', 100); },
  };
  // âm thanh chưa được trình duyệt cho chạy (chưa có thao tác): bỏ qua, đừng xếp hàng để rồi phát dồn một lúc
  function play(name, ...a) { if (!on) return; try { const c = ac(); if (c && c.state === 'running' && fx[name]) fx[name](...a); } catch (e) {} }

  // ── vòng lặp: tiếng ma gần (rè + thở), nền u ám ──
  const hums = new Map(); let ambNodes = null;
  function humFor(id) {
    let h = hums.get(id); if (h) return h;
    const c = ac(); if (!c) return null;
    const p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'linear'; p.refDistance = 1; p.maxDistance = 14; p.rolloffFactor = 1;
    const g = c.createGain(); g.gain.value = 0;
    const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 0.7;
    const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 55; const og = c.createGain(); og.gain.value = 0.25; const of = c.createBiquadFilter(); of.type = 'lowpass'; of.frequency.value = 300;
    const lfo = c.createOscillator(); lfo.frequency.value = 0.35; const lg = c.createGain(); lg.gain.value = 0.5; lfo.connect(lg).connect(og.gain); // thở
    s.connect(f).connect(g); o.connect(of).connect(og).connect(g); g.connect(p).connect(sfx);
    s.start(); o.start(); lfo.start();
    h = { p, g, s, o, lfo }; hums.set(id, h); return h;
  }
  // list: [{id, x, z, near(0..1)}]
  function ghosts(list) {
    if (!ctx || !on || ctx.state !== 'running') { for (const h of hums.values()) h.g.gain.value = 0; return; }
    const seen = new Set();
    for (const q of list) {
      const h = humFor(q.id); if (!h) continue; seen.add(q.id);
      if (h.p.positionX) { h.p.positionX.setTargetAtTime(q.x, T(), 0.05); h.p.positionY.value = 1.5; h.p.positionZ.setTargetAtTime(q.z, T(), 0.05); } else h.p.setPosition(q.x, 1.5, q.z);
      h.g.gain.setTargetAtTime(0.35 * q.near * q.near, T(), 0.1);
    }
    for (const [id, h] of hums) if (!seen.has(id)) h.g.gain.setTargetAtTime(0, T(), 0.2);
  }
  function ambient(level) {
    const c = ac(); if (!c) return;
    if (!ambNodes) {
      const s = c.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 220;
      const o1 = c.createOscillator(), o2 = c.createOscillator(); o1.frequency.value = 41; o2.frequency.value = 41.6; o1.type = o2.type = 'sine';
      const og = c.createGain(); og.gain.value = 0.25;
      s.connect(f).connect(amb); o1.connect(og); o2.connect(og); og.connect(amb);
      s.start(); o1.start(); o2.start(); ambNodes = { s, o1, o2 };
    }
    amb.gain.setTargetAtTime(on ? level : 0.0001, T(), 0.8);
  }
  function stopLoops() { if (amb) amb.gain.setTargetAtTime(0.0001, T(), 0.3); for (const h of hums.values()) h.g.gain.setTargetAtTime(0, T(), 0.1); }

  // ── lời dẫn ──
  let voiceEl = null, voiceTok = 0;
  function narrate(key) {
    if (!on || typeof NARR === 'undefined' || !NARR[key]) return;
    const lang = LANG, text = NARR[key][lang] || NARR[key].vi, tok = ++voiceTok;
    stopVoice(true);
    const el = voiceEl = new Audio(`voice/${lang}/${key}.mp3`);
    el.volume = 0.95;
    let fell = false;
    const fallback = () => { if (fell || tok !== voiceTok) return; fell = true; speak(text, lang); };
    el.onerror = fallback;
    const p = el.play(); if (p && p.catch) p.catch(fallback);
  }
  function speak(text, lang) {
    try {
      const S = window.speechSynthesis; if (!S) return;
      const u = new SpeechSynthesisUtterance(text);
      const v = S.getVoices().find(x => x.lang && x.lang.toLowerCase().startsWith(lang));
      if (v) u.voice = v; u.lang = v ? v.lang : lang === 'en' ? 'en-US' : 'vi-VN'; u.rate = 0.95;
      S.cancel(); S.speak(u);
    } catch (e) {}
  }
  function stopVoice(keepTok) {
    if (!keepTok) voiceTok++;
    if (voiceEl) { try { voiceEl.pause(); } catch (e) {} voiceEl = null; }
    try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) {}
  }

  return {
    ctx: ac, unlock() { ac(); }, play, setListener, ghosts, ambient, stopLoops, narrate, stopVoice,
    get on() { return on; },
    toggle() { on = !on; try { localStorage.setItem('ghosthunt.sound', on ? '1' : '0'); } catch (e) {} if (master) master.gain.value = on ? 0.9 : 0; if (!on) stopVoice(); return on; },
  };
})();
