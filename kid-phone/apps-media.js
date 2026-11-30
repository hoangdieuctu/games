// ── Máy ảnh, Ảnh, Nhạc, Đàn, Vẽ ──
'use strict';

// ── kho ảnh (lưu riêng, ảnh nén nhỏ) ──
const Photos = {
  list: null,
  load() {
    if (this.list) return this.list;
    try { this.list = JSON.parse(localStorage.getItem(PHOTO_KEY) || 'null'); } catch (e) { this.list = null; }
    if (!this.list) this.list = SAMPLE_PHOTOS();
    return this.list;
  },
  persist() {
    // bộ nhớ đầy thì bỏ bớt ảnh cũ nhất
    for (let i = 0; i < 20; i++) {
      try { localStorage.setItem(PHOTO_KEY, JSON.stringify(this.list)); return; } catch (e) {
        if (this.list.length <= 1) return;
        this.list.pop();
      }
    }
  },
  add(src) { this.load(); this.list.unshift({ id: 'p' + Date.now(), src, at: Date.now() }); this.list = this.list.slice(0, 40); this.persist(); },
  remove(id) { this.load(); this.list = this.list.filter((p) => p.id !== id); this.persist(); },
};
// ảnh mẫu: vẽ bằng canvas để thư viện không trống
function SAMPLE_PHOTOS() {
  const scenes = [['#87ceeb', '#7ccf68', ['🌳', '🏠', '☀️', '🐶']], ['#1b2a49', '#2c3e50', ['🌙', '⭐', '🏙️', '✨']], ['#ffd59e', '#f4a261', ['🏖️', '🌴', '🦀', '⛱️']], ['#c9f2ff', '#ffffff', ['⛄', '❄️', '🎄', '🎁']], ['#ffe0f0', '#ffb3d1', ['🎂', '🎈', '🎉', '🧸']], ['#d6f5d6', '#88d498', ['🦒', '🐘', '🦁', '🌿']]];
  return scenes.map(([sky, ground, em], i) => {
    const c = document.createElement('canvas'); c.width = 360; c.height = 480;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, sky); gr.addColorStop(1, ground);
    g.fillStyle = gr; g.fillRect(0, 0, 360, 480);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '150px serif'; g.fillText(em[1], 180, 280);
    g.font = '80px serif'; g.fillText(em[2], 80, 110); g.fillText(em[0], 290, 380); g.fillText(em[3], 90, 410);
    return { id: 's' + i, src: c.toDataURL('image/jpeg', 0.8), at: Date.now() - (i + 1) * 86400e3 };
  });
}

