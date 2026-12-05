// Giao diện, điều khiển, vòng lặp ván chơi. Chủ phòng / chơi với máy: chạy engine.js tại máy; khách: chỉ hiển thị trạng thái chủ phòng gửi về
// (vị trí của mình thì tự đi trên máy cho mượt rồi gửi lên).
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const UI = (() => {
  const E = GHEngine, M = GHMap, C = E.C;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
  };
  const setup = Object.assign({ name: '', role: 'h', n: 8, g: 2, min: 7 }, store.get('ghosthunt.setup', {}));
  const saveSetup = () => store.set('ghosthunt.setup', setup);
  const TOUCH = matchMedia('(pointer: coarse)').matches;
  document.body.classList.toggle('touch', TOUCH);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BOT_NAMES = ['Tuấn', 'Hoa', 'Minh', 'Lan', 'Hùng', 'Thảo', 'Quân', 'Vy', 'Bảo', 'Ngọc', 'Khoa', 'Trang'];

  // ── màn hình, hộp thoại, thông báo ──
  let scr = 'scrMenu';
  function show(id) { for (const s of document.querySelectorAll('.scr')) s.hidden = s.id !== id; scr = id; }
  function dialog(emoji, title, msg, btns, extra) {
    $('dlgEmo').textContent = emoji; $('dlgTtl').textContent = title; $('dlgMsg').innerHTML = msg || '';
    const ex = $('dlgExtra'); ex.innerHTML = ''; if (extra) ex.appendChild(extra);
    const bx = $('dlgBtns'); bx.innerHTML = '';
    (btns || []).forEach(([label, fn], i) => {
      const b = document.createElement('button'); b.className = 'btn' + (i === btns.length - 1 && btns.length > 1 ? ' go' : '');
      b.textContent = label; b.onclick = () => { hideDialog(); if (fn) fn(); Sound.play('click'); }; bx.appendChild(b);
    });
    $('dlg').hidden = false; unlock();
  }
  function hideDialog() { $('dlg').hidden = true; }
  function toast(msg, ms = 2600) {
    const d = document.createElement('div'); d.innerHTML = msg; $('toasts').appendChild(d);
    setTimeout(() => d.remove(), ms);
  }

  // ── menu ──
  function applyLang() {
    document.documentElement.lang = LANG;
    document.title = t('title');
    $('bLang').textContent = t('lang');
    $('mTitle').textContent = t('title'); $('mSub').textContent = t('sub'); $('mNameLbl').textContent = t('name'); $('mName').placeholder = t('namePh');
    $('mOnline').textContent = '🌐 ' + t('online'); $('mBots').textContent = '🤖 ' + t('playBots'); $('mHelp').textContent = '📖 ' + t('howTo');
    $('suTitle').textContent = t('playBots'); $('suRoleLbl').textContent = t('role');
    const rb = $('suRole').children; rb[0].textContent = t('roleH'); rb[1].textContent = t('roleG'); rb[2].textContent = t('roleR');
    $('suNLbl').textContent = $('lbNLbl').textContent = t('players'); $('suGLbl').textContent = $('lbGLbl').textContent = t('ghostsN'); $('suTLbl').textContent = $('lbTLbl').textContent = t('minutes');
    $('suStart').textContent = t('start'); $('suBack').textContent = t('back');
    $('hpTitle').textContent = t('howTo'); $('hpBack').textContent = t('back'); $('hpKeysH').textContent = '🔦 ' + t('keysH'); $('hpKeysG').textContent = '👻 ' + t('keysG');
    $('hpList').innerHTML = t('help').map(([e, h, p]) => `<div class="hrow"><div class="e">${e}</div><div><b>${h}</b><p>${p}</p></div></div>`).join('');
    $('lbCodeTip').textContent = t('roomCode'); $('lbCopy').textContent = t('copyLink'); $('lbShare').textContent = t('share'); $('lbNote').textContent = t('fileNote');
    $('lbNameLbl').textContent = t('name'); $('lbStart').textContent = t('start'); $('lbLeave').textContent = t('leave');
    const pb = $('lbPref').children; pb[0].textContent = t('roleH'); pb[1].textContent = t('roleR'); pb[2].textContent = t('roleG');
    $('miniClose').textContent = t('mClose'); $('bFearLbl').textContent = t('fear'); $('bBatLbl').textContent = t('battery'); $('bHpLbl').textContent = t('hp');
    renderSetup();
    if (typeof Net !== 'undefined') Net.refresh();
    if (running) buildActs();
  }
  function renderSetup() {
    for (const b of $('suRole').children) b.classList.toggle('on', b.dataset.v === setup.role);
    setup.n = clamp(setup.n, 4, 10); setup.g = clamp(setup.g, 1, Math.min(3, setup.n - 2));
    $('suN').textContent = setup.n; $('suG').textContent = setup.g; $('suT').textContent = setup.min + ' ' + t('min');
  }
  const myName = () => (setup.name || '').trim();
  function setName(v) { setup.name = v; saveSetup(); if (document.activeElement !== $('mName')) $('mName').value = v; }
  let audioOk = false;
  function unlock() { if (!audioOk) { audioOk = true; Sound.unlock(); } }
  function wireMenu() {
    $('mName').value = setup.name;
    $('mName').oninput = () => { setup.name = $('mName').value.replace(/\s+/g, ' ').slice(0, 14); saveSetup(); };
    $('mOnline').onclick = () => { unlock(); Sound.play('click'); Net.onlineMenu(); };
    $('mBots').onclick = () => { unlock(); Sound.play('click'); show('scrSetup'); renderSetup(); };
    $('mHelp').onclick = () => { unlock(); Sound.play('click'); show('scrHelp'); };
    $('hpBack').onclick = $('suBack').onclick = () => { Sound.play('click'); show('scrMenu'); };
    for (const b of $('suRole').children) b.onclick = () => { setup.role = b.dataset.v; saveSetup(); renderSetup(); Sound.play('select'); };
    const st = (k, d) => () => { if (k === 'min') setup.min = [5, 7, 10][clamp([5, 7, 10].indexOf(setup.min) + d, 0, 2)]; else setup[k] += d; renderSetup(); saveSetup(); Sound.play('click'); };
    $('suNm').onclick = st('n', -1); $('suNp').onclick = st('n', 1); $('suGm').onclick = st('g', -1); $('suGp').onclick = st('g', 1); $('suTm').onclick = st('min', -1); $('suTp').onclick = st('min', 1);
    $('suStart').onclick = () => { unlock(); startSolo(); };
    $('bLang').onclick = () => { setLang(LANG === 'vi' ? 'en' : 'vi'); applyLang(); Sound.play('click'); };
    $('bSound').onclick = () => { unlock(); const on = Sound.toggle(); $('bSound').textContent = on ? '🔊' : '🔇'; if (on && running) Sound.ambient(0.22); };
    $('bSound').textContent = Sound.on ? '🔊' : '🔇';
    $('bFull').onclick = () => {
      const d = document, el = d.documentElement;
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (el.requestFullscreen || el.webkitRequestFullscreen || (() => {})).call(el);
    };
    if (!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen)) $('bFull').hidden = true;
    $('bBack').onclick = e => {
      if (!running && !Net.on()) return; // về trang chủ
      e.preventDefault();
      if (Net.on()) Net.askLeave();
      else dialog('🚪', t('exit'), t('exitMsg'), [[t('stay'), null], [t('exitYes'), () => toMenu()]]);
    };
  }
  function botNames(taken) {
    const low = taken.map(x => x.toLowerCase());
    return BOT_NAMES.filter(x => !low.includes(x.toLowerCase())).sort(() => Math.random() - 0.5);
  }
  function startSolo() {
    const nm = myName() || (LANG === 'vi' ? 'Bạn' : 'You');
    const role = setup.role;
    const players = [{ name: nm, cid: 'me', ghost: role === 'g', hunter: role === 'h' }];
    const names = botNames([nm]);
    for (let i = 1; i < setup.n; i++) players.push({ name: names[i - 1] || 'Bot ' + i, bot: true });
    startGame({ players, ghosts: setup.g, minutes: setup.min }, 'solo', 'me');
  }

  // ── ván chơi ──
  let mode = null, G = null, S = null, Sa = null, Sb = null, tA = 0, tB = 0, myId = -1, myCid = null;
  let me = null, running = false, raf = 0, last = 0, acc = 0, lastSend = 0, lastSnap = 0, hudT = 0;
  let mini = null, holdTg = null, mapOpen = false, overShown = false, idleT = 0, afkOn = false, shake = 0, stepT = 0, heartT = 0, vibT = 0, otherStepT = {};
  const keys = {}; let joy = null, look = null;

  function myP() { return S && S.P[myId]; }
  async function startGame(opt, m, cid) {
    mode = m; myCid = cid;
    G = E.newGame(opt);
    myId = G.players.find(p => p.cid === cid).id;
    S = E.snap(G);
    await begin();
  }
  let starting = false;
  async function begin() {
    if (starting) return;
    starting = true;
    hideDialog(); $('over').hidden = true;
    overShown = false; idleT = 0; afkOn = false; mini = null; holdTg = null; mapOpen = false; shake = 0; hudT = 0; humT = 0; sendN = 0;
    for (const k in hudCache) delete hudCache[k];
    $('mapOv').hidden = true; $('hMini').hidden = false;
    const ok = await View.init($('cv'));
    starting = false;
    if (!ok) { dialog('😕', t('loadFail'), t('needThree'), [[t('menu'), () => toMenu()]]); return; }
    const P = myP(); if (!P) return; // đã rời ván trong lúc đang nạp
    me = { x: P.x, z: P.z, yaw: P.y, pitch: 0, fl: true, jy: 0, vy: 0, air: false };
    View.reset();
    for (const s of document.querySelectorAll('.scr')) s.hidden = true; scr = 'game';
    $('hud').hidden = false; document.body.classList.add('playing');
    buildActs(); View.resize();
    // giới thiệu vai
    const g = P.tm === 'g';
    $('introEmo').textContent = g ? '👻' : '🔦'; $('introTtl').textContent = g ? t('roleIsG') : t('roleIsH'); $('introGoal').textContent = g ? t('goalG') : t('goalH');
    $('introKeys').textContent = TOUCH ? '' : g ? t('keysG') : t('keysH');
    $('intro').hidden = false; setTimeout(() => { $('intro').hidden = true; }, 4200);
    Sound.play('start'); Sound.ambient(0.22); setTimeout(() => Sound.narrate(g ? 'intro_g' : 'intro_h'), 700);
    if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function stopGame() {
    running = false; cancelAnimationFrame(raf);
    $('hud').hidden = true; $('intro').hidden = true; $('over').hidden = true; $('mini').hidden = true; $('jump').hidden = true;
    document.body.classList.remove('playing');
    Sound.stopLoops(); Sound.stopVoice(); Sound.ghosts([]);
    if (document.pointerLockElement) document.exitPointerLock();
    G = null; S = Sa = Sb = null; mode = null; mini = null; statics.length = 0;
  }
  function toMenu() { stopGame(); show('scrMenu'); }
  function hostGame() { return mode === 'host' ? G : null; }
  // khách nhận trạng thái
  const statics = []; // [id] → { n, cid, s8 } từ bản snap đầy đủ gần nhất
  function guestSnap(s, cid) {
    for (const p of s.P) {
      if (p.n !== undefined) statics[p.id] = { n: p.n, cid: p.cid, s8: p.s8 };
      else if (statics[p.id]) Object.assign(p, statics[p.id]);
      else return; // mới vào / vừa nối lại: chờ bản đầy đủ (mỗi giây có một bản)
    }
    Sa = Sb; tA = tB; Sb = s; tB = performance.now();
    if (!running || mode !== 'guest') {
      S = s;
      if (starting && mode === 'guest') return;
      const p = s.P.find(q => q.cid === cid); if (!p) return;
      mode = 'guest'; myCid = cid; myId = p.id; Sa = null;
      begin();
      return;
    }
    S = s;
  }
  function guestEv(list) { for (const e of list) onEv(e); }
  function hostGuestMsg(p, d) {
    if (!G) return;
    if (d.t === 'in') E.setInput(G, p.id, d);
    else if (d.t === 'act') E.act(G, p.id, d.a);
    else if (d.t === 'afk') p.afk = !!d.on;
  }
  const doAct = a => { if (mode === 'guest') Net.sendAct(a); else if (G) E.act(G, myId, a); };
  const isOver = () => !!(S && S.ph === 'over');

  // ── vòng lặp ──
  function loop(ts) {
    if (!running) return;
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    if (!S) return;
    const P = myP(); if (!P) return;
    const free = canMove(P);
    if (free) moveMe(dt, P);
    else if (P.st === 'down' || P.ban > 0 || P.b) { me.x = P.x; me.z = P.z; }
    jumpTick(dt, P);
    if (Math.hypot(P.x - me.x, P.z - me.z) > 4) { me.x = P.x; me.z = P.z; } // máy chủ không nhận bước nhảy xa: kéo về
    if (mode !== 'guest') hostSim(dt, ts);
    else {
      if (ts - lastSend > 66) { lastSend = ts; Net.sendIn({ x: me.x, z: me.z, jy: me.jy, yaw: me.yaw, pitch: me.pitch, fl: me.fl }); }
    }
    // khi máy chơi thay: hướng nhìn theo máy
    if (P.b) { me.yaw = P.y; }
    afkTick(dt, P);
    const R = mode === 'guest' ? interp() : S;
    const meV = Object.assign({}, P, { x: me.x, z: me.z, jy: me.jy, air: me.air, y: me.yaw, pi: me.pitch, fl: me.fl ? 1 : 0, mv: free && moving ? 1 : 0, shake });
    shake = Math.max(0, shake - dt * 2);
    View.frame(R, meV, ts / 1000, dt);
    audioTick(dt, P, R);
    hudT -= dt; if (hudT <= 0) { hudT = 0.1; interactTick(P); hud(P); }
    if (isOver() && !overShown) { overShown = true; setTimeout(showOver, 1800); }
  }
  // chạy luật (chủ phòng / chơi với máy)
  function hostSim(dt, ts) {
    E.setInput(G, myId, { x: me.x, z: me.z, jy: me.jy, yaw: me.yaw, pitch: me.pitch, fl: me.fl });
    acc += dt; while (acc >= 1 / 30) { E.step(G, 1 / 30); acc -= 1 / 30; }
    if (G.ev.length) { const ev = G.ev.splice(0); for (const e of ev) onEv(e); if (mode === 'host') Net.sendEv(ev); }
    S = E.snap(G);
    if (mode === 'host' && ts - lastSnap > 70) { lastSnap = ts; Net.sendSnap(sendN++ % 14 === 0 || S.ph === 'over' ? S : slim(S)); }
  }
  let sendN = 0;
  const slim = s => Object.assign({}, s, { P: s.P.map(p => { const q = Object.assign({}, p); delete q.n; delete q.cid; delete q.s8; return q; }) });
  // tab bị ẩn: trình duyệt dừng requestAnimationFrame → chủ phòng vẫn phải chạy ván cho mọi người; ai cũng vẫn đếm AFK
  let bgLast = 0;
  setInterval(() => {
    const now = performance.now(), dt = Math.min(1, (now - (bgLast || now)) / 1000); bgLast = now;
    if (!document.hidden || !running || !S) return;
    last = now;
    if (mode !== 'guest' && G) hostSim(dt, now);
    const P = myP(); if (P) afkTick(dt, P);
  }, 50);
  function interp() {
    if (!Sa || !Sb) return Sb;
    const k = clamp((performance.now() - tB) / Math.max(30, tB - tA), 0, 1);
    const P = Sb.P.map(p => {
      const q = Sa.P[p.id]; if (!q || Math.hypot(q.x - p.x, q.z - p.z) > 4) return p;
      return Object.assign({}, p, { x: q.x + (p.x - q.x) * k, z: q.z + (p.z - q.z) * k, jy: (q.jy || 0) + ((p.jy || 0) - (q.jy || 0)) * k, y: q.y + E.angDiff(q.y, p.y) * k });
    });
    return Object.assign({}, Sb, { P });
  }
  function canMove(P) {
    return S.ph === 'play' && !mini && !mapOpen && !P.b && P.st !== 'down' && !(P.ban > 0) && !(P.stn > 0) && $('intro').hidden;
  }
  let moving = false;
  function moveMe(dt, P) {
    let x = 0, y = 0;
    if (keys.a) x -= 1; if (keys.d) x += 1; if (keys.w || keys.arrowup) y -= 1; if (keys.s || keys.arrowdown) y += 1;
    if (keys.arrowleft) me.yaw += dt * 2.4; if (keys.arrowright) me.yaw -= dt * 2.4;
    if (joy) { x += joy.dx; y += joy.dy; }
    const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; }
    moving = d > 0.1;
    if (!moving) return;
    const g = P.tm === 'g', r = M.roomAt(me.x, me.z), lit = r >= 0 && S.lit[r] & 1;
    const sp = g ? (P.bm ? C.G_BEAM_SPEED : lit ? C.G_LIT_SPEED : C.G_SPEED) : P.st === 'lost' ? C.LOST_SPEED : C.H_SPEED;
    const s = Math.sin(me.yaw), c = Math.cos(me.yaw);
    // y âm = tiến (theo hướng nhìn), x = bước ngang
    const dx = (y * s + x * c) * sp * dt, dz = (y * c - x * s) * sp * dt;
    const opt = g ? { ghost: true, phase: P.ph > 0 } : { closed: i => !!S.dr[i], top: me.jy + 0.05 };
    [me.x, me.z] = M.move(me.x, me.z, dx, dz, C.RAD, opt);
  }

  // nhảy (thợ săn): lên cao ~1 m, đủ để nhảy lên bàn, quầy / băng qua bàn; ma thì vốn bay sẵn
  const JUMP_V = 5.2, GRAVITY = 13;
  function jump() {
    const P = myP(); if (!P || P.tm !== 'h' || me.air || !canMove(P)) return;
    poke(); me.vy = JUMP_V; me.air = true; Sound.play('step');
  }
  function jumpTick(dt, P) {
    if (P.tm !== 'h' || P.st === 'down' || P.b) { me.jy = 0; me.vy = 0; me.air = false; return; }
    const ground = M.groundAt(me.x, me.z, C.RAD);
    if (!me.air && me.jy > ground) me.air = true; // bước ra khỏi mép bàn: rơi xuống
    if (!me.air) { me.jy = ground; return; }
    me.vy -= GRAVITY * dt; me.jy += me.vy * dt;
    if (me.jy <= ground && me.vy <= 0) { me.jy = ground; me.vy = 0; me.air = false; Sound.play('step'); }
  }

  // ── tương tác ──
  let cur = null, scareOk = false;
  function interactTick(P) {
    const L = E.fromSnap(S), pp = L.players[myId];
    pp.x = me.x; pp.z = me.z; const r = M.roomAt(me.x, me.z); pp.inLit = r >= 0 && !!(S.lit[r] & 1);
    const T = S.ph === 'play' && !P.b ? E.targets(L, pp) : [];
    cur = T[0] || null;
    scareOk = P.tm === 'g' && !!E.scareTarget(L, pp) && P.cd.scare <= 0;
    // đang giữ mà mục tiêu biến mất → thôi giữ
    if (holdTg && !T.some(x => x.tg === holdTg)) { doAct({ k: 'hold', tg: null }); holdTg = null; }
    const pr = $('prompt');
    if (!cur || mini) { pr.hidden = true; } else {
      pr.hidden = false; pr.classList.toggle('need', cur.kind === 'need');
      const txt = cur.tg === 'brk' ? t('pBrk') : cur.kind === 'need' ? t('pNeed') : cur.tg.startsWith('sw') ? t('pSw') : cur.tg === 'alt' ? t('pAlt') : cur.tg.startsWith('rev') ? t('pRev') : cur.tg.startsWith('sp') ? t('pSearch')
        : cur.tg.startsWith('tal') ? (cur.tal === 'puz' ? t('pPuz') : cur.tal === 'duo' ? t('pDuo') : t('pTal')) : cur.ab === 'sabo' ? t('pSabo') : cur.ab === 'door' ? t('pDoor') : cur.ab === 'hide' ? t('pHide') : '';
      $('promptTxt').textContent = txt;
      $('promptKey').textContent = TOUCH ? '✋' : 'E';
      $('promptKey').hidden = cur.kind === 'need' || (cur.kind === 'ghost' && P.cd[cur.ab] > 0);
      const need = cur.kind === 'hold' ? (cur.tg.startsWith('rev') ? C.HOLD.rev : cur.tg.startsWith('sp') ? C.HOLD.sp : cur.tal === 'duo' ? C.HOLD.duo : C.HOLD.tal) : 0;
      pr.querySelector('.pbar').hidden = !(need && P.ho === cur.tg);
      $('promptBar').style.width = need ? Math.min(100, P.hp2 / need * 100) + '%' : '0';
      if (cur.kind === 'ghost' && P.cd[cur.ab] > 0) $('promptTxt').textContent = txt + ` (${Math.ceil(P.cd[cur.ab])}s)`;
    }
    const cr = $('cross'); cr.className = 'cross' + (scareOk ? ' scare' : cur && cur.kind !== 'need' ? ' hot' : '');
  }
  function useDown() {
    const P = myP(); if (!P || !cur || !canMove(P) && !(P.st === 'lost')) return;
    poke();
    switch (cur.kind) {
      case 'mini': openMini(cur); break;
      case 'hold': holdTg = cur.tg; doAct({ k: 'hold', tg: cur.tg }); break;
      case 'tap': doAct({ k: 'place' }); break;
      case 'ghost': if (P.cd[cur.ab] <= 0) doAct({ k: cur.ab, tg: cur.tg }); break;
      case 'need': Sound.play('wrong'); break;
    }
  }
  function useUp() { if (holdTg) { doAct({ k: 'hold', tg: null }); holdTg = null; } }
  function abil(k) {
    const P = myP(); if (!P || S.ph !== 'play' || P.b) return;
    poke();
    if (P.tm === 'h') {
      if (P.st !== 'ok') return;
      if (k === 'fl') { me.fl = !me.fl; Sound.play('tick'); }
      else if (k === 'flash') { if (P.cam > 0) doAct({ k: 'flash' }); else Sound.play('wrong'); }
    } else {
      if (P.ban > 0) return;
      if (k === 'scare') { if (scareOk) doAct({ k: 'scare' }); }
      else if (k === 'fake' || k === 'phase') { if (P.cd[k] <= 0) doAct({ k }); }
    }
  }

  // ── nút bấm ──
  function buildActs() {
    const P = myP(); if (!P) return;
    const box = $('acts'); box.innerHTML = '';
    const mk = (id, emo, lbl, key, cls = '') => { const b = document.createElement('button'); b.id = id; b.className = cls; b.innerHTML = `${emo}<small>${lbl}</small>${TOUCH ? '' : `<kbd>${key}</kbd>`}<div class="cd"></div><div class="cdn"></div>`; box.appendChild(b); return b; };
    const tapBtn = (b, fn) => b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlock(); fn(); });
    if (P.tm === 'h') {
      const u = mk('aUse', '✋', t('use'), 'E', 'main use');
      u.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); unlock(); useDown(); });
      u.addEventListener('pointerup', useUp); u.addEventListener('pointercancel', useUp); u.addEventListener('pointerleave', useUp);
      tapBtn(mk('aFlash', '📷', t('camera'), 'Q'), () => abil('flash'));
      tapBtn(mk('aFl', '🔦', t('flashlight'), 'F'), () => abil('fl'));
      if (TOUCH) tapBtn(mk('aJump', '⤴️', t('jump'), 'Space'), jump); // máy tính nhảy bằng Space, không cần nút
    } else {
      tapBtn(mk('aScare', '😱', t('scare'), 'Space', 'main'), () => abil('scare'));
      tapBtn(mk('aUse', '⚡', t('use'), 'E', 'use'), useDown);
      tapBtn(mk('aFake', '🔊', t('fake'), '1'), () => abil('fake'));
      tapBtn(mk('aPhase', '🌫️', t('phase'), '2'), () => abil('phase'));
    }
    tapBtn(mk('aMap', '🗺️', t('map'), 'M'), toggleMap);
    $('bFear').hidden = $('bBat').hidden = P.tm !== 'h'; $('bHp').hidden = P.tm !== 'g';
  }
  function setCd(id, v, max, extraOff) {
    const b = $(id); if (!b) return;
    const key = Math.ceil(v * 5) + '|' + !!extraOff; if (hudCache['cd' + id] === key) return; hudCache['cd' + id] = key;
    b.querySelector('.cd').style.setProperty('--p', (max ? clamp(v / max, 0, 1) * 100 : 0) + '%');
    const n = b.querySelector('.cdn'); n.textContent = v > 0 ? Math.ceil(v) : '';
    b.disabled = v > 0 || !!extraOff;
  }

  // ── HUD ──
  const hudCache = {};
  const put = (id, prop, v) => { const k = id + prop; if (hudCache[k] === v) return; hudCache[k] = v; const el = $(id); if (!el) return; if (prop === 'w') el.style.width = v; else if (prop === 'bg') el.style.background = v; else if (prop === 'cls') el.className = v; else el[prop] = v; };
  function fmt(s) { s = Math.max(0, Math.ceil(s)); return `${(s / 60) | 0}:${String(s % 60).padStart(2, '0')}`; }
  function hud(P) {
    const left = S.dur - S.t, g = P.tm === 'g';
    put('hTime', 'textContent', (left < 60 ? '🌅 ' : '🌙 ') + fmt(left)); put('hTime', 'cls', 'chip' + (left < 60 && !g ? ' warn' : ''));
    let lit = 0, carried = 0; for (const v of S.lit) if (v & 1) lit++; for (const x of S.tal) if (x[2] === 'carried') carried++;
    put('hLights', 'textContent', S.br ? `💡 ${lit}/${S.lit.length}` : '🔌 ' + t('breakerOff'));
    put('hTals', 'textContent', `📜 ${S.alt[0]}/5` + (carried ? ` (+${carried})` : ''));
    const rit = S.alt[0] >= 5; put('hRitual', 'hidden', !rit);
    if (rit) { const sh = !!(S.lit[M.ROOM_ID.shrine] & 1); put('hRitualLbl', 'textContent', '🕯️ ' + t('ritualLbl') + ' · ' + (sh ? t('ritualGo') : t('ritualNeedLight'))); put('hRitualBar', 'w', Math.round(S.alt[1] * 100) + '%'); }
    const r = M.roomAt(me.x, me.z); put('hRoom', 'textContent', (r >= 0 ? t('rooms')[r] : t('corridor')) + (r >= 0 && S.lit[r] & 1 ? ' 💡' : ''));
    if (!g) {
      put('bFearI', 'w', P.f + '%'); put('bBatI', 'w', P.bat + '%');
      put('hInv', 'innerHTML', `<span>📷×${P.cam}</span>`);
      put('hCarry', 'hidden', P.c < 0); put('hCarry', 'textContent', '📜 ' + t('carrying'));
      // viền tối: đỏ dần theo nỗi sợ; ngất thì tối đỏ, hồn lạc thì xanh lạnh (không dùng CSS filter trên canvas — rất nặng)
      const f = Math.round(P.f / 4) * 4;
      put('vig', 'cls', 'vig');
      put('vig', 'bg', P.st === 'down' ? 'radial-gradient(ellipse at center, rgba(40,0,0,.45) 0%, rgba(20,0,0,.92) 100%)'
        : P.st === 'lost' ? 'radial-gradient(ellipse at center, rgba(40,80,160,.18) 30%, rgba(10,30,90,.8) 100%)'
        : `radial-gradient(ellipse at center, transparent ${45 - f * 0.2}%, rgba(${Math.round(f * 1.6)},0,0,${(0.7 + f * 0.002).toFixed(2)}) 100%)`);
      setCd('aFlash', P.cd.flash || 0, 1, P.cam <= 0 || P.st !== 'ok');
      const fb = $('aFl'); if (fb) fb.classList.toggle('on', me.fl);
      const ub = $('aUse'); if (ub) ub.disabled = !cur || cur.kind === 'need';
    } else {
      put('bHpI', 'w', P.hp + '%'); put('hInv', 'innerHTML', ''); put('hCarry', 'hidden', true);
      put('vig', 'cls', 'vig ghostv'); put('vig', 'bg', '');
      setCd('aScare', P.cd.scare, C.CD.scare, !scareOk && P.cd.scare <= 0); setCd('aFake', P.cd.fake, C.CD.fake); setCd('aPhase', P.cd.phase, C.CD.phase);
      const ub = $('aUse'); if (ub) { const ab = cur && cur.kind === 'ghost' ? cur.ab : null; ub.firstChild.textContent = ab === 'door' ? '🚪' : ab === 'hide' ? '🌀' : '⚡'; ub.querySelector('small').textContent = ab ? t(ab) : t('use'); setCd('aUse', ab ? P.cd[ab] : 0, ab ? C.CD[ab] : 1, !ab); }
    }
    // lớp trạng thái
    const so = $('stateOv'); let big = '', txt = '';
    if (S.ph === 'play') {
      if (P.st === 'down') { big = '😵'; txt = t('downMsg') + ` · ${Math.max(0, Math.ceil(C.DOWN_LOST - P.dT))}s`; }
      else if (P.ban > 0) { big = '✨'; txt = t('banMsg') + ` ${Math.ceil(P.ban)}s`; }
      else if (P.stn > 0) { big = '📸'; txt = t('stunMsg'); }
    }
    put('stateOv', 'hidden', !big); put('stateOv', 'cls', 'state' + (g ? ' ghost' : '')); put('stateBig', 'textContent', big); put('stateTxt', 'textContent', txt);
    put('lockTip', 'hidden', TOUCH || !!document.pointerLockElement || !!mini || mapOpen || S.ph !== 'play' || !$('intro').hidden); put('lockTip', 'textContent', t('clickToPlay'));
    if (mapOpen) drawMap(P, $('mapOv'), false); else drawMap(P, $('hMini'), true);
  }
  function paintTalk(names) { $('hTalk').textContent = names.length ? '🎙️ ' + names.join(', ') : ''; }

  // ── âm thanh trong ván ──
  let humT = 0, nearest = 99;
  function audioTick(dt, P, R) {
    Sound.setListener(me.x, me.z, me.yaw);
    humT -= dt; const humNow = humT <= 0; if (humNow) humT = 0.1;
    if (S.ph !== 'play') { if (humNow) Sound.ghosts([]); return; }
    if (P.tm === 'h') {
      if (humNow) {
        const list = []; nearest = 99;
        for (const q of R.P) if (q.tm === 'g' && !(q.ban > 0)) { const d = Math.hypot(q.x - me.x, q.z - me.z); nearest = Math.min(nearest, d); if (d < 14) list.push({ id: q.id, x: q.x, z: q.z, near: 1 - d / 14 }); }
        Sound.ghosts(list);
      }
      vibT -= dt; if (nearest < 3 && vibT <= 0 && navigator.vibrate) { vibT = 1.2; try { navigator.vibrate(60); } catch (e) {} }
      if (P.st !== 'down' && P.f > 40) { heartT -= dt; if (heartT <= 0) { heartT = 1.15 - P.f / 100 * 0.6; Sound.play('heart', 0.08 + P.f / 400); } }
      if (moving && P.st === 'ok') { stepT -= dt; if (stepT <= 0) { stepT = 0.45; Sound.play('step'); } }
    } else if (humNow) Sound.ghosts([]);
    // tiếng chân người khác
    for (const q of R.P) {
      if (q.id === myId || q.tm !== 'h' || !q.mv || q.st === 'down') continue;
      const d = Math.hypot(q.x - me.x, q.z - me.z); if (d > 12) continue;
      otherStepT[q.id] = (otherStepT[q.id] || 0) - dt;
      if (otherStepT[q.id] <= 0) { otherStepT[q.id] = 0.47; Sound.play('step', q.x, q.z, 0.25); }
    }
  }

  // ── sự kiện ──
  function onEv(e) {
    const P = myP(); if (!P) return;
    const H = P.tm === 'h';
    switch (e.k) {
      case 'scare':
        if (e.v === myId) { jumpscare(e.big); mini && closeMini(); useUp(); }
        else if (e.g === myId) Sound.play('gScare');
        else Sound.play('scare', e.x, e.z);
        break;
      case 'down': if (e.v !== myId) Sound.play('down', e.x, e.z); break;
      case 'rev': if (e.v === myId || e.by === myId) Sound.play('rev'); break;
      case 'lit': { const s = M.SWITCHES[e.r]; Sound.play('lit', s.x, s.z); if (e.by === myId) Sound.play('good'); break; }
      case 'sabo': { const s = M.SWITCHES[e.r]; Sound.play('sabo', s.x, s.z); break; }
      case 'brk': Sound.play('breaker'); break;
      case 'door': { const [x, y] = M.DOORS[e.d], c = M.center(x, y); Sound.play('door', c.x, c.z); break; }
      case 'fake': if (H || e.g === myId) Sound.play('fake', e.x, e.z); break;
      case 'flash': {
        const d = Math.hypot(e.x - me.x, e.z - me.z);
        if (e.by === myId) whiteFlash();
        if (d < 25) { Sound.play('flash'); View.flashAt(e.x, e.z); }
        break;
      }
      case 'ban':
        if (e.g === myId) Sound.play('banMe'); else Sound.play('ban', e.x, e.z);
        break;
      case 'back': if (e.g === myId) Sound.play('back'); break;
      case 'found': if (H) Sound.play(e.by === myId ? 'tal' : 'good'); break;
      case 'empty': if (e.by === myId) Sound.play(e.it ? 'pick' : 'tick'); break;
      case 'tal': if (H) Sound.play('tal'); break;
      case 'place': Sound.play('place'); if (e.n >= 5) Sound.play('ritual'); break;
      case 'pick': if (e.by === myId) Sound.play('pick'); break;
      case 'phase': if (e.g === myId) Sound.play('phase'); break;
      case 'hide': Sound.play('hide', e.x, e.z); break;
      case 'narr': Sound.narrate(e.key); break;
      case 'over': {
        const win = (e.w === 'h') === H; setTimeout(() => Sound.play(win ? 'win' : 'lose'), 600);
        closeMini(); Sound.stopLoops(); if (document.pointerLockElement) document.exitPointerLock();
        break;
      }
    }
  }
  function jumpscare(big) {
    const j = $('jump'); j.hidden = false; j.firstElementChild.style.animation = 'none'; void j.offsetWidth; j.firstElementChild.style.animation = '';
    Sound.play('scareMe', big); shake = 1;
    document.body.classList.remove('shake'); void document.body.offsetWidth; document.body.classList.add('shake');
    if (navigator.vibrate) try { navigator.vibrate([200, 60, 200]); } catch (e) {}
    clearTimeout(jumpscare.t); jumpscare.t = setTimeout(() => { j.hidden = true; }, 750);
  }
  function whiteFlash() { const w = $('wflash'); w.classList.add('on'); setTimeout(() => w.classList.remove('on'), 60); }

  // ── mini-game ──
  function openMini(tg) {
    if (mini) return;
    mini = { tg: tg.tg, game: tg.game };
    if (document.pointerLockElement) document.exitPointerLock();
    const body = $('miniBody'); body.innerHTML = '';
    const done = () => { if (!mini) return; Sound.play('good'); doAct({ k: 'done', tg: mini.tg }); closeMini(); };
    if (tg.game === 'wires') { $('miniTtl').textContent = '🔧 ' + t('mWires'); wires(body, done); }
    else if (tg.game === 'levers') { $('miniTtl').textContent = '🔌 ' + t('mLevers'); levers(body, done); }
    else { $('miniTtl').textContent = '📜 ' + t('mSimon'); simon(body, done); }
    $('mini').hidden = false;
  }
  function closeMini() { if (!mini) return; mini = null; $('mini').hidden = true; $('miniBody').innerHTML = ''; refocus(); }
  // xong nhiệm vụ / đóng bản đồ: quay lại điều khiển game ngay (khoá chuột lại, bỏ focus khỏi nút vừa bấm), khỏi phải bấm vào màn hình
  function refocus() { const el = document.activeElement; if (el && el !== document.body && el.blur) el.blur(); lockMouse(); }
  $('miniClose').onclick = () => { Sound.play('click'); closeMini(); };
  function wires(body, done) {
    const cols = ['#ff3b3b', '#3b8bff', '#ffd23f', '#3ccf6a'], right = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
    const w = document.createElement('div'); w.className = 'wires';
    w.innerHTML = `<svg></svg><div class="col" id="wl">${cols.map((c, i) => `<button class="node" data-i="${i}" style="background:${c}"></button>`).join('')}</div><div class="col" id="wr">${right.map(i => `<button class="node" data-i="${i}" style="background:${cols[i]}"></button>`).join('')}</div>`;
    body.appendChild(w);
    let sel = null, n = 0;
    const svg = w.querySelector('svg');
    const ctr = el => { const a = el.getBoundingClientRect(), b = w.getBoundingClientRect(); return [a.left - b.left + a.width / 2, a.top - b.top + a.height / 2]; };
    w.querySelectorAll('#wl .node').forEach(b => b.onclick = () => { if (b.classList.contains('done')) return; w.querySelectorAll('.sel').forEach(x => x.classList.remove('sel')); sel = b; b.classList.add('sel'); Sound.play('tick'); });
    w.querySelectorAll('#wr .node').forEach(b => b.onclick = () => {
      if (!sel || b.classList.contains('done')) return;
      if (sel.dataset.i !== b.dataset.i) { Sound.play('wrong'); sel.classList.remove('sel'); sel = null; return; }
      const [x1, y1] = ctr(sel), [x2, y2] = ctr(b);
      svg.insertAdjacentHTML('beforeend', `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${cols[+b.dataset.i]}" stroke-width="10" stroke-linecap="round"/>`);
      sel.classList.add('done'); b.classList.add('done'); sel.classList.remove('sel'); sel = null; Sound.play('select');
      if (++n === 4) setTimeout(done, 250);
    });
  }
  function levers(body, done) {
    const nums = [1, 2, 3, 4, 5].sort(() => Math.random() - 0.5);
    const box = document.createElement('div'); box.className = 'levers';
    box.innerHTML = nums.map(n => `<button class="lever" data-n="${n}"><span>${n}</span><i></i></button>`).join('');
    body.appendChild(box);
    let next = 1;
    box.querySelectorAll('.lever').forEach(b => b.onclick = () => {
      if (b.classList.contains('on')) return;
      if (+b.dataset.n !== next) { Sound.play('wrong'); next = 1; box.querySelectorAll('.lever').forEach(x => x.classList.remove('on')); return; }
      b.classList.add('on'); Sound.play('tick'); next++;
      if (next > 5) setTimeout(done, 250);
    });
  }
  function simon(body, done) {
    const glyph = ['☯', '✶', '☽', '✺'];
    const box = document.createElement('div'); box.className = 'simon';
    box.innerHTML = glyph.map((g, i) => `<button data-i="${i}">${g}</button>`).join('');
    const info = document.createElement('p'); info.className = 'simon-info';
    body.appendChild(box); body.appendChild(info);
    const btns = [...box.children];
    let seq = [], pos = 0, busy = true;
    const flash = (i, ms = 380) => { btns[i].classList.add('lit'); Sound.play('select'); setTimeout(() => btns[i].classList.remove('lit'), ms); };
    function round() {
      seq = Array.from({ length: 4 }, () => (Math.random() * 4) | 0); pos = 0; busy = true; info.textContent = '👀';
      seq.forEach((i, k) => setTimeout(() => { if (mini) flash(i); }, 500 + k * 600));
      setTimeout(() => { busy = false; info.textContent = '👆 ' + '•'.repeat(seq.length); }, 500 + seq.length * 600);
    }
    btns.forEach(b => b.onclick = () => {
      if (busy) return;
      const i = +b.dataset.i; flash(i, 200);
      if (i !== seq[pos]) { Sound.play('wrong'); busy = true; setTimeout(round, 700); return; }
      pos++; info.textContent = '👆 ' + '✔'.repeat(pos) + '•'.repeat(seq.length - pos);
      if (pos >= seq.length) { busy = true; setTimeout(done, 300); }
    });
    round();
  }

  // ── bản đồ ──
  function toggleMap() { mapOpen = !mapOpen; $('mapOv').hidden = !mapOpen; if (mapOpen && document.pointerLockElement) document.exitPointerLock(); Sound.play('click'); put('hMini', 'hidden', mapOpen); if (mapOpen) drawMap(myP(), $('mapOv'), false); else refocus(); }
  // small: bản đồ nhỏ ở góc (không ghi tên phòng, chấm to hơn). Phần nền (phòng, đèn, cửa) chỉ vẽ lại khi có thay đổi.
  const mapBg = new Map(); // canvas → { key, bg }
  function drawMap(P, cv, small) {
    const r = cv.getBoundingClientRect(), d = devicePixelRatio || 1;
    if (!r.width) return;
    if (cv.width !== Math.round(r.width * d)) { cv.width = Math.round(r.width * d); cv.height = Math.round(r.width * d * M.H / M.W); }
    const g = cv.getContext('2d'), s = cv.width / M.W, k = small ? 1.9 : 1;
    const key = cv.width + '|' + S.lit.map(v => v & 1).join('') + S.dr.join('') + S.br + LANG;
    let c = mapBg.get(cv);
    if (!c) { c = { key: '', bg: document.createElement('canvas') }; mapBg.set(cv, c); }
    if (c.key !== key) {
      c.key = key; c.bg.width = cv.width; c.bg.height = cv.height;
      const b = c.bg.getContext('2d');
      for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
        const cl = M.cell(x, y); if (cl === M.WALL) continue;
        const rr = M.roomAtTile(x, y), lit = rr >= 0 ? S.lit[rr] & 1 : S.br;
        b.fillStyle = cl === M.PROP ? (lit ? '#8f8468' : '#1c2233') : rr >= 0 ? (lit ? '#c9b98a' : '#2e3a58') : lit ? '#566078' : '#232c42';
        b.fillRect(x * s, y * s, s + 0.5, s + 0.5);
        if (cl === M.DOOR && S.dr[M.DOORS.findIndex(([p, q]) => p === x && q === y)]) { b.fillStyle = '#8a4a20'; b.fillRect(x * s, y * s, s, s); }
      }
      // tên phòng: bản đồ nhỏ dùng tên rút gọn, chữ to hơn so với ô
      const names = t(small ? 'roomsShort' : 'rooms'), fs = s * (small ? 2 : 0.75);
      const names2 = () => M.ROOM_DEFS.forEach(([, x0, y0, x1, y1], i) => {
        const lit = S.lit[i] & 1, x = (x0 + x1 + 1) / 2 * s, y = (y0 + y1 + 1) / 2 * s + fs * 0.35;
        if (small) { b.strokeStyle = lit ? 'rgba(255,255,255,.75)' : 'rgba(0,0,0,.8)'; b.lineWidth = fs * 0.28; b.strokeText(names[i], x, y); }
        b.fillStyle = lit ? '#2a1c06' : small ? '#dbe6ff' : '#8a96b0'; b.fillText(names[i], x, y);
      });
      b.font = `bold ${Math.round(fs)}px 'Baloo 2', system-ui, sans-serif`; b.textAlign = 'center'; b.lineJoin = 'round';
      const bd = (x, z, col, rad) => { b.fillStyle = col; b.beginPath(); b.arc(x / M.TILE * s, z / M.TILE * s, rad * s * k, 0, 7); b.fill(); };
      M.SWITCHES.forEach((sw, i) => bd(sw.x, sw.z, S.lit[i] & 1 ? '#3ccf6a' : S.br ? '#ffa020' : '#ff3b3b', 0.25));
      bd(M.BREAKER.x, M.BREAKER.z, S.br ? '#3ccf6a' : '#ff3b3b', 0.4);
      bd(M.ALTAR.x, M.ALTAR.z, '#ffcf3f', 0.5);
      names2(); // chữ nằm trên các chấm
    }
    g.clearRect(0, 0, cv.width, cv.height); g.drawImage(c.bg, 0, 0);
    const dot = (x, z, col, rad) => { g.fillStyle = col; g.beginPath(); g.arc(x / M.TILE * s, z / M.TILE * s, rad * s * k, 0, 7); g.fill(); };
    for (const q of S.P) if (q.tm === P.tm && q.id !== myId && (q.tm !== 'h' || q.st === 'ok')) dot(q.x, q.z, P.tm === 'h' ? View.HUE[q.ci % View.HUE.length] : '#bfe6ff', 0.4);
    // đồng đội ngất (đỏ, gấp) / thành hồn lạc (cam): vòng nhấp nháy + dấu chấm than để có người tới lay dậy
    let alarm = false;
    if (P.tm === 'h') {
      const now = performance.now() / 1000, pulse = (now * 1.6) % 1;
      for (const q of S.P) {
        if (q.tm !== 'h' || q.id === myId || q.st === 'ok') continue;
        const down = q.st === 'down', col = down ? '255,60,60' : '255,170,40', x = q.x / M.TILE * s, y = q.z / M.TILE * s;
        if (down) alarm = true;
        g.lineWidth = Math.max(1.5, s * 0.3 * k);
        g.strokeStyle = `rgba(${col},${(1 - pulse).toFixed(2)})`; g.beginPath(); g.arc(x, y, s * k * (0.6 + pulse * 2.2), 0, 7); g.stroke();
        g.fillStyle = `rgb(${col})`; g.beginPath(); g.arc(x, y, s * k * 0.75, 0, 7); g.fill();
        g.fillStyle = '#fff'; g.font = `bold ${Math.round(s * k * 1.2)}px system-ui, sans-serif`; g.textAlign = 'center'; g.fillText('!', x, y + s * k * 0.42);
      }
    }
    if (small) put('hMini', 'cls', 'hMini' + (alarm ? ' alarm' : ''));
    // mình: mũi tên chỉ hướng đang nhìn
    const mx = me.x / M.TILE * s, mz = me.z / M.TILE * s, f = E.fwd(me.yaw), a = s * k;
    g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = Math.max(1, a * 0.15);
    g.beginPath(); g.moveTo(mx + f.x * a, mz + f.z * a); g.lineTo(mx - f.z * a * 0.55 - f.x * a * 0.5, mz + f.x * a * 0.55 - f.z * a * 0.5); g.lineTo(mx + f.z * a * 0.55 - f.x * a * 0.5, mz - f.x * a * 0.55 - f.z * a * 0.5); g.closePath(); g.stroke(); g.fill();
  }

  // ── AFK: đứng yên 30 giây thì máy chơi thay ──
  function poke() { idleT = 0; if (afkOn) setAfk(false); }
  function setAfk(on) {
    afkOn = on;
    if (mode === 'guest') Net.sendAfk(on); else if (G) G.players[myId].afk = on;
    if (!on) { const P = myP(); if (P) { me.x = P.x; me.z = P.z; } }
  }
  function afkTick(dt, P) {
    const box = $('afk');
    if (S.ph !== 'play' || P.st === 'down' || P.ban > 0 || mini || !$('intro').hidden) { idleT = afkOn ? idleT : 0; }
    else if (!afkOn) idleT += dt;
    if (!afkOn && idleT >= C.AFK) setAfk(true);
    if (afkOn) { box.hidden = false; box.textContent = t('afkOn'); }
    else if (idleT > C.AFK - 10) { box.hidden = false; box.textContent = t('afkWarn', { n: Math.ceil(C.AFK - idleT) }); }
    else box.hidden = true;
  }

  // ── hết ván ──
  function showOver() {
    if (!running) return;
    const w = S.w;
    $('overTtl').textContent = w === 'h' ? '🔦 ' + t('winH') : '👻 ' + t('winG');
    $('overWhy').textContent = S.why === 'ritual' ? t('whyRitual') : S.why === 'dawn' ? t('whyDawn') : t('whyScared');
    $('over').firstElementChild.className = 'obox ' + w;
    const rows = [...S.P].sort((a, b) => (a.tm === w ? 0 : 1) - (b.tm === w ? 0 : 1) || score(b) - score(a));
    const best = Math.max(...S.P.map(score));
    $('overStats').innerHTML = rows.map(q => {
      const s = q.s8, st = q.tm === 'h' ? [`💡${s.lights} ${t('sLights')}`, `📜${s.tals} ${t('sTals')}`, `💪${s.revives} ${t('sRev')}`, `✨${Math.round(s.dmg)} ${t('sDmg')}`] : [`😱${s.scares} ${t('sScares')}`, `😵${s.faints} ${t('sFaints')}`, `⚡${s.sabo} ${t('sSabo')}`];
      return `<div class="srow${q.id === myId ? ' me' : ''}${score(q) === best && best > 0 ? ' best' : ''}"><span>${q.tm === 'h' ? '🔦' : '👻'}</span><span class="n">${esc(q.n)}${q.b ? ' 🤖' : ''}${score(q) === best && best > 0 ? ' ⭐' : ''}</span><span class="s">${st.join(' · ')}</span></div>`;
    }).join('');
    const bx = $('overBtns'); bx.innerHTML = '';
    const btn = (label, fn, go) => { const b = document.createElement('button'); b.className = 'btn' + (go ? ' go' : ''); b.innerHTML = label; b.onclick = () => { Sound.play('click'); fn(); }; bx.appendChild(b); };
    if (mode === 'solo') { btn(t('menu'), toMenu); btn(t('again'), () => { stopGame(); startSolo(); }, true); }
    else if (mode === 'host') { btn(t('leave'), () => Net.askLeave()); btn(t('toLobby'), () => { stopGame(); Net.hostToLobby(); }, true); }
    else { btn(t('leave'), () => Net.askLeave()); btn(t('waitHost') + '<span class="dots"><span>.</span><span>.</span><span>.</span></span>', () => {}); bx.lastChild.disabled = true; }
    $('over').hidden = false;
  }
  const score = q => { const s = q.s8; return q.tm === 'h' ? s.lights * 2 + s.tals * 3 + s.revives * 3 + s.dmg / 25 + s.ban * 3 : s.scares + s.faints * 3 + s.sabo * 1.5; };

  // ── điều khiển ──
  const cv = $('cv');
  const playing = () => running && S && S.ph === 'play';
  function lockMouse() { if (TOUCH || !playing() || mini || mapOpen || document.pointerLockElement || !cv.requestPointerLock) return; try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => {}); } catch (e) {} }
  addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA)$/.test((document.activeElement || {}).tagName)) return;
    const k = e.key.toLowerCase();
    if (k === 't' && !e.repeat && Net.on()) { Net.voiceToggle(); return; }
    if (!running) return;
    keys[k] = true; poke();
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    if (e.repeat) return;
    if (k === 'escape') { if (mapOpen) toggleMap(); else if (mini) closeMini(); return; }
    if (k === 'm') { toggleMap(); return; }
    if (mini || mapOpen) return;
    const P = myP(); if (!P) return;
    if (['w', 'a', 's', 'd'].includes(k)) lockMouse();
    if (k === 'e') useDown();
    if (P.tm === 'h') { if (k === 'f') abil('fl'); if (k === 'q') abil('flash'); if (k === ' ') { lockMouse(); jump(); } }
    else { if (k === ' ') abil('scare'); if (k === '1') abil('fake'); if (k === '2') abil('phase'); }
  });
  addEventListener('keyup', e => { const k = e.key.toLowerCase(); keys[k] = false; if (k === 'e') useUp(); });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; useUp(); });
  cv.addEventListener('mousedown', e => {
    if (!playing()) return;
    unlock(); poke();
    if (!document.pointerLockElement) { lockMouse(); return; }
    const P = myP(); if (P && P.tm === 'g' && e.button === 0) abil('scare');
    if (P && P.tm === 'h' && e.button === 2) abil('flash');
  });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('mousemove', e => {
    if (document.pointerLockElement !== cv || !running) return;
    me.yaw -= (e.movementX || 0) * 0.0024; me.pitch = clamp(me.pitch - (e.movementY || 0) * 0.0022, -1.2, 1.2); poke();
  });
  cv.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' || !playing()) return;
    unlock(); poke();
    if (e.clientX > innerWidth / 2) { if (!look) { look = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} } return; }
    if (joy) return;
    joy = { id: e.pointerId, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 };
    const j = $('joy'); j.hidden = false; j.style.left = e.clientX + 'px'; j.style.top = e.clientY + 'px'; j.firstElementChild.style.transform = 'translate(-50%, -50%)';
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  });
  cv.addEventListener('pointermove', e => {
    if (look && e.pointerId === look.id) { me.yaw -= (e.clientX - look.x) * 0.0065; me.pitch = clamp(me.pitch - (e.clientY - look.y) * 0.005, -1.2, 1.2); look.x = e.clientX; look.y = e.clientY; poke(); return; }
    if (!joy || e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.x0, dy = e.clientY - joy.y0; const d = Math.hypot(dx, dy), m = 52;
    if (d > m) { dx *= m / d; dy *= m / d; }
    joy.dx = dx / m; joy.dy = dy / m; poke();
    $('joy').firstElementChild.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  });
  const joyEnd = e => { if (look && e.pointerId === look.id) look = null; if (joy && e.pointerId === joy.id) { joy = null; $('joy').hidden = true; } };
  cv.addEventListener('pointerup', joyEnd); cv.addEventListener('pointercancel', joyEnd);
  $('mapOv').addEventListener('pointerdown', () => { if (mapOpen) toggleMap(); });
  addEventListener('resize', () => View.resize());

  function boot() {
    wireMenu(); applyLang(); show('scrMenu');
    document.addEventListener('pointerdown', unlock, { once: true });
  }

  return {
    boot, show, screen: () => scr, dialog, hideDialog, toast: (m, ms) => toast(m, ms), store, myName, setName, botNames, toMenu,
    startGame, stopGame, hostGame, guestSnap, guestEv, hostGuestMsg, paintTalk,
    hideOver() { $('over').hidden = true; }, over: isOver,
    teamOfCid(cid) { if (!S) return null; const p = S.P.find(q => q.cid === cid); return p ? p.tm : null; },
  };
})();
