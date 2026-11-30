// ── Lõi: lưu trữ, ngôn ngữ, âm thanh, giọng đọc, điều hướng ứng dụng ──
'use strict';

const KEY = 'kidphone.v1';
const PHOTO_KEY = 'kidphone.photos';

const DEFAULTS = () => ({
  lang: 'vi',
  sound: true,        // tiếng bấm phím
  speak: true,        // đọc to (số khi bấm, tin nhắn, kết quả tìm kiếm)
  wall: 0,
  bright: 1,
  surprise: true,     // thỉnh thoảng có người gọi đến / nhắn tin
  wifi: true, bt: true, plane: false,
  volume: 0.8,
  contacts: null,     // null = dùng danh bạ mẫu
  recents: [],
  chats: null,
  notes: null,
  alarms: [{ h: 6, m: 30, on: true }, { h: 20, m: 0, on: false }],
  favs: [],           // ảnh được thả tim
  city: 0,
});

let S;
try { S = Object.assign(DEFAULTS(), JSON.parse(localStorage.getItem(KEY) || '{}')); }
catch (e) { S = DEFAULTS(); }

let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* đầy bộ nhớ */ } }, 200);
}

const L = (vi, en) => (S.lang === 'en' ? en : vi);
const pad2 = (n) => String(n).padStart(2, '0');
const rand = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// bỏ dấu tiếng Việt để so khớp tìm kiếm
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/\s+/g, ' ').trim();

// tạo phần tử: h('div.cls#id', {attrs}, ...children)
function h(tag, attrs, ...kids) {
  const m = tag.match(/^([a-z0-9]+)?((?:[.#][\w-]+)*)$/i);
  const el = document.createElement(m[1] || 'div');
  (m[2].match(/[.#][\w-]+/g) || []).forEach((p) => {
    if (p[0] === '.') el.classList.add(p.slice(1)); else el.id = p.slice(1);
  });
  if (attrs && (typeof attrs !== 'object' || attrs instanceof Node || Array.isArray(attrs))) { kids.unshift(attrs); attrs = null; }
  if (attrs) for (const k in attrs) {
    const v = attrs[k];
    if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  const add = (c) => {
    if (c == null || c === false) return;
    if (Array.isArray(c)) c.forEach(add);
    else el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
  };
  kids.forEach(add);
  return el;
}

// chạm nhanh (không chờ 300ms, không kích hoạt khi đang vuốt)
function tap(el, fn) {
  let sx = 0, sy = 0, moved = false;
  el.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; moved = false; });
  el.addEventListener('pointermove', (e) => { if (Math.abs(e.clientX - sx) > 10 || Math.abs(e.clientY - sy) > 10) moved = true; });
  el.addEventListener('click', (e) => { if (!moved) fn(e); });
  return el;
}

// ── Âm thanh tự tổng hợp ──
const Snd = {
  ctx: null, out: null,
  ensure() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.connect(this.ctx.destination);
    }
    this.out.gain.value = S.volume;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  },
  tone(freq, dur = 0.15, { type = 'sine', vol = 0.2, at = 0, attack = 0.005, slide = 0 } = {}) {
    const c = this.ensure(); if (!c) return;
    const t0 = c.currentTime + at;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(this.out);
    o.start(t0); o.stop(t0 + dur + 0.05);
  },
  click() { if (S.sound) this.tone(1800, 0.03, { type: 'square', vol: 0.03 }); },
  key() { if (S.sound) this.tone(1200 + Math.random() * 200, 0.025, { type: 'triangle', vol: 0.06 }); },
  dtmf(k) {
    const map = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477],
      7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
    const f = map[k]; if (!f) return;
    this.tone(f[0], 0.18, { vol: 0.12 }); this.tone(f[1], 0.18, { vol: 0.12 });
  },
  pop() { this.tone(600, 0.08, { vol: 0.12, slide: 1.8 }); },
  whoosh() { this.tone(500, 0.18, { type: 'sine', vol: 0.12, slide: 2.5 }); },
  ding() { this.tone(1318, 0.25, { vol: 0.12 }); this.tone(1760, 0.4, { vol: 0.1, at: 0.12 }); },
  unlock() { this.tone(900, 0.06, { type: 'triangle', vol: 0.08 }); this.tone(1300, 0.08, { type: 'triangle', vol: 0.08, at: 0.05 }); },
  lock() { this.tone(500, 0.06, { type: 'square', vol: 0.05 }); },
  shutter() {
    const c = this.ensure(); if (!c) return;
    const len = c.sampleRate * 0.12, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3) * (i < len * 0.4 || i > len * 0.55 ? 1 : 0.2);
    const s = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.5;
    s.buffer = buf; s.connect(g); g.connect(this.out); s.start();
  },
  endCall() { [480, 380, 300].forEach((f, i) => this.tone(f, 0.12, { vol: 0.1, at: i * 0.13 })); },
  note(midi, dur = 0.4, at = 0, type = 'triangle', vol = 0.18) {
    this.tone(440 * Math.pow(2, (midi - 69) / 12), dur, { type, vol, at, attack: 0.01 });
  },
  // lặp một mẫu âm, trả về hàm dừng
  loop(fn, every) {
    fn(); const id = setInterval(fn, every);
    return () => clearInterval(id);
  },
};
document.addEventListener('pointerdown', () => Snd.ensure(), { capture: true });
// Safari iOS chỉ cho đọc khi lần đọc đầu tiên nằm trong một lần chạm: đọc một câu rỗng để mở khoá
document.addEventListener('pointerdown', function unlockVoice() {
  document.removeEventListener('pointerdown', unlockVoice, true);
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch (e) { /* */ }
}, true);

