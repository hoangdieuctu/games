// ── Bàn phím ảo (có gõ Telex tiếng Việt) + ô nhập chữ ──
'use strict';

const TONE_MAP = { a: 'aáàảãạ', ă: 'ăắằẳẵặ', â: 'âấầẩẫậ', e: 'eéèẻẽẹ', ê: 'êếềểễệ', i: 'iíìỉĩị', o: 'oóòỏõọ', ô: 'ôốồổỗộ', ơ: 'ơớờởỡợ', u: 'uúùủũụ', ư: 'ưứừửữự', y: 'yýỳỷỹỵ' };
const TONE_KEYS = { s: 1, f: 2, r: 3, x: 4, j: 5 };
const isVowel = (c) => c in TONE_MAP;
const HAT = 'âăêôơư';

// chuyển chuỗi phím gõ của một từ thành chữ có dấu
function telex(raw) {
  const out = [];
  let tone = 0;
  for (const ch of raw) {
    const lc = ch.toLowerCase(), up = ch !== lc;
    const last = out[out.length - 1];
    const hasV = out.some((o) => isVowel(o.c));
    if (TONE_KEYS[lc] && hasV) {
      if (tone === TONE_KEYS[lc]) { tone = 0; out.push({ c: lc, up }); } else tone = TONE_KEYS[lc];
      continue;
    }
    if (lc === 'z' && hasV && tone) { tone = 0; continue; }
    if (last) {
      const dbl = { d: ['d', 'đ'], a: ['a', 'â'], e: ['e', 'ê'], o: ['o', 'ô'] }[lc];
      if (dbl) {
        if (last.c === dbl[0]) { last.c = dbl[1]; continue; }
        if (last.c === dbl[1]) { last.c = dbl[0]; out.push({ c: lc, up }); continue; }
      }
    }
    if (lc === 'w') {
      const vi = []; out.forEach((o, i) => { if (isVowel(o.c)) vi.push(i); });
      const undo = vi.find((i) => 'ăơư'.includes(out[i].c));
      if (undo != null) { vi.forEach((i) => { out[i].c = { ă: 'a', ơ: 'o', ư: 'u' }[out[i].c] || out[i].c; }); out.push({ c: 'w', up }); continue; }
      const n = vi.length;
      if (n >= 2 && out[vi[n - 2]].c === 'u' && out[vi[n - 1]].c === 'o') { out[vi[n - 2]].c = 'ư'; out[vi[n - 1]].c = 'ơ'; continue; }
      const j = [...vi].reverse().find((i) => 'aou'.includes(out[i].c));
      if (j != null) { out[j].c = { a: 'ă', o: 'ơ', u: 'ư' }[out[j].c]; continue; }
      out.push({ c: 'ư', up }); continue;
    }
    out.push({ c: lc, up });
  }
  if (tone) {
    let vi = []; out.forEach((o, i) => { if (isVowel(o.c)) vi.push(i); });
    const word = out.map((o) => o.c).join('');
    if (vi.length > 1 && ((word.startsWith('qu') && vi[0] === 1) || (word.startsWith('gi') && vi[0] === 1))) vi = vi.slice(1);
    // nhóm nguyên âm liền nhau đầu tiên
    const grp = []; for (const i of vi) { if (!grp.length || i === grp[grp.length - 1] + 1) grp.push(i); else break; }
    let pos = -1;
    const hats = grp.filter((i) => HAT.includes(out[i].c));
    if (hats.length) pos = hats[hats.length - 1];
    else if (grp.length === 1) pos = grp[0];
    else if (grp.length === 2) {
      const pair = out[grp[0]].c + out[grp[1]].c;
      const endsWord = grp[1] === out.length - 1;
      pos = endsWord && !['oa', 'oe', 'uy'].includes(pair) ? grp[0] : grp[1];
    } else if (grp.length >= 3) pos = grp[1];
    if (pos >= 0) out[pos].c = TONE_MAP[out[pos].c][tone];
  }
  return out.map((o) => (o.up ? o.c.toUpperCase() : o.c)).join('');
}

// ── ô nhập chữ ──
// makeField({ placeholder, value, onInput, onEnter, enterLabel, multiline, autoCap, voice, cls })
function makeField(opt) {
  const f = {
    opt, committed: opt.value || '', raw: '',
    get value() { return this.committed + (this.raw ? (S.lang === 'vi' ? telex(this.raw) : this.raw) : ''); },
    set value(v) { this.committed = v; this.raw = ''; this.render(); },
    el: null, txt: null,
    render() {
      const v = this.value;
      this.txt.textContent = v;
      this.el.classList.toggle('empty', !v);
      if (this.opt.multiline) this.el.scrollTop = this.el.scrollHeight;
      else this.el.scrollLeft = this.el.scrollWidth;
    },
    changed() { this.render(); if (this.opt.onInput) this.opt.onInput(this.value); },
    focus() { KB.show(this); },
  };
  f.el = h('div.field' + (opt.multiline ? '.multi' : '') + (opt.cls ? '.' + opt.cls : ''),
    h('span.ph', opt.placeholder || ''), f.txt = h('span.ftxt'), h('i.caret'));
  f.el.addEventListener('click', () => f.focus());
  f.render();
  return f;
}

