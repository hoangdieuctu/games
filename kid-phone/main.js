// ── Màn khoá, màn hình chính, thanh trạng thái, trung tâm điều khiển, cử chỉ ──
'use strict';

const DOCK = ['phone', 'browser', 'messages', 'music'];
const PAGE1 = ['vcall', 'calendar', 'photos', 'camera', 'weather', 'clock', 'notes', 'calc', 'draw', 'piano', 'torch', 'settings'];

// ── khung máy: trên điện thoại thật thì phủ kín, trên iPad / máy tính thì hiện khung iPhone ──
function fit() {
  const W = window.innerWidth, H = window.innerHeight;
  const full = W < 600 && H > W * 1.25;
  document.body.classList.toggle('full', full);
  const dev = $('#device');
  if (full) { dev.style.transform = ''; dev.style.width = W + 'px'; dev.style.height = H + 'px'; }
  else {
    dev.style.width = ''; dev.style.height = '';
    const s = Math.min((H - 24) / 872, (W - 24) / 418, 1.6);
    dev.style.transform = `scale(${s})`;
  }
  if (KB.field) $('#screen').style.setProperty('--kbh', $('#kb').offsetHeight + 'px');
}
window.addEventListener('resize', fit);

// ── thanh trạng thái ──
const Status = {
  batt: 0.86,
  paint() {
    $('#st-time').textContent = fmtTime();
    $('#st-plane').classList.toggle('hidden', !S.plane);
    $('#st-bars').classList.toggle('hidden', S.plane);
    $('#st-wifi').classList.toggle('hidden', !S.wifi || S.plane);
    $('#st-batt-lvl').style.width = Math.round(Status.batt * 100) + '%';
    $('#st-batt-lvl').classList.toggle('low', Status.batt < 0.2);
    $('#lock-time').textContent = fmtTime();
    $('#lock-date').textContent = fmtDate();
    $('#lock-hint').textContent = L('Vuốt lên để mở', 'Swipe up to open');
    $('[data-t="search"]').textContent = L('Tìm kiếm', 'Search');
  },
};
if (navigator.getBattery) navigator.getBattery().then((b) => { const u = () => { Status.batt = b.level; Status.paint(); }; b.addEventListener('levelchange', u); u(); }).catch(() => {});