registerApp('camera', {
  name: { vi: 'Máy ảnh', en: 'Camera' }, icon: '📷', bg: 'linear-gradient(#e8e8e8,#a8a8a8)', dark: true,
  open(root) {
    let stream = null, facing = 'environment', filter = 0, zoom = 1, alive = true;
    let mode = 1, flashOn = false, timerOn = false, sticker = 0, busy = false;
    const FILTERS = [['', L('Gốc', 'Original')], ['grayscale(1)', L('Đen trắng', 'Mono')], ['sepia(.9)', L('Cổ điển', 'Vintage')], ['saturate(2.2)', L('Rực rỡ', 'Vivid')], ['hue-rotate(180deg)', L('Kỳ ảo', 'Magic')], ['invert(1)', L('Âm bản', 'Invert')]];
    const MODES = [L('VUI NHỘN', 'FUN'), L('ẢNH', 'PHOTO'), L('CHÂN DUNG', 'PORTRAIT')];
    const STICKERS = ['👑', '🐰', '🎩', '🦄', '🕶️', '🐱', '🌸', '🎀', '🤠', '😺'];
    const view = h('div.cam-view');
    const video = h('video', { autoplay: true, playsinline: true, muted: true }); video.muted = true;
    const fake = h('div.cam-fake', h('div', '🏞️'), h('small', L('Không mở được máy ảnh — vẫn chụp được tranh vui!', 'Camera not available — you can still take fun pictures!')));
    const portrait = h('div.cam-portrait');
    const stick = h('div.cam-sticker');
    const count = h('div.cam-count');
    const flash = h('div.cam-flash');
    const filterName = h('div.cam-filter');
    view.append(video, fake, portrait, stick, count, filterName, flash);
    const thumb = h('button.cam-thumb');
    const paintThumb = () => { const p = Photos.load()[0]; thumb.style.backgroundImage = p ? `url(${p.src})` : ''; };
    const zoomBtns = h('div.cam-zoom');
    const stickRow = h('div.cam-stickers');
    const modeBar = h('div.cam-modes');
    const top = h('div.cam-top');
    const shutter = tap(h('button.cam-shutter', h('i')), shoot);
    const flip = tap(h('button.cam-flip', '🔄'), () => { Snd.click(); facing = facing === 'user' ? 'environment' : 'user'; flip.classList.remove('turn'); void flip.offsetWidth; flip.classList.add('turn'); start(); });
    root.append(top, view, h('div.cam-bottom', stickRow, zoomBtns, modeBar, h('div.cam-row', tap(thumb, () => Phone.openApp('photos')), shutter, flip)));

    function paint() {
      top.innerHTML = '';
      top.append(
        tap(h('button' + (flashOn ? '.on' : ''), flashOn ? '⚡' : '⚡︎'), () => { flashOn = !flashOn; Snd.click(); toast(flashOn ? L('Đèn flash: Bật', 'Flash: On') : L('Đèn flash: Tắt', 'Flash: Off')); paint(); }),
        tap(h('button' + (timerOn ? '.on' : ''), timerOn ? '⏱ 3s' : '⏱'), () => { timerOn = !timerOn; Snd.click(); toast(timerOn ? L('Hẹn giờ 3 giây', 'Timer 3s') : L('Tắt hẹn giờ', 'Timer off')); paint(); }),
        tap(h('button' + (filter ? '.on' : ''), '🎨'), () => { filter = (filter + 1) % FILTERS.length; Snd.click(); apply(true); paint(); }));
      zoomBtns.innerHTML = '';
      [1, 2, 3].forEach((z) => zoomBtns.appendChild(tap(h('button' + (z === zoom ? '.on' : ''), z + '×'), () => { zoom = z; Snd.click(); apply(); paint(); })));
      modeBar.innerHTML = '';
      MODES.forEach((m, i) => modeBar.appendChild(tap(h('span' + (i === mode ? '.on' : ''), m), () => { mode = i; Snd.click(); apply(); paint(); })));
      // đưa chế độ đang chọn vào giữa
      requestAnimationFrame(() => { const on = $('span.on', modeBar); if (on) modeBar.style.transform = `translateX(${modeBar.offsetWidth / 2 - (on.offsetLeft + on.offsetWidth / 2)}px)`; });
      stickRow.innerHTML = '';
      stickRow.classList.toggle('hidden', mode !== 0);
      STICKERS.forEach((e, i) => stickRow.appendChild(tap(h('button' + (i === sticker ? '.on' : ''), e), () => { sticker = i; Snd.pop(); apply(); paint(); })));
    }
    let toastT = 0;
    function toast(t) { filterName.textContent = t; filterName.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => filterName.classList.remove('show'), 1100); }
    function apply(showFilter) {
      const f = FILTERS[filter][0];
      video.style.filter = f; fake.style.filter = f;
      video.style.transform = `scale(${zoom}) ${facing === 'user' ? 'scaleX(-1)' : ''}`;
      fake.style.transform = `scale(${zoom})`;
      portrait.classList.toggle('on', mode === 2);
      stick.textContent = mode === 0 ? STICKERS[sticker] : '';
      if (showFilter) toast(FILTERS[filter][1]);
    }
    // vuốt ngang trên khung hình để đổi chế độ, giống máy thật
    let sx = null;
    view.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    view.addEventListener('pointerup', (e) => {
      if (sx == null) return;
      const dx = e.clientX - sx; sx = null;
      if (Math.abs(dx) > 40) { mode = clamp(mode + (dx < 0 ? 1 : -1), 0, MODES.length - 1); Snd.click(); apply(); paint(); }
    });
    async function start() {
      if (stream) { stream.getTracks().forEach((t) => t.stop()); stream = null; }
      try {
        if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error('no');
        const s = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 1280 } }, audio: false });
        if (!alive) { s.getTracks().forEach((t) => t.stop()); return; }
        stream = s; video.srcObject = s; video.play().catch(() => {});
        fake.classList.add('hidden'); video.classList.remove('hidden');
      } catch (e) { fake.classList.remove('hidden'); video.classList.add('hidden'); }
      apply();
    }
    function shoot() {
      if (busy) return;
      if (timerOn) {
        busy = true; let n = 3;
        const step = () => {
          if (!alive) return;
          if (n === 0) { count.textContent = ''; busy = false; capture(); return; }
          count.textContent = n; count.classList.remove('pulse'); void count.offsetWidth; count.classList.add('pulse');
          Snd.tone(n === 1 ? 1320 : 880, 0.12, { vol: 0.12 });
          if (S.speak) Voice.say(String(n), { rate: 1.3 });
          n--; setTimeout(step, 1000);
        };
        step();
      } else capture();
    }
    function capture() {
      Snd.shutter();
      flash.className = 'cam-flash ' + (flashOn ? 'white' : 'blink');
      void flash.offsetWidth; flash.classList.add('go');
      const W = 360, H = 480;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d');
      const drawScene = (ctx) => {
        if ('filter' in ctx) ctx.filter = FILTERS[filter][0] || 'none';
        if (stream && video.videoWidth) {
          const vw = video.videoWidth / zoom, vh = video.videoHeight / zoom;
          const r = Math.min(vw / W, vh / H), sw = W * r, sh = H * r;
          ctx.save();
          if (facing === 'user') { ctx.translate(W, 0); ctx.scale(-1, 1); }
          ctx.drawImage(video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh, 0, 0, W, H);
          ctx.restore();
        } else {
          const gr = ctx.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#87ceeb'); gr.addColorStop(1, '#b8f0b8');
          ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
          ctx.font = `${170 * zoom}px serif`; ctx.fillText(shotEmoji, W / 2, H / 2 + 20);
          ctx.font = '56px serif'; ctx.fillText('✨', 70, 90); ctx.fillText('⭐', 300, 400);
        }
        ctx.filter = 'none';
      };
      const shotEmoji = rand(['🐶', '🐱', '🦄', '🐼', '🦖', '🐸', '🐵', '🐰']);
      if (mode === 2) {
        // chân dung: nền mờ, giữa nét
        drawScene(g);
        const blur = document.createElement('canvas'); blur.width = W; blur.height = H;
        const bg = blur.getContext('2d');
        if ('filter' in bg) bg.filter = 'blur(10px)';
        bg.drawImage(c, 0, 0);
        const sharp = document.createElement('canvas'); sharp.width = W; sharp.height = H;
        sharp.getContext('2d').drawImage(c, 0, 0);
        g.drawImage(blur, 0, 0);
        g.save(); g.beginPath(); g.ellipse(W / 2, H * 0.45, W * 0.36, H * 0.36, 0, 0, Math.PI * 2); g.clip(); g.drawImage(sharp, 0, 0); g.restore();
      } else drawScene(g);
      if (mode === 0) { g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '120px serif'; g.fillText(STICKERS[sticker], W / 2, H * 0.2); }
      Photos.add(c.toDataURL('image/jpeg', 0.72));
      paintThumb();
      thumb.classList.remove('pop'); void thumb.offsetWidth; thumb.classList.add('pop');
    }
    paint(); paintThumb(); start();
    return () => { alive = false; clearTimeout(toastT); if (stream) stream.getTracks().forEach((t) => t.stop()); };
  },
});

