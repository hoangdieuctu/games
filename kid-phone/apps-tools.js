// ── Đồng hồ, Máy tính, Thời tiết, Lịch, Ghi chú, Gọi video, Đèn pin, Cài đặt ──
'use strict';

registerApp('clock', {
  name: { vi: 'Đồng hồ', en: 'Clock' }, icon: '🕘', bg: '#111', dark: true, glyph: 'clock',
  open(root) {
    let tab = 'clock', raf = 0, swStart = 0, swAcc = 0, swRun = false, laps = [], tmLeft = 0, tmEnd = 0, tmRun = false, tmSet = 60, ringStop = null;
    const body = h('div.app-body'); const tabs = h('div.tabbar.dark');
    root.append(body, tabs);
    function renderTabs() {
      tabs.innerHTML = '';
      [['clock', '🌐', L('Đồng hồ', 'Clock')], ['alarm', '⏰', L('Báo thức', 'Alarm')], ['sw', '⏱', L('Bấm giờ', 'Stopwatch')], ['timer', '⏲', L('Hẹn giờ', 'Timer')]]
        .forEach(([id, ic, lb]) => tabs.appendChild(tap(h('button.tab' + (tab === id ? '.on' : ''), h('span.tab-ic', ic), h('span', lb)), () => { Snd.click(); tab = id; render(); })));
    }
    function render() {
      cancelAnimationFrame(raf); renderTabs(); body.innerHTML = '';
      ({ clock: rClock, alarm: rAlarm, sw: rSw, timer: rTimer })[tab]();
    }
    function rClock() {
      const face = h('div.ck-face');
      for (let i = 1; i <= 12; i++) { const a = i * 30 * Math.PI / 180; face.appendChild(h('span.ck-n', { style: { left: 50 + 40 * Math.sin(a) + '%', top: 50 - 40 * Math.cos(a) + '%' } }, i)); }
      const hh = h('i.ck-h'), mm = h('i.ck-m'), ss = h('i.ck-s');
      face.append(hh, mm, ss, h('i.ck-dot'));
      const dig = h('div.ck-dig'), say = h('div.ck-say');
      body.append(navBar({ title: L('Đồng hồ', 'Clock'), large: true }), h('div.ck-wrap', face, dig, say,
        tap(h('button.know-say', '🔊 ' + L('Mấy giờ rồi?', 'What time is it?')), () => { const d = new Date(); Voice.say(L(`Bây giờ là ${d.getHours()} giờ ${d.getMinutes()} phút`, `It is ${d.getHours() % 12 || 12} ${pad2(d.getMinutes())}`), { force: true }); })));
      const loop = () => {
        const d = new Date(), s = d.getSeconds() + d.getMilliseconds() / 1000, m = d.getMinutes() + s / 60, hr = (d.getHours() % 12) + m / 60;
        hh.style.transform = `rotate(${hr * 30}deg)`; mm.style.transform = `rotate(${m * 6}deg)`; ss.style.transform = `rotate(${s * 6}deg)`;
        dig.textContent = d.getHours() + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
        say.textContent = fmtDate(d);
        raf = requestAnimationFrame(loop);
      };
      loop();
    }
    function rAlarm() {
      body.append(navBar({ title: L('Báo thức', 'Alarm'), large: true, right: tap(h('button.nav-btn.plus.orange', '+'), () => { S.alarms.push({ h: 7, m: 0, on: true }); save(); render(); }) }));
      const list = h('div.list.dark');
      S.alarms.forEach((a, i) => {
        const sw = h('button.switch' + (a.on ? '.on' : ''), h('i'));
        tap(sw, () => { a.on = !a.on; save(); Snd.click(); sw.classList.toggle('on', a.on); row.classList.toggle('off', !a.on); });
        const step = (dh, dm) => tap(h('button.al-step', dh ? (dh > 0 ? '▲' : '▼') : (dm > 0 ? '▲' : '▼')), () => { a.h = (a.h + (dh || 0) + 24) % 24; a.m = (a.m + (dm || 0) + 60) % 60; save(); render(); });
        const row = h('div.al-row' + (a.on ? '' : '.off'),
          h('div.al-time', h('div.al-col', step(1), h('b', pad2(a.h)), step(-1)), h('b', ':'), h('div.al-col', step(0, 5), h('b', pad2(a.m)), step(0, -5))),
          h('div.al-side', sw, tap(h('button.al-del', '🗑'), () => { S.alarms.splice(i, 1); save(); render(); })));
        list.appendChild(row);
      });
      body.append(h('div.scroll', list));
    }
    const fmtSw = (ms) => pad2(Math.floor(ms / 60000)) + ':' + pad2(Math.floor(ms / 1000) % 60) + ',' + pad2(Math.floor(ms / 10) % 100);
    function rSw() {
      const disp = h('div.sw-disp');
      const lapsEl = h('div.list.dark.sw-laps');
      const now = () => swAcc + (swRun ? performance.now() - swStart : 0);
      const left = tap(h('button.sw-btn.gray', swRun ? L('Vòng', 'Lap') : L('Đặt lại', 'Reset')), () => { Snd.click(); if (swRun) laps.unshift(now()); else { swAcc = 0; laps = []; } render(); });
      const right = tap(h('button.sw-btn' + (swRun ? '.red' : '.green'), swRun ? L('Dừng', 'Stop') : L('Bắt đầu', 'Start')), () => {
        Snd.click(); if (swRun) { swAcc += performance.now() - swStart; swRun = false; } else { swStart = performance.now(); swRun = true; } render();
      });
      laps.forEach((l, i) => lapsEl.appendChild(h('div.sw-lap', h('span', L('Vòng ', 'Lap ') + (laps.length - i)), h('span', fmtSw(l)))));
      body.append(h('div.sw', disp, h('div.sw-btns', left, right), h('div.scroll', lapsEl)));
      const loop = () => { disp.textContent = fmtSw(now()); raf = requestAnimationFrame(loop); };
      loop();
    }
    function rTimer() {
      const remain = () => tmRun ? Math.max(0, tmEnd - Date.now()) : tmLeft;
      const disp = h('div.sw-disp.tm');
      const ring = h('div.tm-ring', disp);
      const presets = h('div.tm-presets');
      [[30, '30s'], [60, '1′'], [180, '3′'], [300, '5′'], [600, '10′']].forEach(([s, lb]) => presets.appendChild(tap(h('button' + (s === tmSet ? '.on' : ''), lb), () => { if (tmRun || tmLeft) return; tmSet = s; Snd.click(); render(); })));
      const cancel = tap(h('button.sw-btn.gray', L('Huỷ', 'Cancel')), () => { tmRun = false; tmLeft = 0; if (ringStop) { ringStop(); ringStop = null; } render(); });
      const go = tap(h('button.sw-btn' + (tmRun ? '.orange' : '.green'), tmRun ? L('Tạm dừng', 'Pause') : tmLeft ? L('Tiếp tục', 'Resume') : L('Bắt đầu', 'Start')), () => {
        Snd.click();
        if (tmRun) { tmLeft = remain(); tmRun = false; } else { tmEnd = Date.now() + (tmLeft || tmSet * 1000); tmRun = true; }
        render();
      });
      body.append(h('div.sw', ring, presets, h('div.sw-btns', cancel, go)));
      const loop = () => {
        const r = remain(), total = tmSet * 1000;
        const sec = Math.ceil(r / 1000);
        disp.textContent = (tmRun || tmLeft) ? pad2(Math.floor(sec / 60)) + ':' + pad2(sec % 60) : pad2(Math.floor(tmSet / 60)) + ':' + pad2(tmSet % 60);
        ring.style.setProperty('--p', (tmRun || tmLeft ? r / total : 1) * 360 + 'deg');
        if (tmRun && r <= 0) {
          tmRun = false; tmLeft = 0;
          ringStop = Snd.loop(() => [88, 84, 88, 84].forEach((m, i) => Snd.note(m, 0.12, i * 0.14, 'square', 0.08)), 900);
          Sheet.open({ title: '⏰ ' + L('Hết giờ!', 'Time\'s up!'), buttons: [{ label: L('Dừng', 'Stop'), bold: true, fn: () => { if (ringStop) { ringStop(); ringStop = null; } render(); } }] });
          return;
        }
        raf = requestAnimationFrame(loop);
      };
      loop();
    }
    render();
    return () => { cancelAnimationFrame(raf); if (ringStop) ringStop(); };
  },
});

