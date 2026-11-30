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
    const FILTERS = [['', L('Gốc', 'Original')], ['grayscale(1)', L('Đen trắng', 'Mono')], ['sepia(.9)', L('Cổ điển', 'Vintage')], ['saturate(2.2)', L('Rực rỡ', 'Vivid')], ['hue-rotate(180deg)', L('Kỳ ảo', 'Magic')], ['invert(1)', L('Âm bản', 'Invert')]];
    const view = h('div.cam-view');
    const video = h('video', { autoplay: true, playsinline: true, muted: true }); video.muted = true;
    const fake = h('div.cam-fake', h('div', '🏞️'), h('small', L('Không mở được máy ảnh — vẫn chụp được tranh vui!', 'Camera not available — you can still take fun pictures!')));
    view.append(video, fake);
    const flash = h('div.cam-flash');
    const thumb = h('button.cam-thumb');
    const filterName = h('div.cam-filter', FILTERS[0][1]);
    const paintThumb = () => { const p = Photos.load()[0]; thumb.style.backgroundImage = p ? `url(${p.src})` : ''; };
    const zoomBtns = h('div.cam-zoom', ...[1, 2].map((z) => tap(h('button' + (z === 1 ? '.on' : ''), z + '×'), (e) => { zoom = z; $$('button', zoomBtns).forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); apply(); })));
    const modes = h('div.cam-modes', h('span', L('VIDEO', 'VIDEO')), h('span.on', L('ẢNH', 'PHOTO')), h('span', L('CHÂN DUNG', 'PORTRAIT')));
    const shutter = tap(h('button.cam-shutter', h('i')), shoot);
    const flip = tap(h('button.cam-flip', '🔄'), () => { Snd.click(); facing = facing === 'user' ? 'environment' : 'user'; start(); });
    root.append(h('div.cam-top', '⚡', h('span', '⌃'), tap(h('span', '🎨'), () => { filter = (filter + 1) % FILTERS.length; apply(); Snd.click(); })), view, flash,
      h('div.cam-bottom', zoomBtns, filterName, modes, h('div.cam-row', tap(thumb, () => Phone.openApp('photos')), shutter, flip)));
    function apply() {
      const f = FILTERS[filter][0];
      video.style.filter = f; fake.style.filter = f;
      video.style.transform = `scale(${zoom}) ${facing === 'user' ? 'scaleX(-1)' : ''}`;
      fake.style.transform = `scale(${zoom})`;
      filterName.textContent = FILTERS[filter][1];
    }
    // vuốt ngang trên khung hình để đổi bộ lọc
    let sx = null;
    view.addEventListener('pointerdown', (e) => { sx = e.clientX; });
    view.addEventListener('pointerup', (e) => { if (sx != null && Math.abs(e.clientX - sx) > 40) { filter = (filter + (e.clientX < sx ? 1 : FILTERS.length - 1)) % FILTERS.length; apply(); Snd.click(); } sx = null; });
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
      Snd.shutter();
      flash.classList.remove('go'); void flash.offsetWidth; flash.classList.add('go');
      const c = document.createElement('canvas'); c.width = 360; c.height = 480;
      const g = c.getContext('2d');
      if ('filter' in g) g.filter = FILTERS[filter][0] || 'none';
      if (stream && video.videoWidth) {
        const vw = video.videoWidth / zoom, vh = video.videoHeight / zoom;
        const r = Math.min(vw / 360, vh / 480);
        const sw = 360 * r, sh = 480 * r;
        g.save();
        if (facing === 'user') { g.translate(360, 0); g.scale(-1, 1); }
        g.drawImage(video, (video.videoWidth - sw) / 2, (video.videoHeight - sh) / 2, sw, sh, 0, 0, 360, 480);
        g.restore();
      } else {
        const em = rand(['🐶', '🐱', '🦄', '🐼', '🦖', '🐸', '🐵', '🐰']);
        const gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, rand(['#87ceeb', '#ffd1dc', '#c1f0c1', '#ffe5a0'])); gr.addColorStop(1, '#ffffff');
        g.fillStyle = gr; g.fillRect(0, 0, 360, 480);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${180 * zoom}px serif`; g.fillText(em, 180, 250);
        g.font = '60px serif'; g.fillText('✨', 70, 90); g.fillText('⭐', 300, 400);
      }
      Photos.add(c.toDataURL('image/jpeg', 0.72));
      paintThumb();
      thumb.classList.remove('pop'); void thumb.offsetWidth; thumb.classList.add('pop');
    }
    paintThumb(); start();
    return () => { alive = false; if (stream) stream.getTracks().forEach((t) => t.stop()); };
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
      let sx = null;
      img.addEventListener('pointerdown', (e) => { sx = e.clientX; });
      img.addEventListener('pointerup', (e) => { if (sx == null) return; const dx = e.clientX - sx; sx = null; if (Math.abs(dx) > 40) { Snd.click(); one(i + (dx < 0 ? 1 : -1)); } });
      const fav = (S.favs || []).includes(p.id);
      root.append(
        h('div.ph-top', tap(h('button.nav-back', '‹ ' + L('Thư viện', 'Library')), () => { Snd.click(); grid(); }), h('div.ph-date', h('b', fmtDate(d)), h('small', fmtTime(d)))),
        img,
        h('div.ph-tools',
          tap(h('button', '⤴'), () => Banner.show({ icon: '🌸', app: L('Ảnh', 'Photos'), title: L('Đã gửi ảnh', 'Photo shared'), text: L('Đã gửi cho Mẹ ❤️', 'Sent to Mom ❤️') })),
          tap(h('button' + (fav ? '.fav' : ''), fav ? '♥' : '♡'), () => { S.favs = S.favs || []; if (fav) S.favs = S.favs.filter((x) => x !== p.id); else { S.favs.push(p.id); Snd.pop(); } save(); one(i); }),
          tap(h('button', 'ⓘ'), () => Banner.show({ icon: '🌸', app: L('Ảnh', 'Photos'), title: fmtDate(d), text: (i + 1) + ' / ' + list.length })),
          tap(h('button', '🗑'), () => confirmSheet(L('Xoá ảnh này?', 'Delete this photo?'), null, L('Xoá ảnh', 'Delete Photo'), () => { Photos.remove(p.id); Photos.load().length ? one(i) : grid(); }))));
    }
    grid();
  },
});

// ── Nhạc ──
registerApp('music', {
  name: { vi: 'Nhạc', en: 'Music' }, icon: '🎵', bg: 'linear-gradient(#fd5b74,#fb2c4f)', glyph: 'music',
  open(root) {
    let cur = -1, playing = false, timer = 0, step = 0, notes = [], tStart = 0, total = 0, prog = 0;
    const list = h('div.list.mu-list');
    const mini = h('div.mu-player');
    root.append(navBar({ title: L('Nhạc của bé', 'Kids Songs'), large: true }), h('div.scroll', list), mini);
    SONGS.forEach((s, i) => list.appendChild(tap(h('div.row.mu-row', { 'data-i': i }, h('div.mu-art', { style: { background: s.bg } }, s.e), h('div.row-main', h('div.row-title', L(s.vi, s.en)), h('div.row-sub', L('Nhạc thiếu nhi', 'Kids music'))), h('span.mu-eq', h('i'), h('i'), h('i'))), () => playSong(i))));
    const BEAT = 0.34;
    function playSong(i) {
      stop();
      cur = i; notes = parseSong(SONGS[i].n); step = 0;
      total = notes.reduce((a, n) => a + n.beats, 0) * BEAT;
      playing = true; tStart = performance.now();
      next(); paint();
    }
    function next() {
      if (!playing) return;
      if (step >= notes.length) { step = 0; tStart = performance.now(); timer = setTimeout(next, 700); return; }
      const n = notes[step++];
      if (n.midi > 0) { Snd.note(n.midi, n.beats * BEAT * 0.95, 0, 'triangle', 0.2); Snd.note(n.midi - 12, n.beats * BEAT * 0.9, 0, 'sine', 0.08); }
      timer = setTimeout(next, n.beats * BEAT * 1000);
    }
    function stop() { clearTimeout(timer); playing = false; }
    function toggle() { if (cur < 0) return playSong(0); if (playing) stop(); else { playing = true; next(); } paint(); }
    function paint() {
      $$('.mu-row', list).forEach((r) => { r.classList.toggle('on', +r.dataset.i === cur); r.classList.toggle('playing', +r.dataset.i === cur && playing); });
      mini.innerHTML = '';
      const s = SONGS[cur] || SONGS[0];
      const bar = h('div.mu-prog', prog = h('i'));
      mini.append(h('div.mu-art.big' + (playing ? '.spin' : ''), { style: { background: s.bg } }, s.e),
        h('div.mu-info', h('b', cur < 0 ? L('Chưa phát', 'Not Playing') : L(s.vi, s.en)), bar),
        h('div.mu-ctl',
          tap(h('button', '⏮'), () => playSong((Math.max(cur, 0) + SONGS.length - 1) % SONGS.length)),
          tap(h('button.big', playing ? '⏸' : '▶'), toggle),
          tap(h('button', '⏭'), () => playSong((cur + 1) % SONGS.length))));
    }
    const progT = setInterval(() => { if (playing && prog && total) prog.style.width = Math.min(100, (performance.now() - tStart) / 10 / total) + '%'; }, 200);
    paint();
    return () => { stop(); clearInterval(progT); };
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
    const tools = h('div.dr-tools',
      tap(h('button', '🗑 ' + L('Xoá hết', 'Clear')), () => confirmSheet(L('Xoá hết tranh?', 'Clear drawing?'), null, L('Xoá', 'Clear'), clear)),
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
    let last = null;
    const pos = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * cv.width / r.width, (e.clientY - r.top) * cv.height / r.height]; };
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); cv.setPointerCapture(e.pointerId);
      const p = pos(e);
      if (stamp) { g.font = size * 6 + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stamp, p[0], p[1]); Snd.pop(); return; }
      last = p; g.fillStyle = color; g.beginPath(); g.arc(p[0], p[1], size, 0, 7); g.fill();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!last) return;
      const p = pos(e);
      g.strokeStyle = color; g.lineWidth = size * 2; g.lineCap = 'round'; g.lineJoin = 'round';
      g.beginPath(); g.moveTo(last[0], last[1]); g.lineTo(p[0], p[1]); g.stroke();
      last = p;
    });
    const end = () => { last = null; };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    paintPal(); paintStamps();
    return () => { try { localStorage.setItem('kidphone.draw', cv.toDataURL('image/jpeg', 0.7)); } catch (e) { /* */ } };
  },
});