registerApp('photos', {
  name: { vi: 'Ảnh', en: 'Photos' }, icon: '🌸', bg: '#fff', glyph: 'photos',
  open(root) {
    function grid() {
      Phone.setBack(null);
      root.innerHTML = '';
      const list = Photos.load();
      root.append(navBar({ title: L('Thư viện', 'Library'), large: true }));
      const g = h('div.ph-grid');
      list.forEach((p, i) => g.appendChild(tap(h('div.ph-cell', { style: { backgroundImage: `url(${p.src})` } }, (S.favs || []).includes(p.id) && h('i', '♥')), () => { Snd.click(); one(i); })));
      root.append(h('div.scroll', g, h('div.ph-count', list.length + ' ' + L('ảnh', 'photos'))));
    }
    function one(i) {
      const list = Photos.load();
      if (!list.length) return grid();
      i = clamp(i, 0, list.length - 1);
      const p = list[i];
      Phone.setBack(grid);
      root.innerHTML = '';
      const d = new Date(p.at);
      const img = h('div.ph-big', { style: { backgroundImage: `url(${p.src})` } });
      let sx = null, sy = 0, lastTap = 0, zoomed = false, ox = 0, oy = 0, bx = 0, by = 0;
      const paintZoom = () => { img.style.transform = zoomed ? `translate(${ox}px, ${oy}px) scale(2.2)` : ''; };
      img.addEventListener('pointerdown', (e) => { sx = e.clientX; sy = e.clientY; bx = ox; by = oy; img.style.transition = 'none'; });
      img.addEventListener('pointermove', (e) => { if (sx == null || !zoomed) return; ox = bx + (e.clientX - sx); oy = by + (e.clientY - sy); paintZoom(); });
      img.addEventListener('pointerup', (e) => {
        if (sx == null) return;
        const dx = e.clientX - sx, dy = e.clientY - sy; sx = null; img.style.transition = '';
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) {
          if (Date.now() - lastTap < 320) { zoomed = !zoomed; ox = oy = 0; paintZoom(); lastTap = 0; Snd.click(); return; }
          lastTap = Date.now(); return;
        }
        if (!zoomed && Math.abs(dx) > 40) { Snd.click(); one(i + (dx < 0 ? 1 : -1)); }
      });
      const fav = (S.favs || []).includes(p.id);
      root.append(
        h('div.ph-top', tap(h('button.nav-back', '‹ ' + L('Thư viện', 'Library')), () => { Snd.click(); grid(); }), h('div.ph-date', h('b', fmtDate(d)), h('small', fmtTime(d)))),
        img,
        h('div.ph-tools',
          tap(h('button', '⤴'), () => share(p)),
          tap(h('button' + (fav ? '.fav' : ''), fav ? '♥' : '♡'), () => { S.favs = S.favs || []; if (fav) S.favs = S.favs.filter((x) => x !== p.id); else { S.favs.push(p.id); Snd.pop(); } save(); one(i); }),
          tap(h('button', 'ⓘ'), () => Banner.show({ icon: '🌸', app: L('Ảnh', 'Photos'), title: fmtDate(d), text: (i + 1) + ' / ' + list.length })),
          tap(h('button', '🗑'), () => confirmSheet(L('Xoá ảnh này?', 'Delete this photo?'), null, L('Xoá ảnh', 'Delete Photo'), () => { Photos.remove(p.id); Photos.load().length ? one(i) : grid(); }))));
    }
    // chia sẻ: chọn người thân để gửi ảnh qua Tin nhắn
    function share(p) {
      const box = h('div.pick-sheet.short');
      const close = () => { box.classList.add('out'); setTimeout(() => box.remove(), 250); };
      const row = h('div.share-row');
      contacts().forEach((c) => row.appendChild(tap(h('div.fav', avatar(c, 58), h('div.fav-name', tx(c.name))), () => { close(); Phone.openApp('messages', { cid: c.id, img: p.src }); })));
      box.append(h('div.pick-head', h('b', L('Gửi ảnh cho…', 'Send photo to…')), tap(h('button', L('Huỷ', 'Cancel')), close)), h('div.share-img', { style: { backgroundImage: `url(${p.src})` } }), row);
      root.appendChild(box);
    }
    grid();
  },
});