// ── màn hình chính ──
const Home = {
  cur: 0, n: 2,
  icon(id) {
    const a = APPS[id];
    let inner;
    if (a.glyph === 'phone') inner = glyph('phone');
    else if (id === 'messages') inner = h('span.glyph', { html: '<svg viewBox="0 0 24 24" fill="#fff"><path d="M12 3C6.5 3 2 6.7 2 11.2c0 2.6 1.5 4.9 3.8 6.4L5 21l4-2.2c1 .3 2 .4 3 .4 5.5 0 10-3.7 10-8.2S17.5 3 12 3z"/></svg>' });
    else inner = h('span.ic-emoji', a.icon);
    const el = h('div.icon', { 'data-app': id }, h('div.ic-img', { style: { background: a.bg } }, inner, h('i.badge.hidden')), h('div.ic-name', tx(a.name)));
    tap(el, () => { if (Home.dragged) return; Phone.openApp(id, null, el.firstChild); });
    return el;
  },
  build() {
    const track = $('#home-track'); track.innerHTML = '';
    // trang 1: tiện ích đồng hồ + thời tiết, rồi các ứng dụng
    const p1 = h('div.home-page');
    const clockW = tap(h('div.widget.w-clock', h('div.wc-face', h('i.wc-h'), h('i.wc-m'), h('i.wc-s'), h('i.wc-dot')), h('div.w-label', L('Đồng hồ', 'Clock'))), () => Phone.openApp('clock'));
    const city = CITIES[S.city % CITIES.length];
    const weatherW = tap(h('div.widget.w-weather', h('b', L(city.vi, city.en)), h('div.ww-t', city.base + '°'), h('div.ww-e', '⛅'), h('small', L('Có mây', 'Partly cloudy')), h('div.w-label', L('Thời tiết', 'Weather'))), () => Phone.openApp('weather'));
    p1.append(clockW, weatherW, ...PAGE1.map((id) => this.icon(id)));
    // trang 2: ảnh mới nhất, lịch, ghi chú
    const p2 = h('div.home-page');
    const ph = Photos.load()[0];
    const now = new Date();
    p2.append(
      tap(h('div.widget.w-photo', { style: { backgroundImage: ph ? `url(${ph.src})` : '' } }, h('div.w-label', L('Ảnh', 'Photos'))), () => Phone.openApp('photos')),
      tap(h('div.widget.w-cal', h('small', DAYS()[now.getDay()].toUpperCase()), h('b', now.getDate()), h('span', tx(VN_HOLIDAYS[now.getDate() + '-' + (now.getMonth() + 1)]) || L('Không có sự kiện', 'No events')), h('div.w-label', L('Lịch', 'Calendar'))), () => Phone.openApp('calendar')),
      tap(h('div.widget.w-note', h('small', '📝 ' + L('Ghi chú', 'Notes')), h('p', ((S.notes && S.notes[0] && S.notes[0].t) || L('Việc cần làm 🌟\n- Đánh răng 🪥', 'To do 🌟\n- Brush teeth 🪥')).slice(0, 80)), h('div.w-label', L('Ghi chú', 'Notes'))), () => Phone.openApp('notes')),
      tap(h('div.widget.w-song', h('span', '🎵'), h('b', L('Ngôi Sao Lấp Lánh', 'Twinkle Twinkle')), h('small', L('Nhạc thiếu nhi', 'Kids music')), h('div.w-label', L('Nhạc', 'Music'))), () => Phone.openApp('music')));
    track.append(p1, p2);
    const dots = $('#home-dots'); dots.innerHTML = '';
    for (let i = 0; i < this.n; i++) dots.appendChild(h('i'));
    const dock = $('#dock'); dock.innerHTML = '';
    DOCK.forEach((id) => dock.appendChild(this.icon(id)));
    this.page(this.cur, true);
    this.badges();
    this.tickWidget();
  },
  tickWidget() {
    const d = new Date(), m = d.getMinutes() + d.getSeconds() / 60, hr = (d.getHours() % 12) + m / 60;
    const set = (sel, deg) => { const e = $(sel); if (e) e.style.transform = `rotate(${deg}deg)`; };
    set('.wc-h', hr * 30); set('.wc-m', m * 6); set('.wc-s', d.getSeconds() * 6);
  },
  page(i, instant) {
    this.cur = clamp(i, 0, this.n - 1);
    const t = $('#home-track');
    t.style.transition = instant ? 'none' : '';
    t.style.transform = `translateX(${-this.cur * 100}%)`;
    $$('#home-dots i').forEach((d, j) => d.classList.toggle('on', j === this.cur));
  },
  badges() {
    const set = (id, n) => { const b = $(`.icon[data-app="${id}"] .badge`); if (b) { b.textContent = n; b.classList.toggle('hidden', !n); } };
    set('messages', typeof Chat !== 'undefined' ? Chat.unread() : 0);
    set('phone', S.recents.filter((r) => r.type === 'missed' && r.at > (S.seenCalls || 0)).length);
  },
  dragged: false,
};
// vuốt ngang để chuyển trang
(function homeSwipe() {
  const pages = $('#home-pages');
  let sx = null, sy = 0, dx = 0, horiz = null;
  pages.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; dx = 0; horiz = null; Home.dragged = false; });
  window.addEventListener('pointermove', (e) => {
    if (sx == null) return;
    dx = e.clientX - sx;
    if (horiz == null && (Math.abs(dx) > 8 || Math.abs(e.clientY - sy) > 8)) horiz = Math.abs(dx) > Math.abs(e.clientY - sy);
    if (!horiz) return;
    Home.dragged = true;
    const w = pages.offsetWidth, sc = w / pages.getBoundingClientRect().width;
    const t = $('#home-track'); t.style.transition = 'none';
    t.style.transform = `translateX(${-Home.cur * w + dx * sc}px)`;
  });
  window.addEventListener('pointerup', () => {
    if (sx == null) return;
    sx = null;
    if (horiz) { Home.page(Home.cur + (dx < -50 ? 1 : dx > 50 ? -1 : 0)); setTimeout(() => { Home.dragged = false; }, 50); }
  });
})();

tap($('#home-search'), () => Phone.openApp('browser', { focus: true }));

// mở ứng dụng Điện thoại thì coi như đã xem cuộc gọi nhỡ
const _open = Phone.openApp.bind(Phone);
Phone.openApp = function (id, arg, fromEl) {
  if (id === 'phone') { S.seenCalls = Date.now(); save(); }
  _open(id, arg, fromEl);
  Home.badges();
  try { localStorage.setItem('kidphone.last', id); } catch (e) { /* */ }
};