const KB = {
  field: null, layer: 'abc', shift: false, caps: false,
  show(field) {
    if (this.field && this.field !== field) this.field.el.classList.remove('focus');
    this.field = field;
    field.el.classList.add('focus');
    this.layer = 'abc';
    this.shift = !!field.opt.autoCap && !field.value;
    this.render();
    const el = $('#kb');
    el.classList.remove('hidden');
    $('#screen').classList.add('kb-open');
    $('#screen').style.setProperty('--kbh', el.offsetHeight + 'px');
    field.render();
  },
  hide() {
    if (this.field) { this.field.el.classList.remove('focus'); this.commit(); }
    this.field = null;
    $('#kb').classList.add('hidden');
    $('#screen').classList.remove('kb-open');
    this.stopDictation();
  },
  commit() { const f = this.field; if (f && f.raw) { f.committed = f.value; f.raw = ''; } },
  input(ch) {
    const f = this.field; if (!f) return;
    const letter = /^[a-zA-Z]$/.test(ch);
    if (letter && S.lang === 'vi') f.raw += ch;
    else { this.commit(); f.committed += ch; }
    if (f.opt.maxLen && f.value.length > f.opt.maxLen) { f.committed = f.value.slice(0, f.opt.maxLen); f.raw = ''; }
    f.changed();
  },
  backspace() {
    const f = this.field; if (!f) return;
    if (f.raw) f.raw = f.raw.slice(0, -1);
    else f.committed = [...f.committed].slice(0, -1).join('');
    f.changed();
  },
  enter() {
    const f = this.field; if (!f) return;
    if (f.opt.multiline) { this.input('\n'); return; }
    this.commit();
    if (f.opt.onEnter) f.opt.onEnter(f.value);
  },
  press(k) {
    Snd.key();
    if (k === 'shift') { if (this.shift && !this.caps && Date.now() - (this.shiftAt || 0) < 350) this.caps = true; else { this.caps = false; this.shift = !this.shift; } this.shiftAt = Date.now(); this.render(); return; }
    if (k === 'back') return this.backspace();
    if (k === 'enter') return this.enter();
    if (k === 'space') { this.input(' '); if (this.field && /[.!?]\s$/.test(this.field.value) && this.field.opt.autoCap) { this.shift = true; this.render(); } return; }
    if (k === '123' || k === 'abc' || k === 'emoji' || k === '#+=') { this.layer = k; this.render(); return; }
    if (k === 'mic') return this.dictate();
    if (k === 'hide') return this.hide();
    let ch = k;
    if (this.layer === 'abc' && (this.shift || this.caps)) ch = k.toUpperCase();
    this.input(ch);
    if (this.shift && !this.caps) { this.shift = false; this.render(); }
  },
  render() {
    const el = $('#kb');
    el.innerHTML = '';
    const f = this.field;
    const rows = {
      abc: [['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'], ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l'], ['shift', 'z', 'x', 'c', 'v', 'b', 'n', 'm', 'back']],
      '123': [['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'], ['-', '/', ':', ';', '(', ')', '+', '=', '@', '"'], ['#+=', '.', ',', '?', '!', "'", 'back']],
      '#+=': [['[', ']', '{', '}', '#', '%', '^', '*', '<', '>'], ['_', '\\', '|', '~', '&', '$', '€', '₫', '•', '°'], ['123', '.', ',', '?', '!', "'", 'back']],
    }[this.layer];
    const label = (k) => ({ shift: this.caps ? '⇪' : '⇧', back: '⌫', '#+=': '#+=', '123': '123' }[k] || ((this.layer === 'abc' && (this.shift || this.caps)) ? k.toUpperCase() : k));
    const key = (k, cls = '') => {
      const b = h('button.key' + cls, { 'data-k': k }, k === 'space' ? (S.lang === 'vi' ? 'dấu cách' : 'space') : k === 'enter' ? (f && f.opt.enterLabel) || (S.lang === 'vi' ? 'xong' : 'return') : label(k));
      if (k === 'shift' && (this.shift || this.caps)) b.classList.add('on');
      return b;
    };
    if (this.layer === 'emoji') {
      const grid = h('div.kb-emoji');
      EMOJI_KB.forEach((e) => grid.appendChild(key(e, '.em')));
      el.appendChild(grid);
    } else {
      rows.forEach((r, i) => {
        const row = h('div.kb-row' + (i === 1 && this.layer === 'abc' ? '.mid' : ''));
        r.forEach((k) => row.appendChild(key(k, ['shift', 'back', '#+=', '123'].includes(k) ? '.fn' : '')));
        el.appendChild(row);
      });
    }
    const bottom = h('div.kb-row.bottom');
    bottom.appendChild(key(this.layer === 'abc' ? '123' : 'abc', '.fn.w'));
    if (this.layer === 'emoji') bottom.lastChild.textContent = 'ABC';
    else bottom.appendChild(key('emoji', '.fn')).textContent = '😀';
    if (SpeechRec && f && f.opt.voice) bottom.appendChild(key('mic', '.fn')).textContent = this.listening ? '⏺' : '🎤';
    bottom.appendChild(key('space', '.space'));
    if (this.layer === 'emoji') bottom.appendChild(key('back', '.fn'));
    bottom.appendChild(key('enter', '.fn.enter' + (f && f.opt.enterLabel ? '.blue' : '')));
    el.appendChild(bottom);
    el.appendChild(h('div.kb-foot', tap(h('button.kb-hide', '⌄'), () => this.press('hide'))));
  },
  listening: false, rec: null,
  dictate() {
    if (this.listening) return this.stopDictation();
    try {
      const r = new SpeechRec();
      r.lang = S.lang === 'en' ? 'en-US' : 'vi-VN';
      r.interimResults = false;
      r.onresult = (e) => {
        const t = e.results[0][0].transcript;
        if (this.field) { this.commit(); const v = this.field.value; this.field.committed = (v && !/\s$/.test(v) ? v + ' ' : v) + t; this.field.changed(); }
      };
      r.onend = () => { this.listening = false; this.render(); };
      r.onerror = () => { this.listening = false; this.render(); };
      r.start(); this.rec = r; this.listening = true; this.render();
    } catch (e) { this.listening = false; }
  },
  stopDictation() { if (this.rec) try { this.rec.stop(); } catch (e) { /* */ } this.listening = false; },
};
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition || null;
const EMOJI_KB = ['😀', '😂', '🥰', '😘', '😎', '🤩', '😴', '😢', '😡', '🤔', '👍', '👏', '🙏', '💪', '👋', '❤️', '💖', '⭐', '🌈', '☀️', '🌙', '🎉', '🎂', '🎁', '🐶', '🐱', '🐰', '🐻', '🐼', '🦁', '🐸', '🐵', '🍎', '🍌', '🍉', '🍓', '🍦', '🍕', '🚗', '✈️', '🚀', '⚽', '🎈', '🧸', '🏠', '🌸', '💩', '👻'];

// pointerdown để gõ nhanh, có bóng chữ nổi lên
(function bindKb() {
  const el = $('#kb');
  let repeat = 0;
  el.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('.key'); if (!b) return;
    e.preventDefault();
    const k = b.dataset.k;
    b.classList.add('down');
    // chữ phóng to nổi lên trên phím như máy thật
    $$('.kb-pop', el).forEach((p) => p.remove());
    if (!b.classList.contains('fn') && !b.classList.contains('space') && !b.classList.contains('em')) {
      const kr = b.getBoundingClientRect(), r = el.getBoundingClientRect(), sc = el.offsetWidth / r.width;
      const pop = h('div.kb-pop', b.textContent);
      pop.style.left = ((kr.left - r.left) * sc + (kr.width * sc) / 2) + 'px';
      pop.style.top = ((kr.top - r.top) * sc) + 'px';
      el.appendChild(pop);
    }
    KB.press(k);
    if (k === 'back') { clearTimeout(repeat); repeat = setTimeout(function rep() { KB.backspace(); Snd.key(); repeat = setTimeout(rep, 80); }, 450); }
  });
  const up = () => { clearTimeout(repeat); $$('.key.down', el).forEach((b) => b.classList.remove('down')); setTimeout(() => $$('.kb-pop', el).forEach((p) => p.remove()), 60); };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', up);
  // bàn phím thật (máy tính)
  document.addEventListener('keydown', (e) => {
    if (!KB.field || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'Backspace') { e.preventDefault(); KB.backspace(); }
    else if (e.key === 'Enter') { e.preventDefault(); KB.enter(); }
    else if (e.key === 'Escape') KB.hide();
    else if (e.key.length === 1) { e.preventDefault(); KB.input(e.key); }
  });
})();