registerApp('calc', {
  name: { vi: 'Máy tính', en: 'Calculator' }, icon: '🧮', bg: '#1c1c1e', dark: true, glyph: 'calc',
  open(root) {
    let cur = '0', prev = null, op = null, fresh = true;
    const disp = h('div.calc-disp', '0');
    const fmt = (v) => { const n = parseFloat(v); if (!isFinite(n)) return L('Lỗi', 'Error'); const s = String(Math.round(n * 1e9) / 1e9); return s.length > 10 ? n.toExponential(4) : s.replace('.', S.lang === 'vi' ? ',' : '.'); };
    const show = () => { disp.textContent = fmt(cur); disp.style.fontSize = disp.textContent.length > 7 ? '52px' : '80px'; };
    const calc = () => { const a = parseFloat(prev), b = parseFloat(cur); return op === '+' ? a + b : op === '−' ? a - b : op === '×' ? a * b : op === '÷' ? a / b : b; };
    const KEYS = [['AC', 'fn'], ['±', 'fn'], ['%', 'fn'], ['÷', 'op'], ['7'], ['8'], ['9'], ['×', 'op'], ['4'], ['5'], ['6'], ['−', 'op'], ['1'], ['2'], ['3'], ['+', 'op'], ['0', 'zero'], [','], ['=', 'op']];
    const grid = h('div.calc-grid');
    const words = { '+': L('cộng', 'plus'), '−': L('trừ', 'minus'), '×': L('nhân', 'times'), '÷': L('chia', 'divided by'), '=': L('bằng', 'equals') };
    KEYS.forEach(([k, cls]) => {
      const b = h('button.calc-key' + (cls ? '.' + cls : ''), k);
      tap(b, () => {
        Snd.click();
        if (/\d/.test(k)) { cur = fresh || cur === '0' ? k : (cur.length < 9 ? cur + k : cur); fresh = false; if (S.speak) Voice.say(k, { rate: 1.3 }); }
        else if (k === ',') { if (fresh) { cur = '0.'; fresh = false; } else if (!cur.includes('.')) cur += '.'; }
        else if (k === 'AC') { cur = '0'; prev = null; op = null; fresh = true; }
        else if (k === '±') cur = String(-parseFloat(cur));
        else if (k === '%') cur = String(parseFloat(cur) / 100);
        else if (k === '=') { if (op) { cur = String(calc()); op = null; prev = null; fresh = true; if (S.speak) Voice.say(words['='] + ' ' + fmt(cur)); } }
        else { if (op && !fresh) cur = String(calc()); prev = cur; op = k; fresh = true; if (S.speak) Voice.say(words[k]); }
        $$('.calc-key.op', grid).forEach((x) => x.classList.toggle('sel', x.textContent === op && fresh));
        show();
      });
      grid.appendChild(b);
    });
    root.append(h('div.calc', disp, grid));
    show();
  },
});