// ── Giọng đọc ──
const Voice = {
  ok: 'speechSynthesis' in window, voices: {},
  load() {
    try {
      const all = speechSynthesis.getVoices();
      this.voices.vi = all.find((v) => /^vi/i.test(v.lang)) || null;
      this.voices.en = all.find((v) => /^en[-_]US/i.test(v.lang)) || all.find((v) => /^en/i.test(v.lang)) || null;
    } catch (e) { /* */ }
  },
  say(text, { pitch = 1, rate = 1, force = false, onend } = {}) {
    if (!this.ok || (!S.speak && !force) || !text) { if (onend) setTimeout(onend, 300); return; }
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = S.lang === 'en' ? 'en-US' : 'vi-VN';
      const v = this.voices[S.lang]; if (v) u.voice = v;
      u.pitch = pitch; u.rate = rate * (S.lang === 'vi' ? 1 : 0.95); u.volume = S.volume;
      if (onend) { let done = false; const f = () => { if (!done) { done = true; onend(); } }; u.onend = f; setTimeout(f, 1200 + text.length * 120); }
      speechSynthesis.speak(u);
    } catch (e) { if (onend) onend(); }
  },
  stop() { if (this.ok) try { speechSynthesis.cancel(); } catch (e) { /* */ } },
};
if (Voice.ok) { Voice.load(); speechSynthesis.onvoiceschanged = () => Voice.load(); }

// ── Ứng dụng ──
const APPS = {};
function registerApp(id, def) { APPS[id] = Object.assign({ id }, def); }

const Phone = {
  state: 'lock',       // lock | home | app
  current: null,       // id ứng dụng đang mở
  cleanup: null,
  back: null,          // hàm xử lý "quay lại" của ứng dụng (nếu có)

  // tâm biểu tượng (toạ độ trong màn hình máy) để phóng to / thu nhỏ từ đó
  originOf(el) {
    if (!el) return '50% 50%';
    const r = el.getBoundingClientRect(), s = $('#screen').getBoundingClientRect();
    if (!r.width) return '50% 50%';
    const sc = s.width / $('#screen').offsetWidth;
    return ((r.left + r.width / 2 - s.left) / sc) + 'px ' + ((r.top + r.height / 2 - s.top) / sc) + 'px';
  },
  iconOf(id) { return $(`#home .icon[data-app="${id}"] .ic-img`) || $(`#home .widget[data-app="${id}"]`); },

  openApp(id, arg, fromEl) {
    const app = APPS[id]; if (!app) return;
    if (this.current) this.closeApp(true);
    Snd.click();
    clearTimeout(this.hideHomeT);
    const el = $('#app');
    el.innerHTML = '';
    el.removeAttribute('style');
    el.className = 'layer app-' + id + (app.dark ? ' dark' : '');
    this.current = id;
    this.back = null;
    KB.hide(); CC.close();
    const home = $('#home');
    home.style.visibility = '';
    // hiệu ứng phóng to từ vị trí biểu tượng (khi mở từ màn hình chính)
    el.style.transformOrigin = this.state === 'home' ? this.originOf(fromEl || this.iconOf(id)) : '50% 50%';
    el.classList.add('opening');
    void el.offsetWidth;
    setTimeout(() => el.classList.remove('opening'), 20);
    this.cleanup = app.open(el, arg) || null;
    this.state = 'app';
    home.classList.add('behind');
    // màn hình chính đã bị che kín: ẩn đi cho máy đỡ phải vẽ
    this.hideHomeT = setTimeout(() => { if (this.state === 'app') home.style.visibility = 'hidden'; }, 380);
    $('#status').classList.toggle('light', !!app.dark);
  },

  closeApp(silent) {
    if (!this.current) return;
    const id = this.current;
    if (this.cleanup) try { this.cleanup(); } catch (e) { console.error(e); }
    this.cleanup = null; this.current = null; this.back = null;
    KB.hide(); Voice.stop();
    const el = $('#app');
    if (silent) { el.classList.add('hidden'); el.innerHTML = ''; el.removeAttribute('style'); return; }
    // thu nhỏ về đúng biểu tượng của ứng dụng
    const keep = el.style.transform;
    el.style.transition = 'none';
    el.style.transformOrigin = this.originOf(this.iconOf(id));
    if (keep) el.style.transform = keep;
    void el.offsetWidth;
    el.style.transition = '';
    el.style.transform = '';
    el.classList.add('closing');
    clearTimeout(this.closeT);
    this.closeT = setTimeout(() => { if (!this.current) { el.className = 'layer hidden'; el.innerHTML = ''; el.removeAttribute('style'); } }, 300);
  },

  goHome() {
    if ($('#call').dataset.active) return;            // đang gọi thì không thoát
    if (!$('#cc').classList.contains('hidden')) { CC.close(); return; }
    if (!$('#sheet').classList.contains('hidden')) { Sheet.close(); return; }
    if (this.state === 'lock') return;
    if (this.state === 'app') { this.closeApp(); }
    this.state = 'home';
    clearTimeout(this.hideHomeT);
    $('#home').style.visibility = '';
    $('#home').classList.remove('hidden', 'behind');
    $('#status').classList.add('light');
    Home.page(0, true);
  },

  // gán trong ứng dụng: thanh trên có nút ‹ quay lại
  setBack(fn) { this.back = fn; },
};