// ── Nhạc: máy phát dùng chung, thoát ứng dụng vẫn phát tiếp ──
const Player = {
  cur: -1, playing: false, step: 0, notes: [], timer: 0, tStart: 0, total: 0, elapsed: 0, BEAT: 0.34,
  subs: new Set(),
  on(fn) { this.subs.add(fn); return () => this.subs.delete(fn); },
  emit() { this.subs.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); if (typeof Home !== 'undefined') Home.paintSong(); },
  play(i) {
    clearTimeout(this.timer);
    this.cur = (i + SONGS.length) % SONGS.length;
    this.notes = parseSong(SONGS[this.cur].n); this.step = 0;
    this.total = this.notes.reduce((a, n) => a + n.beats, 0) * this.BEAT * 1000;
    this.elapsed = 0; this.playing = true; this.tStart = performance.now();
    this.tick(); this.emit();
  },
  tick() {
    if (!this.playing) return;
    if (this.step >= this.notes.length) {
      // hết bài: sang bài tiếp theo
      this.timer = setTimeout(() => { if (this.playing) this.play(this.cur + 1); }, 900);
      return;
    }
    const n = this.notes[this.step++];
    if (n.midi > 0) { Snd.note(n.midi, n.beats * this.BEAT * 0.95, 0, 'triangle', 0.2); Snd.note(n.midi - 12, n.beats * this.BEAT * 0.9, 0, 'sine', 0.08); }
    this.timer = setTimeout(() => this.tick(), n.beats * this.BEAT * 1000);
  },
  pause() { if (!this.playing) return; clearTimeout(this.timer); this.playing = false; this.elapsed += performance.now() - this.tStart; this.emit(); },
  resume() { if (this.playing) return; if (this.cur < 0) return this.play(0); this.playing = true; this.tStart = performance.now(); this.tick(); this.emit(); },
  toggle() { this.playing ? this.pause() : this.resume(); },
  next() { this.play(Math.max(this.cur, 0) + 1); },
  prev() { this.play(Math.max(this.cur, 0) - 1); },
  progress() { if (this.cur < 0 || !this.total) return 0; return Math.min(1, (this.elapsed + (this.playing ? performance.now() - this.tStart : 0)) / this.total); },
};