registerApp('weather', {
  name: { vi: 'Thời tiết', en: 'Weather' }, icon: '⛅', bg: 'linear-gradient(#4aa3ff,#1f6fd8)', dark: true,
  open(root) {
    // thời tiết giả, cố định theo ngày để mở lại vẫn giống
    const seed = (n) => { const x = Math.sin(n * 9301 + 49297) * 233280; return x - Math.floor(x); };
    function render() {
      root.innerHTML = '';
      const city = CITIES[S.city % CITIES.length];
      const day = Math.floor(Date.now() / 86400e3);
      const wOf = (d) => WEATHERS[Math.floor(seed(d * 7 + S.city) * (city.base < 20 ? 3 : 5))];
      const tOf = (d, hr = 13) => Math.round(city.base + (seed(d + S.city * 13) - 0.5) * 6 - Math.abs(hr - 14) / 3);
      const w = wOf(day), hr = new Date().getHours();
      root.style.background = w.bg;
      const hours = h('div.wx-hours');
      for (let i = 0; i < 12; i++) { const hh = (hr + i) % 24; hours.appendChild(h('div', h('small', i ? hh + 'h' : L('Bây giờ', 'Now')), h('span', hh >= 18 || hh < 6 ? (w.e === '☀️' ? '🌙' : w.e) : w.e), h('b', tOf(day, hh) + '°'))); }
      const days = h('div.wx-days');
      for (let i = 0; i < 7; i++) {
        const d = new Date(Date.now() + i * 86400e3), ww = wOf(day + i), hi = tOf(day + i) + 2, lo = tOf(day + i) - 5;
        days.appendChild(h('div.wx-day', h('b', i ? (S.lang === 'en' ? DAYS()[d.getDay()].slice(0, 3) : ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()]) : L('Hôm nay', 'Today')), h('span', ww.e), h('small', lo + '°'), h('i.wx-bar', h('i', { style: { left: (lo - 10) * 3 + '%', right: 100 - (hi - 10) * 3 + '%' } })), h('small', hi + '°')));
      }
      const cities = h('div.wx-cities');
      CITIES.forEach((c, i) => cities.appendChild(tap(h('button' + (i === S.city ? '.on' : ''), L(c.vi, c.en)), () => { S.city = i; save(); Snd.click(); render(); })));
      root.append(h('div.wx',
        h('div.wx-city', '📍 ' + L(city.vi, city.en)),
        h('div.wx-temp', tOf(day, hr) + '°'),
        h('div.wx-big', w.e),
        h('div.wx-desc', L(w.vi, w.en)),
        h('div.wx-hl', 'C:' + (tOf(day) + 2) + '°  T:' + (tOf(day) - 5) + '°'),
        h('div.wx-card', h('small', '🕘 ' + L('DỰ BÁO THEO GIỜ', 'HOURLY FORECAST')), hours),
        h('div.wx-card', h('small', '📅 ' + L('DỰ BÁO 7 NGÀY', '7-DAY FORECAST')), days),
        cities));
      Voice.say(L(`${city.vi}, ${w.vi}, ${tOf(day, hr)} độ`, `${city.en}, ${w.en}, ${tOf(day, hr)} degrees`));
    }
    render();
  },
});