// ── màn khoá ──
const Lock = {
  show() {
    Phone.closeApp(true);
    Phone.state = 'lock';
    KB.hide(); CC.close();
    $('#home').classList.add('hidden');
    const el = $('#lock');
    el.classList.remove('hidden', 'gone'); el.style.transform = '';
    $('#status').classList.add('light');
    this.notes();
    Snd.lock();
  },
  notes() {
    const box = $('#lock-notes'); box.innerHTML = '';
    const missed = S.recents.filter((r) => r.type === 'missed' && r.at > (S.seenCalls || 0));
    if (missed.length) { const c = findByNum(missed[0].num); box.appendChild(h('div.lk-note', h('span', '📞'), h('div', h('b', L('Cuộc gọi nhỡ', 'Missed call')), h('small', c ? tx(c.name) : missed[0].num)))); }
    const un = typeof Chat !== 'undefined' ? Chat.unread() : 0;
    if (un) box.appendChild(h('div.lk-note', h('span', '💬'), h('div', h('b', L('Tin nhắn', 'Messages')), h('small', un + ' ' + L('tin nhắn mới', 'new messages')))));
  },
  unlock(then) {
    if (Phone.state !== 'lock') return;
    const el = $('#lock');
    el.classList.add('gone');
    Snd.unlock();
    Phone.state = 'home';
    $('#home').classList.remove('hidden', 'behind');
    $('#home').classList.add('enter');
    setTimeout(() => $('#home').classList.remove('enter'), 400);
    $('#status').classList.add('light');
    setTimeout(() => { el.classList.add('hidden'); el.style.transform = ''; }, 350);
    if (then) setTimeout(then, 120);
  },
};
(function lockGesture() {
  const el = $('#lock');
  let sy = null, dy = 0, t0 = 0;
  el.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; sy = e.clientY; dy = 0; t0 = Date.now(); el.style.transition = 'none'; });
  window.addEventListener('pointermove', (e) => {
    if (sy == null) return;
    const sc = $('#screen').offsetHeight / $('#screen').getBoundingClientRect().height;
    dy = Math.min(0, (e.clientY - sy) * sc);
    el.style.transform = `translateY(${dy}px)`;
  });
  window.addEventListener('pointerup', () => {
    if (sy == null) return;
    sy = null; el.style.transition = '';
    const fast = dy < -40 && Date.now() - t0 < 300;
    if (dy < -110 || fast) Lock.unlock();
    else {
      el.style.transform = '';
      if (Math.abs(dy) < 6) { const hint = $('#lock-hint'); hint.classList.remove('nudge'); void hint.offsetWidth; hint.classList.add('nudge'); el.classList.add('peek'); setTimeout(() => el.classList.remove('peek'), 450); }
    }
  });
  $$('.lock-round').forEach((b) => tap(b, () => { Snd.click(); const id = b.dataset.lock; Lock.unlock(() => Phone.openApp(id)); }));
})();

// ── thanh home (dưới đáy): chạm hoặc vuốt lên để về màn hình chính ──
(function homeBar() {
  const bar = $('#homebar');
  let sy = null;
  bar.addEventListener('pointerdown', (e) => { sy = e.clientY; e.preventDefault(); });
  bar.addEventListener('pointerup', () => {
    if (sy == null) return; sy = null;
    if (KB.field) { KB.hide(); return; }
    if (Phone.state === 'lock') Lock.unlock();
    else Phone.goHome();
  });
  // vuốt từ mép trái sang phải để quay lại trong ứng dụng
  const app = $('#app');
  let ex = null, ey = 0;
  app.addEventListener('pointerdown', (e) => {
    const r = app.getBoundingClientRect();
    if (e.clientX - r.left < r.width * 0.06) { ex = e.clientX; ey = e.clientY; } else ex = null;
  });
  app.addEventListener('pointerup', (e) => {
    if (ex == null) return;
    const dx = e.clientX - ex, dy = Math.abs(e.clientY - ey); ex = null;
    if (dx > 60 && dy < 60 && Phone.back) { Snd.click(); KB.hide(); Phone.back(); }
  });
})();