// ── Hộp xác nhận / chọn ──
const Sheet = {
  open({ title, msg, buttons }) {
    const el = $('#sheet');
    el.innerHTML = '';
    const box = h('div.sheet-box',
      title && h('div.sheet-title', title),
      msg && h('div.sheet-msg', msg),
      h('div.sheet-btns', buttons.map((b) => tap(h('button.sheet-btn' + (b.danger ? '.danger' : '') + (b.bold ? '.bold' : ''), b.label), () => { Snd.click(); this.close(); if (b.fn) b.fn(); }))));
    el.appendChild(box);
    el.classList.remove('hidden');
  },
  close() { $('#sheet').classList.add('hidden'); },
};
function confirmSheet(title, msg, okLabel, fn) {
  Sheet.open({ title, msg, buttons: [{ label: L('Huỷ', 'Cancel') }, { label: okLabel, danger: true, fn }] });
}

// ── Thông báo trượt xuống ──
const Banner = {
  t: 0,
  show({ icon, app, title, text, onTap }) {
    const el = $('#banner');
    el.innerHTML = '';
    el.appendChild(h('div.bn-ic', icon));
    el.appendChild(h('div.bn-body', h('div.bn-top', h('b', app), h('span', L('bây giờ', 'now'))), h('div.bn-title', title), h('div.bn-text', text)));
    el.onclick = () => { this.hide(); if (onTap) onTap(); };
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('show'));
    Snd.ding();
    clearTimeout(this.t);
    this.t = setTimeout(() => this.hide(), 4500);
  },
  hide() { const el = $('#banner'); el.classList.remove('show'); setTimeout(() => el.classList.add('hidden'), 300); },
};

// thanh tiêu đề chung trong ứng dụng
function navBar({ title, back, backLabel, right, large }) {
  const bar = h('div.nav' + (large ? '.nav-large' : ''));
  const left = h('div.nav-left');
  if (back) left.appendChild(tap(h('button.nav-back', '‹ ' + (backLabel || L('Quay lại', 'Back'))), () => { Snd.click(); back(); }));
  bar.appendChild(left);
  bar.appendChild(h('div.nav-title', title || ''));
  const r = h('div.nav-right'); if (right) r.appendChild(right);
  bar.appendChild(r);
  if (large) bar.appendChild(h('div.nav-big', title));
  return bar;
}

// ảnh đại diện: emoji trên nền màu
function avatar(c, size = 44) {
  return h('div.avatar', { style: { width: size + 'px', height: size + 'px', fontSize: size * 0.58 + 'px', background: c.color || '#9aa5b1' } }, c.emoji || (c.name || '?')[0]);
}

const fmtTime = (d = new Date()) => d.getHours() + ':' + pad2(d.getMinutes());
const DAYS = () => S.lang === 'en' ? ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] : ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
const MONTHS_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
function fmtDate(d = new Date()) {
  return S.lang === 'en' ? `${DAYS()[d.getDay()]}, ${MONTHS_EN[d.getMonth()]} ${d.getDate()}` : `${DAYS()[d.getDay()]}, ${d.getDate()} tháng ${d.getMonth() + 1}`;
}