registerApp('music', {
  name: { vi: 'Nhạc', en: 'Music' }, icon: '🎵', bg: 'linear-gradient(#fd5b74,#fb2c4f)', glyph: 'music',
  open(root) {
    const list = h('div.list.mu-list');
    const mini = h('div.mu-player');
    let prog = null;
    root.append(navBar({ title: L('Nhạc của bé', 'Kids Songs'), large: true }), h('div.scroll', list), mini);
    SONGS.forEach((s, i) => list.appendChild(tap(h('div.row.mu-row', { 'data-i': i }, h('div.mu-art', { style: { background: s.bg } }, s.e), h('div.row-main', h('div.row-title', L(s.vi, s.en)), h('div.row-sub', L('Nhạc thiếu nhi', 'Kids music'))), h('span.mu-eq', h('i'), h('i'), h('i'))), () => { if (Player.cur === i) Player.toggle(); else Player.play(i); })));
    function paint() {
      const cur = Player.cur, playing = Player.playing;
      $$('.mu-row', list).forEach((r) => { r.classList.toggle('on', +r.dataset.i === cur); r.classList.toggle('playing', +r.dataset.i === cur && playing); });
      mini.innerHTML = '';
      const s = SONGS[cur] || SONGS[0];
      mini.append(h('div.mu-art.big' + (playing ? '.spin' : ''), { style: { background: s.bg } }, s.e),
        h('div.mu-info', h('b', cur < 0 ? L('Chưa phát', 'Not Playing') : L(s.vi, s.en)), h('div.mu-prog', prog = h('i'))),
        h('div.mu-ctl',
          tap(h('button', '⏮'), () => Player.prev()),
          tap(h('button.big', playing ? '⏸' : '▶'), () => Player.toggle()),
          tap(h('button', '⏭'), () => Player.next())));
      prog.style.width = Player.progress() * 100 + '%';
    }
    const off = Player.on(paint);
    const t = setInterval(() => { if (prog) prog.style.width = Player.progress() * 100 + '%'; }, 250);
    paint();
    return () => { off(); clearInterval(t); };
  },
});

