// ── Trình duyệt / Tìm kiếm ──
'use strict';

function searchKnow(q) {
  const f = fold(q).replace(/^(con|qua|trai|cai|chiec|mau|the|a|an)\s+/, '');
  if (!f) return [];
  const words = f.split(' ').filter((w) => w.length > 1 || f.length <= 2);
  const scored = KNOW.map((it) => {
    const name = fold(it.vi), en = fold(it.en), keys = it.k;
    let s = 0;
    if (name === fold(q) || en === f || name.endsWith(' ' + f) || name === f) s += 100;
    if ((' ' + keys + ' ').includes(' ' + f + ' ')) s += 60;
    if (keys.includes(f)) s += 30;
    words.forEach((w) => { if ((' ' + keys + ' ').includes(' ' + w)) s += 8; });
    return { it, s };
  }).filter((x) => x.s > 0).sort((a, b) => b.s - a.s);
  return scored.map((x) => x.it);
}

// phép tính đơn giản: 2+3, 5 x 4, 10 chia 2
function tryMath(q) {
  const f = fold(q).replace(/cong|plus/g, '+').replace(/tru|minus/g, '-').replace(/nhan|times|x/g, '*').replace(/chia|divided by/g, '/').replace(/bang|=|\?|la bao nhieu/g, '').replace(/\s+/g, '');
  if (!/^[\d.+\-*/()]+$/.test(f) || !/[+\-*/]/.test(f) || !/\d/.test(f)) return null;
  try { const v = Function('"use strict";return (' + f + ')')(); if (typeof v === 'number' && isFinite(v)) return { expr: f.replace(/\*/g, '×').replace(/\//g, '÷'), v: Math.round(v * 1000) / 1000 }; } catch (e) { /* */ }
  return null;
}

registerApp('browser', {
  name: { vi: 'Tìm kiếm', en: 'Browser' }, icon: '🧭', bg: 'linear-gradient(#ffffff,#e6eef7)', glyph: 'compass',
  open(root, arg) {
    const hist = []; let pos = -1;
    const page = h('div.br-page');
    const urlText = h('span.br-url-text');
    const urlBar = tap(h('div.br-url', h('span.br-lock', '🔒'), urlText), () => edit());
    const back = tap(h('button.br-tool', '‹'), () => go(-1));
    const fwd = tap(h('button.br-tool', '›'), () => go(1));
    const home = tap(h('button.br-tool', '⌂'), () => nav({ type: 'home' }));
    const bm = tap(h('button.br-tool', '📖'), () => nav({ type: 'cat', c: rand(KNOW_CATS).c }));
    const tabsBtn = tap(h('button.br-tool', '⧉'), () => nav({ type: 'home' }));
    const sugg = h('div.br-sugg.hidden');
    root.append(page, sugg, h('div.br-bottom', urlBar, h('div.br-tools', back, fwd, home, bm, tabsBtn)));

    let field = null;
    function edit(prefill) {
      if (root.classList.contains('editing')) return;
      Snd.click();
      urlBar.innerHTML = '';
      field = makeField({ placeholder: L('Tìm kiếm hoặc nhập tên', 'Search or enter website'), value: prefill || '', voice: true, enterLabel: L('đi', 'go'), onEnter: (v) => { if (v.trim()) nav({ type: 'q', q: v.trim() }); }, onInput: showSugg, cls: 'br-field' });
      urlBar.append(h('span.br-lock', '🔍'), field.el, tap(h('button.br-cancel', '✕'), (e) => { e.stopPropagation(); KB.hide(); paintUrl(); }));
      root.classList.add('editing');
      field.focus();
      showSugg(field.value);
    }
    function showSugg(v) {
      sugg.innerHTML = '';
      page.classList.toggle('hidden', !!(v && v.trim()));
      if (!v || !v.trim()) { sugg.classList.add('hidden'); return; }
      sugg.classList.remove('hidden');
      const m = tryMath(v);
      if (m) sugg.appendChild(tap(h('div.sg', h('span', '🧮'), h('b', m.expr + ' = ' + m.v)), () => nav({ type: 'q', q: v })));
      searchKnow(v).slice(0, 6).forEach((it) => sugg.appendChild(tap(h('div.sg', h('span', it.e), h('b', L(it.vi, it.en)), h('small', L(it.en, it.vi))), () => nav({ type: 'item', it: it.vi }))));
      sugg.appendChild(tap(h('div.sg.go', h('span', '🔍'), h('b', '"' + v + '"')), () => nav({ type: 'q', q: v })));
    }
    function paintUrl() {
      root.classList.remove('editing');
      sugg.classList.add('hidden');
      page.classList.remove('hidden');
      urlBar.innerHTML = '';
      const cur = hist[pos] || { type: 'home' };
      const label = cur.type === 'home' ? L('Tìm kiếm hoặc nhập tên', 'Search or enter website') : cur.type === 'q' ? cur.q : cur.type === 'item' ? 'timkiem.vn/' + fold(cur.it).replace(/ /g, '-') : 'timkiem.vn/' + cur.c;
      urlBar.append(h('span.br-lock', cur.type === 'home' ? '🔍' : '🔒'), h('span.br-url-text' + (cur.type === 'home' ? '.ph' : ''), label));
      back.disabled = pos <= 0; fwd.disabled = pos >= hist.length - 1;
    }
    function nav(state) {
      KB.hide();
      hist.splice(pos + 1); hist.push(state); pos = hist.length - 1;
      render();
    }
    function go(d) { if (pos + d < 0 || pos + d >= hist.length) return; Snd.click(); pos += d; render(); }
    Phone.setBack(null);

    function render() {
      paintUrl();
      page.innerHTML = '';
      page.scrollTop = 0;
      const st = hist[pos];
      Phone.setBack(pos > 0 ? () => go(-1) : null);
      if (st.type === 'home') return renderHome();
      if (st.type === 'cat') return renderCat(st.c);
      if (st.type === 'item') { const it = KNOW.find((x) => x.vi === st.it); return renderResults(L(it.vi, it.en), [it]); }
      renderQuery(st.q);
    }

    function renderHome() {
      const h1 = h('div.br-logo', h('span', { style: { color: '#4285f4' } }, 'T'), h('span', { style: { color: '#ea4335' } }, 'ì'), h('span', { style: { color: '#fbbc05' } }, 'm'), ' ', h('span', { style: { color: '#4285f4' } }, 'K'), h('span', { style: { color: '#34a853' } }, 'i'), h('span', { style: { color: '#ea4335' } }, 'ế'), h('span', { style: { color: '#fbbc05' } }, 'm'));
      const box = tap(h('div.br-homebox', '🔍 ', h('span', L('Bé muốn tìm gì?', 'What do you want to find?')), h('span.mic', '🎤')), () => edit());
      const cats = h('div.br-cats');
      KNOW_CATS.forEach((c) => cats.appendChild(tap(h('div.br-cat', { style: { background: c.bg } }, h('span', c.e), h('small', L(c.vi, c.en))), () => { Snd.click(); nav({ type: 'cat', c: c.c }); })));
      const tryIt = h('div.br-try');
      ['🐱 ' + L('con mèo', 'cat'), '🚒 ' + L('xe cứu hoả', 'fire truck'), '🌈 ' + L('cầu vồng', 'rainbow'), '🧮 2 + 3', '🦖 ' + L('khủng long', 'dinosaur'), '🍉 ' + L('dưa hấu', 'watermelon')]
        .forEach((t) => tryIt.appendChild(tap(h('button', t), () => nav({ type: 'q', q: t.replace(/^\S+\s/, '') }))));
      page.append(h('div.br-home', h1, box, h('div.br-sec', L('Khám phá', 'Explore')), cats, h('div.br-sec', L('Thử tìm', 'Try')), tryIt));
    }

    function renderCat(c) {
      const cat = KNOW_CATS.find((x) => x.c === c);
      const items = KNOW.filter((x) => x.c === c);
      page.append(h('div.br-head', { style: { background: cat.bg } }, h('span', cat.e), L(cat.vi, cat.en)));
      const grid = h('div.br-grid');
      items.forEach((it) => grid.appendChild(tap(h('div.br-tile', h('span', it.e), h('small', L(it.vi, it.en))), () => { Snd.click(); nav({ type: 'item', it: it.vi }); })));
      page.appendChild(grid);
      Voice.say(L(cat.vi, cat.en));
    }

    function renderQuery(q) {
      const f = fold(q);
      const m = tryMath(q);
      if (m) {
        page.append(h('div.res-meta', L('Kết quả cho', 'Results for') + ' "' + q + '"'));
        const a = Math.abs(m.v) <= 20 && Number.isInteger(m.v) && m.v >= 0 ? '🍎'.repeat(m.v) : '';
        page.append(h('div.card.math', h('div.math-expr', m.expr + ' ='), h('div.math-v', String(m.v)), a && h('div.math-apples', a)));
        Voice.say(m.expr.replace('×', L(' nhân ', ' times ')).replace('÷', L(' chia ', ' divided by ')).replace('+', L(' cộng ', ' plus ')).replace('-', L(' trừ ', ' minus ')) + L(' bằng ', ' equals ') + m.v);
        return;
      }
      if (/may gio|gio la|what time|time is it|thoi gian/.test(f)) {
        const d = new Date();
        page.append(h('div.res-meta', L('Kết quả cho', 'Results for') + ' "' + q + '"'), h('div.card.math', h('div.math-expr', '🕐 ' + L('Bây giờ là', 'It is now')), h('div.math-v', fmtTime(d)), h('div.math-apples', fmtDate(d))));
        Voice.say(L(`Bây giờ là ${d.getHours()} giờ ${d.getMinutes()} phút`, `It is ${d.getHours()} ${pad2(d.getMinutes())}`));
        return;
      }
      if (/thoi tiet|weather|troi mua/.test(f)) { Phone.openApp('weather'); return; }
      renderResults(q, searchKnow(q));
    }

    function renderResults(q, items, tabIdx = 0) {
      page.append(h('div.res-meta', L('Kết quả cho', 'Results for') + ' "' + q + '"'));
      const body = h('div.res-body');
      const TABS = [L('Tất cả', 'All'), L('Hình ảnh', 'Images'), 'Video', L('Tin tức', 'News')];
      const tabs = h('div.res-tabs');
      const paintTabs = () => { tabs.innerHTML = ''; TABS.forEach((t, i) => tabs.appendChild(tap(h('span' + (i === tabIdx ? '.on' : ''), t), () => { if (!items.length || i === tabIdx) return; Snd.click(); tabIdx = i; paintTabs(); show(); }))); };
      paintTabs();
      page.append(tabs, body);
      if (!items.length) {
        body.append(h('div.card.none', h('div.none-e', '🤔'), h('b', L('Không tìm thấy kết quả', 'No results found')), h('p', L('Bé thử tìm những từ này nhé:', 'Try these:'))));
        const tryIt = h('div.br-try');
        [...KNOW].sort(() => Math.random() - 0.5).slice(0, 6).forEach((it) => tryIt.appendChild(tap(h('button', it.e + ' ' + L(it.vi, it.en)), () => nav({ type: 'item', it: it.vi }))));
        body.append(tryIt);
        Voice.say(L('Không tìm thấy. Bé thử tìm từ khác nhé!', 'Nothing found. Try another word!'));
        return;
      }
      const top = items[0];
      const name = L(top.vi, top.en);
      const fact = L(top.fv, top.fe);
      const speak = () => Voice.say(name + '. ' + fact, { force: true });
      const related = KNOW.filter((x) => x.c === top.c && x !== top);
      const BG = ['#ffe9c7', '#d8f3ff', '#e5ffd8', '#ffe0ec', '#efe4ff', '#fff6c2'];
      const lightbox = (e, label) => {
        Snd.pop();
        const v = h('div.res-lightbox', h('div', e), h('b', label));
        tap(v, () => v.remove());
        root.appendChild(v);
        Voice.say(label);
      };

      function all() {
        body.append(h('div.card.know',
          h('div.know-pic', top.e),
          h('div.know-body', h('div.know-name', name), h('div.know-en', L(top.en, top.vi)), h('p', fact), tap(h('button.know-say', '🔊 ' + L('Nghe', 'Listen')), speak))));
        body.append(tap(h('div.res-sec.link', L('Hình ảnh', 'Images') + ' ›'), () => { tabIdx = 1; paintTabs(); show(); }));
        const imgs = h('div.res-imgs');
        top.s.split(' ').forEach((e, i) => imgs.appendChild(tap(h('div.res-img', { style: { background: BG[i % BG.length] } }, e), () => lightbox(e, name))));
        body.append(imgs);
        const site = fold(top.vi).replace(/ /g, '-');
        body.append(tap(h('div.res-link', h('div.res-host', '📚 bachkhoa-tre-em.vn › ' + site), h('div.res-title', name + ' – ' + L('Bách khoa cho bé', 'Kids Encyclopedia')), h('div.res-desc', fact)), () => article(top, name + ' – ' + L('Bách khoa cho bé', 'Kids Encyclopedia'), '📚')));
        body.append(tap(h('div.res-link', h('div.res-host', '🎬 video-be-hoc.vn › ' + site), h('div.res-title', L('Video: Bé học về ', 'Video: Learn about ') + name.toLowerCase()), h('div.res-desc', L('Xem video vui về ', 'Watch a fun video about ') + name.toLowerCase())), () => player(top)));
        body.append(tap(h('div.res-link', h('div.res-host', '📰 tin-tuc-be.vn › ' + site), h('div.res-title', L('Tin tức về ', 'News about ') + name.toLowerCase()), h('div.res-desc', newsOf(top)[0].t)), () => { tabIdx = 3; paintTabs(); show(); }));
        if (items.length > 1 || related.length) {
          body.append(h('div.res-sec', L('Mọi người cũng tìm', 'People also search for')));
          const more = h('div.br-try');
          (items.length > 1 ? items.slice(1, 7) : related.slice(0, 6)).forEach((it) => more.appendChild(tap(h('button', it.e + ' ' + L(it.vi, it.en)), () => nav({ type: 'item', it: it.vi }))));
          body.append(more);
        }
        speak();
      }
      function images() {
        const g = h('div.res-gallery');
        const pics = top.s.split(' ').map((e) => [e, name]).concat([[top.e, name]], related.map((x) => [x.e, L(x.vi, x.en)]));
        pics.forEach(([e, label], i) => g.appendChild(tap(h('div.res-img' + (i % 5 === 0 ? '.wide' : ''), { style: { background: BG[i % BG.length] } }, e, h('small', label)), () => lightbox(e, label))));
        body.append(g);
      }
      function videos() {
        const list = [top].concat(related.slice(0, 4));
        list.forEach((it, i) => body.append(tap(h('div.res-video',
          h('div.rv-thumb', { style: { background: BG[i % BG.length] } }, it.e, h('i', '▶'), h('small', '0:' + pad2(8 + i * 3))),
          h('div.rv-info', h('b', L('Bé học về ', 'Learn about ') + L(it.vi, it.en).toLowerCase()), h('small', 'Video Bé Học · ' + (12 + i * 7) + L(' N lượt xem', 'K views')))), () => player(it))));
      }
      function newsOf(it) {
        const n = L(it.vi, it.en).toLowerCase();
        return S.lang === 'en'
          ? [{ e: '🏫', t: `Kids at school learn all about the ${n} today`, d: '2h' }, { e: '🎨', t: `Coloring contest: draw your favorite ${n}!`, d: '5h' }, { e: '📖', t: `5 fun facts about the ${n} every kid should know`, d: '1d' }]
          : [{ e: '🏫', t: `Các bạn nhỏ hôm nay được học về ${n}`, d: '2 giờ' }, { e: '🎨', t: `Cuộc thi vẽ: Bé vẽ ${n} thật đẹp`, d: '5 giờ' }, { e: '📖', t: `5 điều thú vị về ${n} bé nên biết`, d: '1 ngày' }];
      }
      function news() {
        newsOf(top).forEach((n, i) => body.append(tap(h('div.res-news', h('div', h('small', '📰 ' + L('Tin Bé Vui', 'Kids News') + ' · ' + n.d), h('b', n.t)), h('div.rn-pic', { style: { background: BG[i] } }, i ? n.e : top.e)), () => article(top, n.t, n.e))));
      }
      function show() {
        body.innerHTML = '';
        Voice.stop();
        [all, images, videos, news][tabIdx]();
      }
      show();
    }

    // trình phát "video": hình động + lời kể + phụ đề
    function player(it) {
      Snd.click(); KB.hide();
      const name = L(it.vi, it.en), fact = L(it.fv, it.fe);
      const parts = [name + '!'].concat(fact.split(/(?<=[.!?])\s+/));
      const DUR = 3500 * parts.length;
      let t0 = performance.now(), acc = 0, playing = true, raf = 0, lastPart = -1;
      const stage = h('div.vp-stage', h('div.vp-big', it.e), h('div.vp-orbit', ...it.s.split(' ').map((e) => h('span', e))));
      const sub = h('div.vp-sub');
      const bar = h('i'), timeEl = h('small');
      const playBtn = h('button.vp-play', '⏸');
      const box = h('div.vp', h('div.vp-top', tap(h('button', '✕'), () => close()), h('b', L('Bé học về ', 'Learn about ') + name.toLowerCase())), stage, sub, h('div.vp-ctl', playBtn, h('div.vp-bar', bar), timeEl));
      tap(playBtn, () => { if (!playing && acc >= DUR) acc = 0; playing = !playing; Snd.click(); if (playing) { t0 = performance.now(); lastPart = -1; } else { acc += performance.now() - t0; Voice.stop(); } playBtn.textContent = playing ? '⏸' : '▶'; stage.classList.toggle('paused', !playing); });
      function frame() {
        const el = acc + (playing ? performance.now() - t0 : 0);
        const p = Math.min(1, el / DUR);
        bar.style.width = p * 100 + '%';
        const sec = Math.floor(el / 1000);
        timeEl.textContent = '0:' + pad2(Math.min(sec, Math.ceil(DUR / 1000)));
        const part = Math.min(parts.length - 1, Math.floor(el / 3500));
        if (playing && part !== lastPart) { lastPart = part; sub.textContent = parts[part]; Voice.say(parts[part], { force: true }); }
        if (p >= 1 && playing) { playing = false; acc = DUR; playBtn.textContent = '↺'; stage.classList.add('paused'); }
        raf = requestAnimationFrame(frame);
      }
      function close() { cancelAnimationFrame(raf); Voice.stop(); box.remove(); Phone.setBack(prevBack); }
      const prevBack = Phone.back;
      Phone.setBack(close);
      root.appendChild(box);
      frame();
    }

    function article(it, title, ic) {
      Snd.click();
      Voice.stop();
      page.innerHTML = '';
      page.scrollTop = 0;
      Phone.setBack(() => render());
      page.append(h('div.art',
        h('div.art-top', ic + ' ' + L('Bách khoa cho bé', 'Kids Encyclopedia')),
        h('h2', title),
        h('div.art-hero', it.e),
        h('p', L(it.fv, it.fe)),
        h('div.art-row', ...it.s.split(' ').map((e) => h('span', e))),
        tap(h('button.know-say', '🔊 ' + L('Đọc cho bé nghe', 'Read to me')), () => Voice.say(title + '. ' + L(it.fv, it.fe), { force: true })),
        tap(h('button.art-back', '‹ ' + L('Quay lại kết quả', 'Back to results')), () => render())));
    }

    if (arg && arg.q) nav({ type: 'q', q: arg.q });
    else if (arg && arg.focus) { nav({ type: 'home' }); setTimeout(() => edit(), 250); }
    else nav({ type: 'home' });
    return () => {};
  },
});