// ── trung tâm điều khiển: kéo thanh trạng thái xuống ──
const CC = {
  open() {
    if (Phone.state === 'lock' || $('#call').dataset.active) return;
    KB.hide();
    const el = $('#cc'); el.innerHTML = '';
    const tile = (ic, lb, on, fn, cls = '') => tap(h('button.cc-tile' + (on ? '.on' : '') + cls, h('span', ic), h('small', lb)), (e) => { Snd.click(); fn(e.currentTarget); });
    const tog = (key, ic, lb, cls) => tile(ic, lb, S[key], (b) => { S[key] = !S[key]; save(); b.classList.toggle('on', S[key]); Status.paint(); }, cls);
    const vslider = (key, ic, min, fn) => {
      const wrap = h('div.cc-vs', h('i.cc-vs-fill'), h('span', ic));
      const paint = () => { wrap.firstChild.style.height = ((S[key] - min) / (1 - min)) * 100 + '%'; };
      const set = (e) => { const r = wrap.getBoundingClientRect(); S[key] = clamp(min + (1 - (e.clientY - r.top) / r.height) * (1 - min), min, 1); paint(); if (fn) fn(); save(); };
      wrap.addEventListener('pointerdown', (e) => { e.stopPropagation(); wrap.setPointerCapture(e.pointerId); set(e); wrap.onpointermove = set; });
      wrap.addEventListener('pointerup', () => { wrap.onpointermove = null; });
      paint(); return wrap;
    };
    const fsOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
    el.append(h('div.cc-grid',
      h('div.cc-box.net', tog('plane', '✈️', L('Máy bay', 'Airplane'), '.orange'), tog('wifi', '📶', 'Wi-Fi'), tog('bt', '🅱', 'Bluetooth'), tile('📡', L('Di động', 'Cellular'), !S.plane, () => {}, '.green')),
      h('div.cc-box.music', h('small', L('Không phát', 'Not Playing')), h('div.cc-mctl', h('span', '⏮'), tap(h('span', '▶'), () => { CC.close(); Phone.openApp('music'); }), h('span', '⏭'))),
      tile('🔒', L('Khoá máy', 'Lock'), false, () => { CC.close(); Lock.show(); }),
      tile('🌙', L('Tập trung', 'Focus'), false, (b) => b.classList.toggle('on')),
      vslider('bright', '☀️', 0.35, applyBright),
      vslider('volume', '🔊', 0, () => { if (Snd.out) Snd.out.gain.value = S.volume; }),
      tile('🔦', L('Đèn pin', 'Torch'), false, () => { CC.close(); Phone.openApp('torch'); }),
      tile('⏱', L('Hẹn giờ', 'Timer'), false, () => { CC.close(); Phone.openApp('clock'); }),
      tile('🧮', L('Máy tính', 'Calc'), false, () => { CC.close(); Phone.openApp('calc'); }),
      tile('📷', L('Máy ảnh', 'Camera'), false, () => { CC.close(); Phone.openApp('camera'); }),
      fsOk && tile('⛶', L('Toàn màn hình', 'Fullscreen'), false, () => { CC.close(); toggleFullscreen(); })));
    el.classList.remove('hidden');
    requestAnimationFrame(() => el.classList.add('show'));
  },
  close() { const el = $('#cc'); if (el.classList.contains('hidden')) return; el.classList.remove('show'); setTimeout(() => el.classList.add('hidden'), 250); },
};
(function ccGesture() {
  const st = $('#status');
  let sy = null;
  st.addEventListener('pointerdown', (e) => { sy = e.clientY; });
  window.addEventListener('pointerup', (e) => { if (sy == null) return; const d = e.clientY - sy; sy = null; if (d > 30) CC.open(); });
  $('#cc').addEventListener('click', (e) => { if (e.target.id === 'cc') CC.close(); });
  let cy = null;
  $('#cc').addEventListener('pointerdown', (e) => { if (!e.target.closest('.cc-vs')) cy = e.clientY; });
  $('#cc').addEventListener('pointerup', (e) => { if (cy != null && e.clientY - cy < -40) CC.close(); cy = null; });
})();

// chạm vào vùng nội dung thì cất bàn phím (như kéo danh sách trên máy thật)
$('#app').addEventListener('pointerdown', (e) => {
  if (KB.field && e.target.closest('.chat-msgs, .scroll, .br-page') && !e.target.closest('.field')) KB.hide();
});

// ── chặn phóng to / menu giữ / kéo trang ──
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('touchmove', (e) => { if (!e.target.closest('.scroll, .chat-msgs, .br-page, .br-sugg, .field.multi, .wx, .wx-hours, .kb-emoji, .sw-laps')) e.preventDefault(); }, { passive: false });

// ── nhịp đồng hồ ──
let lastMin = -1;
setInterval(() => {
  Home.tickWidget();
  const d = new Date();
  if (d.getMinutes() !== lastMin) {
    lastMin = d.getMinutes();
    Status.paint();
    // báo thức
    const a = S.alarms.find((x) => x.on && x.h === d.getHours() && x.m === d.getMinutes());
    if (a && d.getSeconds() < 5 && !$('#call').dataset.active) {
      const stop = Snd.loop(() => [84, 88, 91, 88].forEach((m, i) => Snd.note(m, 0.15, i * 0.15, 'triangle', 0.15)), 1200);
      Sheet.open({ title: '⏰ ' + L('Báo thức', 'Alarm'), msg: pad2(a.h) + ':' + pad2(a.m), buttons: [{ label: L('Tắt', 'Stop'), bold: true, fn: stop }] });
      setTimeout(stop, 60000);
    }
  }
  Surprise.check();
}, 1000);

// ── khởi động ──
document.documentElement.lang = S.lang;
applyWall(); applyBright();
Status.paint();
Home.build();
Lock.notes();
$('#status').classList.add('light');
Surprise.schedule();
fit();