// ── Đàn piano ──
registerApp('piano', {
  name: { vi: 'Đàn', en: 'Piano' }, icon: '🎹', bg: 'linear-gradient(#ffd86f,#fc6262)', dark: true,
  open(root) {
    let inst = 0;
    const INSTS = [['🎹', 'triangle'], ['🎸', 'sawtooth'], ['🎺', 'square'], ['🔔', 'sine']];
    const animals = ['🐶', '🐱', '🐰', '🐻', '🐸', '🐵', '🐷', '🦁'];
    const COLORS = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#52a675', '#1982c4', '#4267ac', '#6a4c93'];
    const NAMES = S.lang === 'en' ? ['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C'] : ['Đô', 'Rê', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Đô'];
    const MIDI = [60, 62, 64, 65, 67, 69, 71, 72];
    const keys = h('div.pi-keys');
    const insts = h('div.pi-insts');
    const paintInst = () => { insts.innerHTML = ''; INSTS.forEach(([e], i) => insts.appendChild(tap(h('button' + (i === inst ? '.on' : ''), e), () => { inst = i; paintInst(); }))); };
    MIDI.forEach((m, i) => {
      const k = h('button.pi-key', { style: { background: COLORS[i] } }, h('span', animals[i]), h('b', NAMES[i]));
      k.addEventListener('pointerdown', (e) => {
        e.preventDefault(); k.classList.add('down');
        Snd.note(m, 0.9, 0, INSTS[inst][1], INSTS[inst][1] === 'sine' || INSTS[inst][1] === 'triangle' ? 0.3 : 0.1);
        const n = h('div.pi-note', rand(['♪', '♫', '♬'])); n.style.left = (10 + Math.random() * 70) + '%'; n.style.color = COLORS[i];
        root.appendChild(n); setTimeout(() => n.remove(), 1200);
      });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => k.addEventListener(ev, () => k.classList.remove('down')));
      keys.appendChild(k);
    });
    paintInst();
    root.append(h('div.pi-head', L('Đàn của bé', 'Little Piano')), insts, keys);
  },
});