registerApp('calendar', {
  name: { vi: 'Lịch', en: 'Calendar' }, icon: '📅', bg: '#fff', glyph: 'cal',
  open(root) {
    const now = new Date();
    let y = now.getFullYear(), m = now.getMonth(), sel = now.getDate();
    function render() {
      root.innerHTML = '';
      const title = S.lang === 'en' ? MONTHS_EN[m] + ' ' + y : 'Tháng ' + (m + 1) + ', ' + y;
      const nav = h('div.cal-nav', tap(h('button', '‹'), () => { m--; if (m < 0) { m = 11; y--; } sel = 1; Snd.click(); render(); }), h('b', title), tap(h('button', '›'), () => { m++; if (m > 11) { m = 0; y++; } sel = 1; Snd.click(); render(); }));
      const head = h('div.cal-head', ...(S.lang === 'en' ? ['M', 'T', 'W', 'T', 'F', 'S', 'S'] : ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']).map((d) => h('span', d)));
      const grid = h('div.cal-grid');
      const first = (new Date(y, m, 1).getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate();
      for (let i = 0; i < first; i++) grid.appendChild(h('span'));
      for (let d = 1; d <= n; d++) {
        const isToday = d === now.getDate() && m === now.getMonth() && y === now.getFullYear();
        const hol = VN_HOLIDAYS[d + '-' + (m + 1)];
        grid.appendChild(tap(h('span.cal-d' + (isToday ? '.today' : '') + (d === sel ? '.sel' : '') + (hol ? '.hol' : ''), d), () => { sel = d; Snd.click(); render(); }));
      }
      const hol = VN_HOLIDAYS[sel + '-' + (m + 1)];
      const sd = new Date(y, m, sel);
      const info = h('div.cal-info', h('b', fmtDate(sd)), h('div.cal-ev', hol ? tx(hol) : L('Không có sự kiện', 'No events')));
      root.append(navBar({ title: L('Lịch', 'Calendar'), right: tap(h('button.nav-btn', L('Hôm nay', 'Today')), () => { y = now.getFullYear(); m = now.getMonth(); sel = now.getDate(); render(); }) }), h('div.scroll', nav, head, grid, info));
      if (hol) Voice.say(tx(hol).replace(/\p{Extended_Pictographic}/gu, ''));
    }
    render();
  },
});

registerApp('notes', {
  name: { vi: 'Ghi chú', en: 'Notes' }, icon: '📝', bg: 'linear-gradient(#fff9c4,#ffe066)',
  open(root) {
    if (!S.notes) S.notes = [{ id: 1, t: L('Việc cần làm 🌟\n- Đánh răng 🪥\n- Tưới cây 🌱\n- Ôm mẹ thật chặt 🤗', 'To do 🌟\n- Brush teeth 🪥\n- Water the plants 🌱\n- Hug Mom 🤗'), at: Date.now() }];
    function list() {
      KB.hide(); Phone.setBack(null); root.innerHTML = '';
      root.append(navBar({ title: L('Ghi chú', 'Notes'), large: true }));
      const box = h('div.group.notes');
      [...S.notes].sort((a, b) => b.at - a.at).forEach((n) => {
        const [first, ...rest] = n.t.split('\n');
        box.appendChild(tap(h('div.note-row', h('b', first || L('Ghi chú mới', 'New Note')), h('small', new Date(n.at).toLocaleDateString(S.lang === 'en' ? 'en-US' : 'vi-VN') + '  ' + (rest.join(' ') || ''))), () => { Snd.click(); edit(n); }));
      });
      if (!S.notes.length) box.appendChild(h('div.empty', L('Chưa có ghi chú', 'No notes')));
      root.append(h('div.scroll', box), h('div.notes-foot', h('span', S.notes.length + ' ' + L('ghi chú', 'notes')), tap(h('button.notes-new', '✎'), () => { const n = { id: Date.now(), t: '', at: Date.now() }; S.notes.push(n); edit(n); })));
    }
    function edit(n) {
      root.innerHTML = '';
      const back = () => { KB.hide(); if (!n.t.trim()) S.notes = S.notes.filter((x) => x !== n); save(); list(); };
      Phone.setBack(back);
      const f = makeField({ value: n.t, multiline: true, autoCap: true, voice: true, cls: 'note-field', placeholder: L('Viết gì đó…', 'Write something…'), onInput: (v) => { n.t = v; n.at = Date.now(); save(); } });
      root.append(navBar({ back, backLabel: L('Ghi chú', 'Notes'), right: h('div.nav-row',
        tap(h('button.nav-btn', '🔊'), () => Voice.say(n.t, { force: true })),
        tap(h('button.nav-btn', '🗑'), () => confirmSheet(L('Xoá ghi chú?', 'Delete note?'), null, L('Xoá', 'Delete'), () => { S.notes = S.notes.filter((x) => x !== n); save(); list(); })),
        tap(h('button.nav-btn.bold', L('Xong', 'Done')), () => KB.hide())) }), f.el);
      setTimeout(() => f.focus(), 50);
    }
    list();
  },
});

registerApp('vcall', {
  name: { vi: 'Gọi video', en: 'Video Call' }, icon: '📹', bg: 'linear-gradient(#5bf675,#0bbd2a)',
  open(root) {
    root.append(navBar({ title: L('Gọi video', 'Video Call'), large: true }));
    const grid = h('div.fav-grid');
    contacts().forEach((c) => grid.appendChild(tap(h('div.fav', avatar(c, 74), h('div.fav-name', tx(c.name)), h('div.fav-sub', '📹 video')), () => Call.dial(c.num, { video: true }))));
    root.append(h('div.scroll', grid));
  },
});

registerApp('torch', {
  name: { vi: 'Đèn pin', en: 'Flashlight' }, icon: '🔦', bg: 'linear-gradient(#3a3a3c,#1c1c1e)', dark: true,
  open(root) {
    let on = true, colorI = 0;
    const COLORS = ['#ffffff', '#fff3a0', '#ffb3c7', '#a0e7ff', '#b8ffb0'];
    const btn = h('button.torch-btn');
    const paint = () => { root.style.background = on ? COLORS[colorI] : '#000'; btn.classList.toggle('on', on); $('#status').classList.toggle('light', !on); };
    tap(btn, () => { on = !on; Snd.click(); paint(); });
    const dots = h('div.torch-colors', ...COLORS.map((c, i) => tap(h('button', { style: { background: c } }), () => { colorI = i; on = true; Snd.click(); paint(); })));
    root.append(btn, dots);
    paint();
  },
});

registerApp('settings', {
  name: { vi: 'Cài đặt', en: 'Settings' }, icon: '⚙️', bg: 'linear-gradient(#b8bcc4,#7c818b)', glyph: 'gear',
  open(root) {
    function main() {
      Phone.setBack(null); root.innerHTML = '';
      const sw = (key, fn) => { const b = h('button.switch' + (S[key] ? '.on' : ''), h('i')); tap(b, () => { S[key] = !S[key]; save(); Snd.click(); b.classList.toggle('on', S[key]); if (fn) fn(); }); return b; };
      const row = (ic, bg, label, right, fn) => { const r = h('div.set-row', h('span.set-ic', { style: { background: bg } }, ic), h('span.set-lb', label), right || h('span.row-chev', '›')); if (fn) tap(r, () => { Snd.click(); fn(); }); return r; };
      const fsOk = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
      root.append(navBar({ title: L('Cài đặt', 'Settings'), large: true }), h('div.scroll',
        h('div.group', h('div.set-row.me', avatar({ emoji: '🧒', color: '#ffd166' }, 60), h('div', h('b', L('Bé Yêu', 'Little Me')), h('small', L('Điện thoại của bé', 'My little phone'))))),
        h('div.group',
          row('✈️', '#ff9500', L('Chế độ máy bay', 'Airplane Mode'), sw('plane', Status.paint)),
          row('📶', '#007aff', 'Wi-Fi', sw('wifi', Status.paint)),
          row('🅱', '#007aff', 'Bluetooth', sw('bt'))),
        h('div.group',
          row('🌐', '#007aff', L('Ngôn ngữ', 'Language'), h('span.set-val', S.lang === 'vi' ? 'Tiếng Việt' : 'English'), () => {
            Sheet.open({ title: L('Ngôn ngữ', 'Language'), buttons: [{ label: 'Tiếng Việt', fn: () => setLang('vi') }, { label: 'English', fn: () => setLang('en') }, { label: L('Huỷ', 'Cancel'), bold: true }] });
          }),
          row('🔔', '#ff3b30', L('Tiếng bấm phím', 'Keyboard Clicks'), sw('sound')),
          row('🗣️', '#34c759', L('Đọc to', 'Read Aloud'), sw('speak')),
          row('📞', '#34c759', L('Bất ngờ có người gọi', 'Surprise Calls'), sw('surprise'))),
        h('div.group',
          row('🔊', '#ff2d55', L('Âm lượng', 'Volume'), slider('volume', 0, 1)),
          row('☀️', '#007aff', L('Độ sáng', 'Brightness'), slider('bright', 0.35, 1, applyBright)),
          row('🖼️', '#5ac8fa', L('Hình nền', 'Wallpaper'), null, wallpapers)),
        h('div.group',
          fsOk && row('⛶', '#5856d6', L('Toàn màn hình', 'Full Screen'), null, toggleFullscreen),
          row('🔒', '#5856d6', L('Hướng dẫn khoá màn hình cho bé (Guided Access)', 'Guided Access guide'), null, guide)),
        h('div.group',
          row('🧹', '#8e8e93', L('Xoá dữ liệu', 'Reset All'), null, () => confirmSheet(L('Xoá hết dữ liệu?', 'Reset everything?'), L('Tin nhắn, ảnh, danh bạ, ghi chú sẽ trở lại như ban đầu.', 'Messages, photos, contacts and notes will be reset.'), L('Xoá', 'Reset'), () => {
            try { localStorage.removeItem(KEY); localStorage.removeItem(PHOTO_KEY); localStorage.removeItem('kidphone.draw'); } catch (e) { /* */ }
            location.reload();
          })),
          row('🚪', '#ff3b30', L('Thoát về Kho Trò Chơi', 'Exit to Game Collection'), null, () => confirmSheet(L('Thoát khỏi điện thoại?', 'Leave the phone?'), null, L('Thoát', 'Exit'), () => { location.href = '../index.html'; })))));
    }
    function slider(key, min, max, fn) {
      const s = h('input.set-slider', { type: 'range', min, max, step: 0.01, value: S[key] });
      s.addEventListener('input', () => { S[key] = +s.value; save(); if (fn) fn(); });
      s.addEventListener('click', (e) => e.stopPropagation());
      return s;
    }
    function wallpapers() {
      root.innerHTML = '';
      Phone.setBack(main);
      root.append(navBar({ title: L('Hình nền', 'Wallpaper'), back: main, backLabel: L('Cài đặt', 'Settings') }));
      const g = h('div.wp-grid');
      WALLS.forEach((w, i) => g.appendChild(tap(h('div.wp' + (i === S.wall ? '.on' : ''), { style: { background: w } }, h('span', '9:41')), () => { S.wall = i; save(); applyWall(); Snd.pop(); wallpapers(); })));
      root.append(h('div.scroll', g));
    }
    function guide() {
      root.innerHTML = '';
      Phone.setBack(main);
      root.append(navBar({ title: 'Guided Access', back: main, backLabel: L('Cài đặt', 'Settings') }));
      const steps = S.lang === 'en'
        ? ['On the real iPhone/iPad: Settings → Accessibility → Guided Access → turn it on and set a passcode.', 'Open this page in Safari, tap Share → Add to Home Screen so it opens full screen like an app.', 'Open the app from the Home Screen, then triple-click the side (or Home) button → Start.', 'Now your child can only use this pretend phone. Triple-click again and enter the passcode to leave.']
        : ['Trên iPhone/iPad thật: Cài đặt → Trợ năng → Truy cập được hướng dẫn (Guided Access) → bật lên và đặt mật mã.', 'Mở trang này bằng Safari, bấm Chia sẻ → Thêm vào MH chính để mở toàn màn hình như ứng dụng thật.', 'Mở ứng dụng từ màn hình chính, bấm 3 lần nút sườn (hoặc nút Home) → Bắt đầu.', 'Giờ bé chỉ dùng được chiếc điện thoại giả này. Muốn thoát: bấm 3 lần nút sườn và nhập mật mã.'];
      root.append(h('div.scroll.guide', ...steps.map((s, i) => h('div.guide-step', h('b', i + 1), h('p', s))),
        h('p.guide-note', L('Mẹo: trong Cài đặt có thể tắt "Đọc to" nếu không muốn máy đọc chữ. Nút thoát về Kho Trò Chơi nằm cuối trang Cài đặt.', 'Tip: turn off "Read Aloud" if you don\'t want text spoken. The exit button is at the bottom of Settings.'))));
    }
    function setLang(l) { S.lang = l; save(); document.documentElement.lang = l; Home.build(); Status.paint(); Phone.openApp('settings'); }
    main();
  },
});

function applyBright() { $('#dim').style.opacity = String(1 - S.bright); }
function applyWall() { const w = WALLS[S.wall % WALLS.length]; $('#wallpaper').style.background = w; $('#lock').style.background = w; }
function toggleFullscreen() {
  const d = document, el = d.documentElement;
  if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) { const p = f.call(el); if (p && p.catch) p.catch(() => {}); } }
}
