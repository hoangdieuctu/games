// ── Điện thoại: bàn phím số, danh bạ, gần đây, cuộc gọi (thoại / video / gọi đến) ──
'use strict';

function contacts() { return S.contacts || DEFAULT_CONTACTS; }
function editContacts() { if (!S.contacts) S.contacts = JSON.parse(JSON.stringify(DEFAULT_CONTACTS)); return S.contacts; }
const digits = (s) => String(s || '').replace(/\D/g, '');
function findByNum(num) { const d = digits(num); return d ? contacts().find((c) => digits(c.num) === d) : null; }
function findContact(id) { return contacts().find((c) => c.id === id); }
function fmtNum(n) {
  const d = n.replace(/[^\d*#+]/g, '');
  if (/^0\d{9}$/.test(d)) return d.slice(0, 4) + ' ' + d.slice(4, 7) + ' ' + d.slice(7);
  return d;
}
const KEY_LETTERS = { 2: 'ABC', 3: 'DEF', 4: 'GHI', 5: 'JKL', 6: 'MNO', 7: 'PQRS', 8: 'TUV', 9: 'WXYZ', 0: '+', 1: '' };
const DIGIT_WORDS = { vi: ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'], en: ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'] };
const CONTACT_EMOJIS = ['🙂', '👦', '👧', '👩', '👨', '👵', '👴', '🧒', '👶', '🐶', '🐱', '🦄', '🐻', '🦸', '🧚', '🤖'];
const CONTACT_COLORS = ['#ff7aa2', '#4a90e2', '#b07cff', '#20bf6b', '#ffb142', '#00a8ff', '#e84118', '#7d8b99'];

function addRecent(r) { S.recents.unshift(Object.assign({ at: Date.now() }, r)); S.recents = S.recents.slice(0, 60); save(); }

// ── ứng dụng Điện thoại ──
registerApp('phone', {
  name: { vi: 'Điện thoại', en: 'Phone' }, icon: '📞', bg: 'linear-gradient(#5bf675,#0bbd2a)', glyph: 'phone',
  open(root, arg) {
    let tab = arg && arg.tab || 'keypad';
    let num = '';
    const body = h('div.app-body');
    const tabs = h('div.tabbar');
    root.append(body, tabs);
    const TABS = [['fav', '★', L('Yêu thích', 'Favorites')], ['recent', '🕘', L('Gần đây', 'Recents')], ['contacts', '👤', L('Danh bạ', 'Contacts')], ['keypad', '🔢', L('Bàn phím', 'Keypad')]];
    function renderTabs() {
      tabs.innerHTML = '';
      TABS.forEach(([id, ic, lb]) => tabs.appendChild(tap(h('button.tab' + (tab === id ? '.on' : ''), h('span.tab-ic', ic), h('span', lb)), () => { Snd.click(); tab = id; render(); })));
    }
    function render() {
      Phone.setBack(null);
      renderTabs();
      body.innerHTML = '';
      ({ fav: renderFav, recent: renderRecent, contacts: renderContacts, keypad: renderKeypad })[tab]();
    }

    function renderKeypad() {
      const disp = h('div.kp-num');
      const sub = h('div.kp-sub');
      const update = () => {
        disp.textContent = fmtNum(num);
        disp.style.fontSize = num.length > 11 ? '28px' : '38px';
        const c = findByNum(num), em = EMERGENCY[num];
        sub.textContent = c ? tx(c.name) : em ? em.e + ' ' + L(em.vi, em.en) : num.length >= 6 ? '+ ' + L('Thêm số', 'Add Number') : '';
        sub.classList.toggle('link', !c && !em && num.length >= 6);
        del.style.visibility = num ? 'visible' : 'hidden';
      };
      tap(sub, () => { if (sub.classList.contains('link')) contactForm({ num }); });
      const grid = h('div.kp-grid');
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((k) => {
        const b = h('button.kp-key', h('b', k), h('small', KEY_LETTERS[k] || (k === '1' ? '◌◌' : '')));
        if (k === '1') b.lastChild.style.visibility = 'hidden';
        let lp = 0, longed = false;
        b.addEventListener('pointerdown', (e) => {
          e.preventDefault(); b.classList.add('down'); longed = false;
          Snd.dtmf(k);
          if (num.length < 15) num += k;
          if (S.speak && /\d/.test(k)) Voice.say(DIGIT_WORDS[S.lang][+k], { rate: 1.3 });
          update();
          if (k === '0') lp = setTimeout(() => { longed = true; num = num.slice(0, -1) + '+'; update(); }, 600);
        });
        const up = () => { b.classList.remove('down'); clearTimeout(lp); };
        b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
        grid.appendChild(b);
      });
      const callBtn = tap(h('button.kp-call', glyph('phone')), () => {
        if (!num) { const last = S.recents.find((r) => r.type === 'out'); if (last) { num = last.num; update(); } return; }
        Call.dial(num);
      });
      const del = h('button.kp-del', '⌫');
      let rep = 0;
      del.addEventListener('pointerdown', (e) => {
        e.preventDefault(); Snd.click(); num = num.slice(0, -1); update();
        rep = setTimeout(function r() { num = num.slice(0, -1); update(); rep = setTimeout(r, 90); }, 500);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => del.addEventListener(ev, () => clearTimeout(rep)));
      body.append(h('div.kp', h('div.kp-top', disp, sub), grid, h('div.kp-bottom', h('span'), callBtn, del)));
      update();
    }

    function contactRow(c, extra) {
      return tap(h('div.row', avatar(c, 40), h('div.row-main', h('div.row-title', tx(c.name)), extra && h('div.row-sub', extra)), h('span.row-chev', 'ⓘ')), () => { Snd.click(); contactDetail(c); });
    }
    function renderFav() {
      body.append(navBar({ title: L('Yêu thích', 'Favorites'), large: true }));
      const favs = contacts().filter((c) => c.fav);
      const grid = h('div.fav-grid');
      favs.forEach((c) => grid.appendChild(tap(h('div.fav', avatar(c, 74), h('div.fav-name', tx(c.name)), h('div.fav-sub', '📞 ' + L('di động', 'mobile'))), () => Call.dial(c.num))));
      if (!favs.length) grid.appendChild(h('div.empty', L('Chưa có ai trong Yêu thích', 'No Favorites')));
      body.append(h('div.scroll', grid));
    }
    function renderRecent() {
      const clr = S.recents.length ? tap(h('button.nav-btn', L('Xoá', 'Clear')), () => confirmSheet(L('Xoá tất cả cuộc gọi gần đây?', 'Clear all recents?'), null, L('Xoá', 'Clear'), () => { S.recents = []; save(); render(); })) : null;
      body.append(navBar({ title: L('Gần đây', 'Recents'), large: true, right: clr }));
      const list = h('div.list');
      S.recents.forEach((r) => {
        const c = findByNum(r.num), em = EMERGENCY[digits(r.num)];
        const name = c ? tx(c.name) : em ? L(em.vi, em.en) + ' ' + r.num : fmtNum(r.num);
        const d = new Date(r.at), today = new Date().toDateString() === d.toDateString();
        const when = today ? fmtTime(d) : d.getDate() + '/' + (d.getMonth() + 1);
        const kind = (r.video ? '📹 ' : '') + (r.type === 'out' ? '↗ ' + L('Gọi đi', 'Outgoing') : r.type === 'in' ? '↙ ' + L('Gọi đến', 'Incoming') : L('Cuộc gọi nhỡ', 'Missed'));
        list.appendChild(tap(h('div.row' + (r.type === 'missed' ? '.missed' : ''), c ? avatar(c, 40) : avatar({ emoji: em ? em.e : '👤' }, 40),
          h('div.row-main', h('div.row-title', name), h('div.row-sub', kind)), h('span.row-when', when)), () => Call.dial(r.num, { video: r.video })));
      });
      if (!S.recents.length) list.appendChild(h('div.empty', L('Chưa có cuộc gọi nào', 'No recent calls')));
      body.append(h('div.scroll', list));
    }
    function renderContacts() {
      const add = tap(h('button.nav-btn.plus', '+'), () => contactForm({}));
      body.append(navBar({ title: L('Danh bạ', 'Contacts'), large: true, right: add }));
      const list = h('div.list');
      const me = h('div.row.me-card', avatar({ emoji: '🧒', color: '#ffd166' }, 56), h('div.row-main', h('div.row-title', L('Bé Yêu', 'Little Me')), h('div.row-sub', L('Thẻ của tôi', 'My Card'))));
      list.appendChild(me);
      [...contacts()].sort((a, b) => tx(a.name).localeCompare(tx(b.name), S.lang)).forEach((c) => list.appendChild(contactRow(c)));
      body.append(h('div.scroll', list));
    }

    function contactDetail(c) {
      body.innerHTML = '';
      Phone.setBack(render);
      const edit = tap(h('button.nav-btn', L('Sửa', 'Edit')), () => contactForm(c));
      body.append(navBar({ back: render, backLabel: L('Danh bạ', 'Contacts'), right: edit }));
      const act = (ic, lb, fn) => tap(h('button.cd-act', h('span', ic), h('small', lb)), () => { Snd.click(); fn(); });
      body.append(h('div.scroll',
        h('div.cd-head', avatar(c, 110), h('div.cd-name', tx(c.name))),
        h('div.cd-acts',
          act('💬', L('nhắn tin', 'message'), () => Phone.openApp('messages', { cid: c.id })),
          act('📞', L('gọi', 'call'), () => Call.dial(c.num)),
          act('📹', 'video', () => Call.dial(c.num, { video: true })),
          act(c.fav ? '★' : '☆', L('yêu thích', 'favorite'), () => { const cc = editContacts().find((x) => x.id === c.id); cc.fav = !cc.fav; save(); contactDetail(cc); })),
        h('div.group', tap(h('div.grow', h('small', L('di động', 'mobile')), h('div.blue', c.num)), () => Call.dial(c.num))),
        h('div.group', tap(h('div.grow.red', L('Xoá liên hệ', 'Delete Contact')), () => confirmSheet(L('Xoá ', 'Delete ') + tx(c.name) + '?', null, L('Xoá', 'Delete'), () => {
          S.contacts = editContacts().filter((x) => x.id !== c.id); save(); tab = 'contacts'; render();
        })))));
    }

    function contactForm(c) {
      body.innerHTML = '';
      const isNew = !c.id;
      let emoji = c.emoji || '🙂', color = c.color || rand(CONTACT_COLORS);
      const nameF = makeField({ placeholder: L('Tên', 'Name'), value: c.name ? tx(c.name) : '', autoCap: true, enterLabel: L('tiếp', 'next'), onEnter: () => numF.focus() });
      const numF = makeField({ placeholder: L('Số điện thoại', 'Phone number'), value: c.num || '', numeric: true, enterLabel: L('xong', 'done'), onEnter: () => KB.hide() });
      numF.el.addEventListener('click', () => { KB.layer = '123'; KB.render(); });
      const done = tap(h('button.nav-btn.bold', L('Xong', 'Done')), () => {
        const name = nameF.value.trim(), n = numF.value.trim();
        if (!name && !n) return;
        const list = editContacts();
        if (isNew) list.push({ id: 'c' + Date.now(), name: name || n, num: n, emoji, color, pitch: 0.8 + Math.random() * 0.8 });
        else Object.assign(list.find((x) => x.id === c.id), { name: name || n, num: n, emoji, color });
        save(); KB.hide(); tab = 'contacts'; render();
      });
      const cancel = () => { KB.hide(); isNew ? render() : contactDetail(c); };
      Phone.setBack(cancel);
      body.append(navBar({ title: isNew ? L('Liên hệ mới', 'New Contact') : '', back: cancel, backLabel: L('Huỷ', 'Cancel'), right: done }));
      const av = h('div.cf-av');
      const paintAv = () => { av.innerHTML = ''; av.appendChild(avatar({ emoji, color }, 100)); };
      paintAv();
      const pick = h('div.cf-pick');
      CONTACT_EMOJIS.forEach((e) => pick.appendChild(tap(h('button', e), () => { Snd.click(); emoji = e; color = rand(CONTACT_COLORS); paintAv(); })));
      body.append(h('div.scroll', av, pick, h('div.group.form', nameF.el, numF.el)));
    }

    render();
    return () => {};
  },
});

// SVG ống nghe dùng chung
function glyph(name) {
  const paths = {
    phone: '<path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.57a1 1 0 01-.25 1z"/>',
  };
  return h('span.glyph', { html: `<svg viewBox="0 0 24 24" fill="currentColor">${paths[name]}</svg>` });
}

// ── cuộc gọi ──
const Call = {
  timers: [], stopRing: null, stream: null, started: 0, contact: null, video: false, dir: 'out', connected: false,
  el: () => $('#call'),
  clear() {
    this.timers.forEach(clearTimeout); this.timers = [];
    if (this.stopRing) { this.stopRing(); this.stopRing = null; }
    clearInterval(this.tick);
    Voice.stop();
    if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
  },
  later(fn, ms) { this.timers.push(setTimeout(fn, ms)); },

  dial(num, { video = false } = {}) {
    num = String(num);
    const c = findByNum(num);
    const em = EMERGENCY[digits(num)];
    addRecent({ num, type: 'out', video });
    this.show({ c, num, em, video, dir: 'out' });
  },

  incoming(c, { video = false } = {}) {
    if (this.el().dataset.active) return;
    this.show({ c, num: c.num, video, dir: 'in' });
  },

  show({ c, num, em, video, dir }) {
    this.clear();
    if (typeof Player !== 'undefined') Player.pause();
    KB.hide();
    this.contact = c; this.video = video; this.dir = dir; this.connected = false; this.num = num;
    const el = this.el();
    el.innerHTML = '';
    el.className = 'layer call' + (video ? ' video' : '');
    el.dataset.active = '1';
    $('#status').classList.add('light');
    const who = c || { emoji: em ? em.e : '👤', color: em ? '#e84118' : '#8e9aa6', name: em ? L(em.vi, em.en) : fmtNum(num) };
    const name = c ? tx(c.name) : em ? L(em.vi, em.en) + ' ' + num : fmtNum(num);

    // nền video: con vật / người hoạt hình to giữa màn
    if (video) {
      el.appendChild(h('div.vc-remote', { style: { background: `radial-gradient(circle at 50% 40%, ${who.color}, #111 90%)` } }, h('div.vc-face', who.emoji)));
      const self = h('div.vc-self', h('div.vc-self-ph', '🙂'));
      el.appendChild(self);
      this.startCamera(self);
    }
    const status = h('div.call-status', dir === 'in' ? (video ? L('Cuộc gọi video đến…', 'Incoming video call…') : L('Cuộc gọi đến…', 'Incoming call…')) : L('Đang gọi…', 'Calling…'));
    this.statusEl = status;
    const av = avatar(who, video ? 70 : 120);
    av.classList.add('call-av');
    this.avEl = av;
    el.appendChild(h('div.call-top', av, h('div.call-name', name), status));

    if (dir === 'in') this.renderIncoming();
    else this.renderControls();

    el.classList.add('show');
    if (dir === 'in') {
      this.stopRing = Snd.loop(() => [76, 79, 84, 79, 76, 72, 76, 79].forEach((m, i) => Snd.note(m, 0.18, i * 0.16, 'sine', 0.16)), 2200);
      this.later(() => { if (!this.connected) { addRecent({ num, type: 'missed', video }); this.hangup(true); Banner.show({ icon: '📞', app: L('Điện thoại', 'Phone'), title: name, text: L('Cuộc gọi nhỡ', 'Missed call'), onTap: () => Call.dial(num) }); } }, 20000);
      return;
    }
    // gọi đi: chuông chờ rồi bắt máy
    this.stopRing = Snd.loop(() => { Snd.tone(440, 1.4, { vol: 0.05, attack: 0.05 }); Snd.tone(480, 1.4, { vol: 0.05, attack: 0.05 }); }, 3500);
    if (em) {
      this.later(() => this.speakOnly(L(`Đây là số khẩn cấp của ${em.vi}. Chỉ gọi số này khi thật sự cần giúp đỡ nhé! Đây là điện thoại đồ chơi nên không gọi thật đâu.`,
        `This is the emergency number for the ${em.en}. Only call it when you really need help! This is a toy phone, so it does not really call.`)), 2500);
    } else if (!c) {
      this.later(() => this.speakOnly(L('Thuê bao quý khách vừa gọi tạm thời không liên lạc được. Xin vui lòng gọi lại sau.', 'The number you have dialed is not available. Please try again later.'), 0.9), 4000);
    } else {
      this.later(() => this.connect(), 2800 + Math.random() * 3000);
    }
  },

  renderIncoming() {
    const el = this.el();
    const decline = tap(h('button.cbtn.red', glyph('phone')), () => { addRecent({ num: this.num, type: 'missed', video: this.video }); this.hangup(); });
    const accept = tap(h('button.cbtn.green', this.video ? '📹' : glyph('phone')), () => { addRecent({ num: this.num, type: 'in', video: this.video }); this.connect(); });
    this.incomingEl = h('div.call-in', h('div', decline, h('small', L('Từ chối', 'Decline'))), h('div', accept, h('small', L('Trả lời', 'Accept'))));
    el.appendChild(this.incomingEl);
  },

  renderControls() {
    const el = this.el();
    if (this.incomingEl) { this.incomingEl.remove(); this.incomingEl = null; }
    const pad = h('div.call-pad.hidden');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].forEach((k) => {
      const b = h('button.kp-key.dark', h('b', k));
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); Snd.dtmf(k); });
      pad.appendChild(b);
    });
    const toggle = (ic, lb, fn) => {
      const b = h('button.cc-btn', h('span', ic), h('small', lb));
      tap(b, () => { Snd.click(); b.classList.toggle('on'); if (fn) fn(b.classList.contains('on')); });
      return b;
    };
    const press = (ic, lb, fn) => tap(h('button.cc-btn', h('span', ic), h('small', lb)), (e) => { Snd.click(); const b = e.currentTarget; b.classList.add('on'); setTimeout(() => b.classList.remove('on'), 250); fn(); });
    const grid = this.video
      ? h('div.call-grid.vc',
        toggle('🔄', L('lật', 'flip'), () => this.flipCamera()),
        toggle('🎤', L('tắt tiếng', 'mute'), (on) => this.mute(on)),
        toggle('📷', L('tắt cam', 'camera'), (on) => $('.vc-self', el) && $('.vc-self', el).classList.toggle('off', on)),
        toggle('✨', L('hiệu ứng', 'effects'), (on) => { const f = $('.vc-face', el); if (f) f.classList.toggle('fx', on); }))
      : h('div.call-grid',
        toggle('🎤', L('tắt tiếng', 'mute'), (on) => this.mute(on)),
        toggle('🔢', L('bàn phím', 'keypad'), (on) => { pad.classList.toggle('hidden', !on); grid.classList.toggle('hidden', on); hide.classList.toggle('hidden', !on); }),
        toggle('🔊', L('loa', 'speaker'), (on) => this.speaker(on)),
        press('😘', L('hôn gió', 'kiss'), () => this.kiss()),
        toggle('📹', 'video', () => { this.switchToVideo(); }),
        press('🎵', L('hát', 'sing'), () => this.sing()));
    const hide = tap(h('button.call-hidepad.hidden', L('Ẩn', 'Hide')), () => { pad.classList.add('hidden'); grid.classList.remove('hidden'); hide.classList.add('hidden'); $$('.cc-btn', grid)[1].classList.remove('on'); });
    const end = tap(h('button.cbtn.red', glyph('phone')), () => this.hangup());
    el.append(pad, grid, h('div.call-end', h('span'), end, hide));
  },

  switchToVideo() {
    const { contact, num } = this;
    if (!contact) return;
    const wasConnected = this.connected;
    this.show({ c: contact, num, video: true, dir: 'out' });
    if (wasConnected) { this.clear(); this.connect(); }
  },

  connect() {
    if (this.connected) return;
    if (this.stopRing) { this.stopRing(); this.stopRing = null; }
    this.timers.forEach(clearTimeout); this.timers = [];
    this.connected = true;
    if (this.dir === 'in') this.renderControls();
    this.started = Date.now();
    const upd = () => { const s = Math.floor((Date.now() - this.started) / 1000); this.statusEl.textContent = pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
    upd(); this.tick = setInterval(upd, 1000);
    const c = this.contact;
    const me = tx(c.me) || L('mình', 'me');
    const fill = (s) => s.replace(/\{me\}/g, me);
    const talk = (text, next) => {
      this.avEl.classList.add('speaking');
      const f = $('.vc-face', this.el()); if (f) f.classList.add('talk');
      Voice.say(fill(text), { pitch: c.pitch || 1, rate: c.rate || 1, force: true, onend: () => {
        if (!this.connected) return;
        this.avEl.classList.remove('speaking'); if (f) f.classList.remove('talk');
        if (next) next();
      } });
    };
    const lines = [...CALL_TALK[S.lang]].sort(() => Math.random() - 0.5);
    let i = 0;
    const loop = () => {
      if (Date.now() - this.started > 150000 || i >= lines.length) { talk(CALL_BYE[S.lang], () => this.later(() => this.hangup(), 800)); return; }
      this.later(() => talk(lines[i++], loop), 4500 + Math.random() * 3000);
    };
    this.talk = talk; this.loop = loop; this.fill = fill;
    const greet = c.greet ? (c.greet[S.lang] || c.greet.vi) : [L('A lô, ai đấy ạ? À, chào bạn nhỏ!', 'Hello? Oh, hi there little one!')];
    this.later(() => talk(rand(greet), loop), 400);
  },

  // người bên kia phản ứng ngay với nút bé bấm, rồi nói chuyện tiếp
  react(text) {
    if (!this.connected || !this.talk || !this.contact) return;
    this.timers.forEach(clearTimeout); this.timers = [];
    Voice.stop();
    this.later(() => this.talk(text, this.loop), 250);
  },
  mute(on) {
    this.muted = on;
    if (on) { this.timers.forEach(clearTimeout); this.timers = []; Voice.stop(); this.later(() => this.react(L('A lô? A lô? Con có nghe {me} nói không?', 'Hello? Hello? Can you hear me?')), 2500); }
    else this.react(L('À, nghe rồi! Tiếng con rõ lắm!', 'Oh, now I can hear you!'));
  },
  speaker(on) {
    if (on) { this.volBefore = S.volume; S.volume = 1; } else if (this.volBefore != null) { S.volume = this.volBefore; this.volBefore = null; }
    if (Snd.out) Snd.out.gain.value = S.volume;
  },
  floaters(chars) {
    const el = this.el();
    for (let i = 0; i < 8; i++) {
      const f = h('div.call-float', rand(chars));
      f.style.left = 10 + Math.random() * 80 + '%';
      f.style.animationDelay = i * 0.12 + 's';
      el.appendChild(f); setTimeout(() => f.remove(), 2600);
    }
  },
  kiss() {
    this.floaters(['❤️', '💖', '😘', '💕']);
    Snd.tone(900, 0.15, { vol: 0.1, slide: 1.6 });
    this.react(rand(L(['Moa! {me} cũng thơm con một cái thật kêu!', 'Ôi, cảm ơn con! {me} thương con nhiều!'], ['Mwah! A big kiss back to you!', 'Aww, thank you! Love you!'])));
  },
  sing() {
    this.floaters(['🎵', '🎶', '⭐']);
    if (!this.connected) return;
    this.timers.forEach(clearTimeout); this.timers = [];
    Voice.stop();
    // người bên kia hát một đoạn rồi khen
    const n = parseSong('C4 C4 G4 G4 A4 A4 G4- F4 F4 E4 E4 D4 D4 C4-');
    let t = 0;
    n.forEach((x) => { Snd.note(x.midi, x.beats * 0.3, t, 'sine', 0.14); t += x.beats * 0.32; });
    this.avEl.classList.add('speaking');
    this.later(() => this.react(L('Hay không con? Giờ con hát cho {me} nghe đi!', 'Did you like it? Now you sing for me!')), t * 1000 + 300);
  },

  // không có người nghe máy: chỉ phát một câu rồi cúp
  speakOnly(text, rate = 1) {
    if (this.stopRing) { this.stopRing(); this.stopRing = null; }
    this.connected = true;
    this.statusEl.textContent = '…';
    Voice.say(text, { force: true, rate, pitch: 1, onend: () => this.later(() => this.hangup(), 600) });
  },

  async startCamera(box) {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return;
      this.facing = this.facing || 'user';
      const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: this.facing }, audio: false });
      if (!this.el().dataset.active) { s.getTracks().forEach((t) => t.stop()); return; }
      this.stream = s;
      const v = h('video', { autoplay: true, playsinline: true, muted: true });
      v.muted = true; v.srcObject = s;
      box.innerHTML = ''; box.appendChild(v);
      v.classList.toggle('mirror', this.facing === 'user');
      v.play().catch(() => {});
    } catch (e) { /* không có quyền camera: giữ mặt cười */ }
  },
  flipCamera() {
    const box = $('.vc-self', this.el()); if (!box) return;
    if (this.stream) { this.stream.getTracks().forEach((t) => t.stop()); this.stream = null; }
    this.facing = this.facing === 'user' ? 'environment' : 'user';
    this.startCamera(box);
  },

  hangup(silent) {
    const el = this.el();
    this.clear();
    this.speaker(false); this.talk = null; this.muted = false;
    this.connected = false;
    if (!silent) Snd.endCall();
    if (this.statusEl) this.statusEl.textContent = L('Cuộc gọi kết thúc', 'Call ended');
    el.classList.add('ending');
    setTimeout(() => {
      el.className = 'layer hidden'; el.innerHTML = ''; delete el.dataset.active;
      $('#status').classList.toggle('light', Phone.current ? !!APPS[Phone.current].dark : true);
      if (Phone.current === 'phone') Phone.openApp('phone', { tab: 'recent' });
    }, silent ? 50 : 900);
  },
};

// ── thỉnh thoảng có người gọi đến / nhắn tin ──
const Surprise = {
  next: 0,
  schedule() { this.next = Date.now() + (150 + Math.random() * 240) * 1000; },
  check() {
    if (!S.surprise || S.plane || !this.next || Date.now() < this.next) return;
    if ($('#call').dataset.active || KB.field || Phone.state === 'lock' || ['camera', 'draw', 'piano'].includes(Phone.current)) return;
    this.schedule();
    const pool = contacts().filter((c) => c.greet);
    const c = rand(pool.length ? pool : contacts());
    if (Math.random() < 0.55) Call.incoming(c, { video: Math.random() < 0.3 });
    else if (typeof Chat !== 'undefined') Chat.receive(c.id, rand(REPLY_ANY[S.lang]).replace(/\{Me\}/g, tx(c.me)));
  },
};