// ── Vẽ ──
registerApp('draw', {
  name: { vi: 'Vẽ', en: 'Draw' }, icon: '🖍️', bg: 'linear-gradient(#a0e9ff,#5b8def)',
  open(root) {
    const COLORS = ['#222', '#ff3b30', '#ff9500', '#ffcc00', '#34c759', '#007aff', '#af52de', '#ff2d92', '#8e5a2b', '#fff'];
    let color = COLORS[1], size = 10, stamp = null;
    const cv = h('canvas.dr-canvas');
    const wrap = h('div.dr-wrap', cv);
    const pal = h('div.dr-pal');
    const sizes = h('div.dr-sizes');
    const stamps = h('div.dr-stamps');
    const paintPal = () => {
      pal.innerHTML = '';
      COLORS.forEach((c) => pal.appendChild(tap(h('button' + (c === color && !stamp ? '.on' : ''), { style: { background: c } }), () => { color = c; stamp = null; Snd.click(); paintPal(); paintStamps(); })));
      sizes.innerHTML = '';
      [5, 10, 20, 36].forEach((s) => sizes.appendChild(tap(h('button' + (s === size ? '.on' : ''), h('i', { style: { width: s / 1.6 + 4 + 'px', height: s / 1.6 + 4 + 'px' } })), () => { size = s; paintPal(); })));
    };
    const paintStamps = () => { stamps.innerHTML = ''; ['⭐', '❤️', '🌸', '🐱', '☀️', '🦋'].forEach((e) => stamps.appendChild(tap(h('button' + (e === stamp ? '.on' : ''), e), () => { stamp = e; Snd.click(); paintPal(); paintStamps(); }))); };
    const undos = [];
    const snap = () => { try { undos.push(g.getImageData(0, 0, cv.width, cv.height)); if (undos.length > 8) undos.shift(); } catch (e) { /* */ } undoBtn.disabled = !undos.length; };
    const undoBtn = tap(h('button', '↶ ' + L('Hoàn tác', 'Undo')), () => { const d = undos.pop(); if (d) { g.putImageData(d, 0, 0); Snd.click(); } undoBtn.disabled = !undos.length; });
    undoBtn.disabled = true;
    const tools = h('div.dr-tools',
      undoBtn,
      tap(h('button', '🗑 ' + L('Xoá hết', 'Clear')), () => confirmSheet(L('Xoá hết tranh?', 'Clear drawing?'), null, L('Xoá', 'Clear'), () => { snap(); clear(); })),
      tap(h('button.blue', '💾 ' + L('Lưu vào Ảnh', 'Save to Photos')), () => {
        const c = document.createElement('canvas'); c.width = 360; c.height = 480;
        c.getContext('2d').drawImage(cv, 0, 0, 360, 480);
        Photos.add(c.toDataURL('image/jpeg', 0.8)); Snd.shutter();
        Banner.show({ icon: '🌸', app: L('Ảnh', 'Photos'), title: L('Đã lưu tranh', 'Drawing saved'), text: L('Mở Ảnh để xem nhé 🎨', 'Open Photos to see it 🎨') });
      }));
    root.append(navBar({ title: L('Vẽ tranh', 'Drawing') }), wrap, h('div.dr-panel', pal, h('div.dr-line', sizes, stamps), tools));
    const g = cv.getContext('2d');
    function clear() { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); }
    requestAnimationFrame(() => {
      cv.width = 720; cv.height = 960;
      clear();
      try { const saved = localStorage.getItem('kidphone.draw'); if (saved) { const im = new Image(); im.onload = () => g.drawImage(im, 0, 0); im.src = saved; } } catch (e) { /* */ }
    });
    let last = null, mid = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      snap();
      if (stamp) { g.font = size * 6 + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stamp, p[0], p[1]); Snd.pop(); return; }
      last = p; mid = p; g.fillStyle = color; g.beginPath(); g.arc(p[0], p[1], size, 0, 7); g.fill();
    });
    // nét vẽ mượt: lấy mọi điểm chạm (kể cả điểm gộp) và nối bằng đường cong
    cv.addEventListener('pointermove', (e) => {
      if (!last) return;
      const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      g.strokeStyle = color; g.lineWidth = size * 2; g.lineCap = 'round'; g.lineJoin = 'round';
      for (const ev of (evs.length ? evs : [e])) {
        const p = pos(ev);
        const m = [(last[0] + p[0]) / 2, (last[1] + p[1]) / 2];
        g.beginPath(); g.moveTo(mid[0], mid[1]); g.quadraticCurveTo(last[0], last[1], m[0], m[1]); g.stroke();
        last = p; mid = m;
      }
    });
    const end = () => { if (last && mid) { g.beginPath(); g.moveTo(mid[0], mid[1]); g.lineTo(last[0], last[1]); g.stroke(); } last = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    paintPal(); paintStamps();
    return () => { try { localStorage.setItem('kidphone.draw', cv.toDataURL('image/jpeg', 0.7)); } catch (e) { /* */ } };
  },
});
