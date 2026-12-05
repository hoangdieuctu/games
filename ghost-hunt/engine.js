// Luật chơi Săn Ma Toà Nhà — chỉ chạy trên máy chủ phòng (hoặc khi chơi với máy).
// Người chơi thật tự đi trên máy mình rồi gửi vị trí lên (setInput); máy chơi thay (bot / AFK / rớt mạng) do đây điều khiển.
// Mỗi bước step() có thể đẩy sự kiện vào G.ev để giao diện phát âm thanh / hiệu ứng (chủ phòng gửi tiếp cho khách).
(function (root) {
  const M = root.GHMap;
  const C = {
    TAL_N: 5, H_SPEED: 3.6, LOST_SPEED: 2.8, G_SPEED: 4.3, G_LIT_SPEED: 3.0, G_BEAM_SPEED: 1.7, RAD: 0.32,
    BEAM_RANGE: 9.5, BEAM_COS: Math.cos(0.42), BEAM_DPS: 13, LIT_DPS: 4, FLASH_RANGE: 8, FLASH_COS: Math.cos(0.65),
    BAT_DRAIN: 1.1, SCARE_RANGE: 2.4, SCARE: 34, SCARE_ALONE: 2, ALONE_R: 6, DOWN_LOST: 30, REVIVE: 3, BANISH: 15, G_HP: 100,
    CD: { scare: 5, sabo: 20, door: 25, fake: 12, phase: 25, hide: 40 }, PHASE_T: 3, DOOR_T: 6, STUN: 2.2,
    RITUAL: 20, HOLD: { tal: 2.5, duo: 3, rev: 3, sp: 1.3 }, BOT_WORK: { sw: 4, brk: 5, puz: 5 }, USE_R: 1.9, AFK: 30,
  };
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[(Math.random() * a.length) | 0];
  const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  // yaw = 0 nhìn về -z (giống camera three.js): hướng nhìn = (-sin yaw, -cos yaw)
  const fwd = yaw => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });
  const yawTo = (a, b) => Math.atan2(-(b.x - a.x), -(b.z - a.z));

  function newGame(opt) {
    // opt: { players:[{name, cid, bot, ghost(bool muốn làm ma)}], ghosts, minutes }
    const n = opt.players.length, ng = Math.max(1, Math.min(opt.ghosts | 0 || 2, n - 1));
    const order = shuffle(opt.players.map((p, i) => i));
    // ưu tiên người xin làm ma, rồi tới máy, rồi ngẫu nhiên
    order.sort((a, b) => (opt.players[b].ghost ? 2 : 0) - (opt.players[a].ghost ? 2 : 0) || (opt.players[a].hunter ? 1 : 0) - (opt.players[b].hunter ? 1 : 0));
    const ghostSet = new Set(order.slice(0, ng));
    const hSpots = shuffle(M.roomTiles(M.HUNTER_SPAWN)), gSpots = shuffle(M.roomTiles(M.GHOST_SPAWN));
    let hi = 0, gi = 0, ci = 0;
    const players = opt.players.map((p, i) => {
      const g = ghostSet.has(i), sp = g ? gSpots[gi++ % gSpots.length] : hSpots[hi++ % hSpots.length], c = M.center(sp[0], sp[1]);
      return {
        id: i, name: p.name, cid: p.cid || null, bot: !!p.bot, afk: false, team: g ? 'g' : 'h', ci: g ? -1 : ci++,
        x: c.x, z: c.z, jy: 0, yaw: g ? 0 : Math.PI, pitch: 0, st: 'ok', fear: 0, downT: 0, fl: true, bat: 100, cam: 0, carry: -1,
        hold: null, holdP: 0, hp: C.G_HP, banT: 0, cds: { scare: 3, sabo: 8, door: 8, fake: 4, phase: 6, hide: 12, flash: 0 }, phaseT: 0, stunT: 0, flashT: 0,
        beam: 0, vis: 0, inLit: false, mv: false, scaredT: 0,
        st8: { lights: 0, tals: 0, revives: 0, dmg: 0, scares: 0, faints: 0, sabo: 0, ban: 0 },
        ai: { t: rnd(0, 0.3), path: null, goal: null, work: null, repath: 0, seen: new Set(), stuckT: 0, lx: c.x, lz: c.z, fakeT: rnd(8, 16) },
      };
    });
    const G = {
      t: 0, dur: (opt.minutes || 7) * 60, phase: 'play', players, ev: [], winner: null, why: null,
      breaker: false, rooms: M.ROOM_DEFS.map(() => ({ lit: false, flick: 0 })),
      doors: M.DOORS.map(() => ({ closed: 0 })), tals: [], items: [], altar: { n: 0, prog: 0 }, itemId: 0, narrT: {},
    };
    // 5 lá bùa giấu trong 5 chỗ giấu (hộp, thùng rác, chậu cây, tủ hồ sơ) ở 5 phòng khác nhau, không ở sảnh / phòng thờ.
    // Phải lục đúng chỗ thì bùa mới lộ ra (hid = false). 2 lá giữ thường, 2 lá câu đố, 1 lá cần 2 người.
    G.spots = M.SPOTS.map(() => 0); // 1 = đã lục
    const rooms = shuffle(M.ROOM_DEFS.map((d, r) => r).filter(r => r !== M.HUNTER_SPAWN && r !== M.ROOM_ID.shrine));
    const kinds = shuffle(['tal', 'tal', 'puz', 'puz', 'duo']);
    for (let i = 0; i < C.TAL_N; i++) {
      const si = pick(M.SPOTS.map((s, k) => k).filter(k => M.SPOTS[k].r === rooms[i])), s = M.SPOTS[si];
      G.tals.push({ x: s.x - s.wx * 0.5, z: s.z - s.wz * 0.5, st: 'ground', by: -1, kind: kinds[i], prog: 0, hid: true, spot: si });
    }
    // đồ dùng: pin, máy ảnh
    const spots = shuffle([...M.ROOM_DEFS.flatMap((d, r) => (r === M.HUNTER_SPAWN ? [] : M.roomTiles(r))), ...M.CORRIDOR]);
    const counts = { bat: 8, cam: 5 }; let k = 0;
    for (const [kind, nn] of Object.entries(counts)) for (let i = 0; i < nn; i++) { const sp = spots[k++], c = M.center(sp[0], sp[1]); G.items.push({ id: G.itemId++, k: kind, x: c.x, z: c.z }); }
    // một nửa số thợ săn bắt đầu với máy ảnh
    players.filter(p => p.team === 'h').forEach((p, i) => { if (i % 2 === 0) p.cam = 1; });
    return G;
  }

  const isBot = p => p.bot || p.afk;
  // phe không đổi trong ván: lọc một lần rồi nhớ lại
  const hunters = G => G.H || (G.H = G.players.filter(p => p.team === 'h'));
  const ghosts = G => G.Gs || (G.Gs = G.players.filter(p => p.team === 'g'));
  const doorClosed = G => i => i >= 0 && G.doors[i].closed > 0;
  const moveOpt = (G, p) => (p.team === 'g' ? { ghost: true, phase: p.phaseT > 0 } : { closed: doorClosed(G) });
  const roomLit = (G, x, z) => { const r = M.roomAt(x, z); return r >= 0 && G.rooms[r].lit; };
  const corridorDim = (G, x, z) => G.breaker && M.roomAt(x, z) < 0;
  const ev = (G, e) => G.ev.push(e);
  function narr(G, key, gap = 0) { if (gap && G.t - (G.narrT[key] || -1e9) < gap) return; G.narrT[key] = G.t; ev(G, { k: 'narr', key }); }

  // ── tương tác ở gần: dùng chung cho giao diện, máy và kiểm tra của chủ phòng ──
  function targets(G, p) {
    const out = [];
    if (G.phase !== 'play') return out;
    if (p.team === 'h') {
      if (p.st === 'down') return out;
      const ok = p.st === 'ok';
      if (!G.breaker && dist(p, M.BREAKER) < C.USE_R) out.push({ tg: 'brk', kind: 'mini', game: 'levers', d: dist(p, M.BREAKER) });
      M.SWITCHES.forEach((s, r) => { if (!G.rooms[r].lit && dist(p, s) < C.USE_R) out.push({ tg: 'sw' + r, kind: G.breaker ? 'mini' : 'need', game: 'wires', d: dist(p, s) }); });
      if (ok) {
        M.SPOTS.forEach((s, i) => { if (!G.spots[i] && dist(p, s) < 1.5) out.push({ tg: 'sp' + i, kind: 'hold', d: dist(p, s) + 0.2 }); });
        G.tals.forEach((t, i) => {
          if (t.st !== 'ground' || t.hid || p.carry >= 0 || dist(p, t) > 1.7) return;
          out.push({ tg: 'tal' + i, kind: t.kind === 'puz' ? 'mini' : 'hold', game: 'simon', tal: t.kind, d: dist(p, t) });
        });
        if (p.carry >= 0 && dist(p, M.ALTAR) < 2.6) out.push({ tg: 'alt', kind: 'tap', d: 0 });
        for (const q of hunters(G)) if (q !== p && (q.st === 'down' || q.st === 'lost') && dist(p, q) < 1.9) out.push({ tg: 'rev' + q.id, kind: 'hold', d: dist(p, q) - 0.5 });
      }
    } else if (p.banT <= 0) {
      M.SWITCHES.forEach((s, r) => { if (G.rooms[r].lit && dist(p, s) < 2.6) out.push({ tg: 'sabo' + r, kind: 'ghost', ab: 'sabo', d: dist(p, s) }); });
      M.DOORS.forEach(([x, y], i) => { const c = M.center(x, y); if (!G.doors[i].closed && dist(p, c) < 2.6) out.push({ tg: 'door' + i, kind: 'ghost', ab: 'door', d: dist(p, c) }); });
      G.tals.forEach((t, i) => { if (t.st === 'ground' && dist(p, t) < 2.6) out.push({ tg: 'hide' + i, kind: 'ghost', ab: 'hide', d: dist(p, t) }); });
    }
    out.sort((a, b) => a.d - b.d);
    return out;
  }
  // nạn nhân gần nhất để hù
  function scareTarget(G, g) {
    if (g.team !== 'g' || g.banT > 0 || g.stunT > 0 || g.inLit) return null;
    let best = null, bd = C.SCARE_RANGE;
    for (const h of hunters(G)) { if (h.st !== 'ok') continue; const d = dist(g, h); if (d < bd && M.los(g.x, g.z, h.x, h.z, doorClosed(G))) { bd = d; best = h; } }
    return best;
  }
  const alone = (G, h) => !hunters(G).some(q => q !== h && q.st === 'ok' && dist(q, h) < C.ALONE_R);

  // ── hành động ──
  function act(G, id, a) {
    const p = G.players[id]; if (!p || !a || G.phase !== 'play') return false;
    const cds = p.cds;
    switch (a.k) {
      case 'fl': if (p.team === 'h') p.fl = !!a.on; return true;
      case 'scare': {
        if (cds.scare > 0) return false;
        const v = scareTarget(G, p); if (!v) return false;
        cds.scare = C.CD.scare;
        const mul = alone(G, v) ? C.SCARE_ALONE : 1;
        v.fear = Math.min(100, v.fear + C.SCARE * mul); v.scaredT = 1.2; v.hold = null; v.holdP = 0; if (v.ai.work) v.ai.work = null;
        p.st8.scares++;
        ev(G, { k: 'scare', g: p.id, v: v.id, x: v.x, z: v.z, big: mul > 1 });
        if (v.fear >= 100) faint(G, v, p);
        return true;
      }
      case 'sabo': case 'door': case 'hide': {
        if (p.team !== 'g' || p.banT > 0 || cds[a.k] > 0) return false;
        const t = targets(G, p).find(x => x.ab === a.k && (!a.tg || x.tg === a.tg)); if (!t) return false;
        const i = +t.tg.replace(/\D/g, '');
        cds[a.k] = C.CD[a.k];
        if (a.k === 'sabo') { G.rooms[i].lit = false; p.st8.sabo++; ev(G, { k: 'sabo', r: i, g: p.id }); if (i === M.ROOM_ID.shrine && G.altar.n >= C.TAL_N) narr(G, 'shrine_dark', 20); }
        else if (a.k === 'door') { G.doors[i].closed = C.DOOR_T; ev(G, { k: 'door', d: i }); }
        else hideTal(G, i);
        return true;
      }
      case 'fake': {
        if (p.team !== 'g' || p.banT > 0 || cds.fake > 0) return false;
        cds.fake = C.CD.fake;
        const f = fwd(p.yaw), e = M.rayEnd(p.x, p.z, f.x, f.z, 14);
        ev(G, { k: 'fake', x: e.x, z: e.z, g: p.id });
        return true;
      }
      case 'phase': {
        if (p.team !== 'g' || p.banT > 0 || cds.phase > 0) return false;
        cds.phase = C.CD.phase; p.phaseT = C.PHASE_T; ev(G, { k: 'phase', g: p.id });
        return true;
      }
      case 'flash': {
        if (p.team !== 'h' || p.st !== 'ok' || p.cam <= 0 || cds.flash > 0) return false;
        p.cam--; cds.flash = 1;
        const f = fwd(p.yaw); let hit = 0;
        for (const g of ghosts(G)) {
          if (g.banT > 0) continue;
          const d = dist(p, g); if (d > C.FLASH_RANGE || d < 0.01) continue;
          if (((g.x - p.x) * f.x + (g.z - p.z) * f.z) / d < C.FLASH_COS || !M.los(p.x, p.z, g.x, g.z, doorClosed(G))) continue;
          g.stunT = C.STUN; g.flashT = C.STUN; hurtGhost(G, g, 22, p); hit++;
        }
        ev(G, { k: 'flash', by: p.id, x: p.x, z: p.z, hit });
        return true;
      }
      case 'hold': { // bắt đầu / thôi giữ nút (bùa thường, bùa 2 người, lay dậy)
        if (!a.tg) { p.hold = null; p.holdP = 0; return true; }
        const t = targets(G, p).find(x => x.tg === a.tg && x.kind === 'hold'); if (!t) return false;
        if (!p.hold || p.hold !== a.tg) { p.hold = a.tg; p.holdP = 0; }
        return true;
      }
      case 'done': return finishTask(G, p, a.tg);
      case 'place': {
        if (p.team !== 'h' || p.carry < 0 || dist(p, M.ALTAR) > 2.8) return false;
        const t = G.tals[p.carry]; t.st = 'placed'; t.by = -1; p.carry = -1; G.altar.n++;
        ev(G, { k: 'place', n: G.altar.n, by: p.id });
        if (G.altar.n >= C.TAL_N) narr(G, 'ritual'); else narr(G, 'placed', 4);
        return true;
      }
    }
    return false;
  }
  // ma giấu bùa: nhét vào một chỗ giấu ở phòng khác (ưu tiên chỗ chưa ai lục; hết thì chỗ đó coi như chưa lục)
  function hideTal(G, i) {
    const t = G.tals[i], here = M.roomAt(t.x, t.z), used = new Set(G.tals.filter(q => q !== t && q.hid).map(q => q.spot));
    const ok = k => !used.has(k) && M.SPOTS[k].r !== here && M.SPOTS[k].r !== M.ROOM_ID.shrine && M.SPOTS[k].r !== M.HUNTER_SPAWN;
    const all = M.SPOTS.map((s, k) => k).filter(ok), fresh = all.filter(k => !G.spots[k]);
    const si = pick(fresh.length ? fresh : all), s = M.SPOTS[si];
    ev(G, { k: 'hide', i, x: t.x, z: t.z });
    G.spots[si] = 0; t.x = s.x - s.wx * 0.5; t.z = s.z - s.wz * 0.5; t.prog = 0; t.hid = true; t.spot = si;
  }
  // làm xong một việc (mini-game / máy làm xong)
  function finishTask(G, p, tg) {
    const t = targets(G, p).find(x => x.tg === tg && (x.kind === 'mini' || x.kind === 'hold')); if (!t) return false;
    if (tg === 'brk') { G.breaker = true; p.st8.lights++; ev(G, { k: 'brk', by: p.id }); narr(G, 'breaker'); return true; }
    if (tg.startsWith('sw')) { const r = +tg.slice(2); G.rooms[r].lit = true; p.st8.lights++; ev(G, { k: 'lit', r, by: p.id }); if (G.rooms.every(x => x.lit)) narr(G, 'all_lit', 30); return true; }
    if (tg.startsWith('sp')) { // lục một chỗ giấu
      const i = +tg.slice(2); G.spots[i] = 1;
      const ti = G.tals.findIndex(q => q.hid && q.st === 'ground' && q.spot === i);
      if (ti >= 0) { G.tals[ti].hid = false; ev(G, { k: 'found', i: ti, by: p.id }); return true; }
      // chỗ trống: thỉnh thoảng có cục pin / máy ảnh
      const s = M.SPOTS[i]; let it = null;
      if (Math.random() < 0.18) { it = Math.random() < 0.6 ? 'bat' : 'cam'; G.items.push({ id: G.itemId++, k: it, x: s.x - s.wx * 0.9, z: s.z - s.wz * 0.9 }); }
      ev(G, { k: 'empty', by: p.id, it });
      return true;
    }
    if (tg.startsWith('tal')) { const i = +tg.slice(3), tl = G.tals[i]; if (tl.st !== 'ground' || tl.hid || p.carry >= 0) return false; tl.st = 'carried'; tl.by = p.id; p.carry = i; p.st8.tals++; ev(G, { k: 'tal', i, by: p.id }); narr(G, 'tal', 6); return true; }
    if (tg.startsWith('rev')) { const q = G.players[+tg.slice(3)]; if (!q) return false; q.st = 'ok'; q.fear = 40; q.downT = 0; p.st8.revives++; ev(G, { k: 'rev', v: q.id, by: p.id }); return true; }
    return false;
  }
  function faint(G, v, g) {
    v.st = 'down'; v.jy = 0; v.downT = 0; v.fear = 100; v.hold = null; v.holdP = 0; v.ai.work = null; v.ai.path = null;
    if (v.carry >= 0) { const t = G.tals[v.carry]; t.st = 'ground'; t.by = -1; t.x = v.x; t.z = v.z; t.prog = 0; t.hid = false; v.carry = -1; }
    if (g) g.st8.faints++;
    ev(G, { k: 'down', v: v.id, x: v.x, z: v.z });
  }
  function hurtGhost(G, g, dmg, by) {
    if (g.banT > 0) return;
    g.hp -= dmg; if (by) by.st8.dmg += dmg;
    if (g.hp <= 0) {
      g.hp = 0; g.banT = C.BANISH; g.phaseT = 0; if (by) by.st8.ban++;
      ev(G, { k: 'ban', g: g.id, x: g.x, z: g.z, by: by ? by.id : -1 }); narr(G, 'banished', 10);
      const sp = pick(M.roomTiles(M.GHOST_SPAWN)), c = M.center(sp[0], sp[1]); g.x = c.x; g.z = c.z; g.ai.path = null;
    }
  }

  // người chơi thật gửi vị trí lên
  function setInput(G, id, d) {
    const p = G.players[id]; if (!p || isBot(p)) return;
    if (typeof d.yaw === 'number') p.yaw = d.yaw;
    if (typeof d.pitch === 'number') p.pitch = d.pitch;
    if (p.st === 'down' || p.banT > 0 || p.stunT > 0 || G.phase !== 'play') return;
    if (typeof d.x === 'number' && typeof d.z === 'number' && isFinite(d.x) && isFinite(d.z)) {
      const dd = Math.hypot(d.x - p.x, d.z - p.z);
      p.mv = dd > 0.01;
      if (dd < 6) { p.x = d.x; p.z = d.z; } // nhảy quá xa: bỏ qua (máy khách sẽ được kéo về)
    }
    if (p.team === 'h' && typeof d.fl === 'boolean') p.fl = d.fl;
    p.jy = p.team === 'h' && p.st !== 'down' && d.jy > 0 ? Math.min(2, +d.jy || 0) : 0;
  }
  function speedOf(G, p) {
    if (p.team === 'h') return p.st === 'lost' ? C.LOST_SPEED : p.st === 'ok' ? C.H_SPEED : 0;
    if (p.banT > 0 || p.stunT > 0) return 0;
    return p.beam ? C.G_BEAM_SPEED : p.inLit ? C.G_LIT_SPEED : C.G_SPEED;
  }

  // ── một bước mô phỏng ──
  function step(G, dt) {
    if (G.phase !== 'play') return;
    G.t += dt;
    const left = G.dur - G.t;
    if (left <= 60 && left + dt > 60) narr(G, 'dawn_soon');
    for (const d of G.doors) if (d.closed > 0) d.closed = Math.max(0, d.closed - dt);
    // máy điều khiển
    for (const p of G.players) if (isBot(p)) botStep(G, p, dt);
    const H = hunters(G), Gs = ghosts(G), closed = doorClosed(G);
    for (const p of G.players) {
      for (const k in p.cds) if (p.cds[k] > 0) p.cds[k] = Math.max(0, p.cds[k] - dt);
      p.scaredT = Math.max(0, p.scaredT - dt);
      p.inLit = roomLit(G, p.x, p.z);
    }
    // thợ săn: pin đèn, trạng thái
    for (const h of H) {
      if (h.st === 'ok' && h.fl && h.bat > 0) h.bat = Math.max(0, h.bat - C.BAT_DRAIN * dt);
      if (h.st === 'down') {
        h.downT += dt;
        if (h.downT >= C.DOWN_LOST) { h.st = 'lost'; h.fear = 60; ev(G, { k: 'lost', v: h.id }); }
      } else if (h.st === 'ok') {
        let near = 99; for (const g of Gs) if (g.banT <= 0) near = Math.min(near, dist(g, h));
        if (h.inLit) h.fear = Math.max(0, h.fear - 6 * dt);
        else if (near < 5) h.fear = Math.min(99, h.fear + 3 * dt);
        else h.fear = Math.max(0, h.fear - 1.2 * dt);
      }
      // nhặt đồ (đi ngang qua là nhặt)
      if (h.st === 'ok') for (let i = G.items.length - 1; i >= 0; i--) {
        const it = G.items[i]; if (dist(h, it) > 1.1) continue;
        if (it.k === 'bat') { if (h.bat > 85) continue; h.bat = Math.min(100, h.bat + 55); }
        else { if (h.cam >= 2) continue; h.cam++; }
        G.items.splice(i, 1); ev(G, { k: 'pick', by: h.id, it: it.k });
      }
      // giữ nút
      if (h.hold) {
        const t = targets(G, h).find(x => x.tg === h.hold && x.kind === 'hold');
        if (!t || h.st !== 'ok') { h.hold = null; h.holdP = 0; }
        else if (t.tal === 'duo') { // cần 2 người cùng giữ
          const n = H.filter(q => q.st === 'ok' && q.hold === h.hold).length;
          if (n >= 2) h.holdP += dt;
        } else h.holdP += dt;
      }
    }
    // xong việc giữ nút
    for (const h of H) {
      if (!h.hold) continue;
      const need = h.hold.startsWith('rev') ? C.HOLD.rev : h.hold.startsWith('sp') ? C.HOLD.sp : G.tals[+h.hold.slice(3)] && G.tals[+h.hold.slice(3)].kind === 'duo' ? C.HOLD.duo : C.HOLD.tal;
      if (h.holdP >= need) {
        const tg = h.hold;
        const ok = finishTask(G, h, tg);
        for (const q of H) if (q.hold === tg) { q.hold = null; q.holdP = 0; }
        if (!ok) h.hold = null;
      }
    }
    // ma: xuyên tường, choáng, tia đèn
    for (const g of Gs) {
      g.phaseT = Math.max(0, g.phaseT - dt); g.stunT = Math.max(0, g.stunT - dt); g.flashT = Math.max(0, g.flashT - dt);
      if (g.banT > 0) { g.banT = Math.max(0, g.banT - dt); if (g.banT <= 0) { g.hp = C.G_HP; ev(G, { k: 'back', g: g.id }); } g.beam = 0; g.vis = 0; continue; }
      if (g.phaseT <= 0 && !M.passable(M.tileOf(g.x), M.tileOf(g.z), { ghost: true })) { const c = M.nearestOpen(g.x, g.z, { ghost: true }); g.x = c.x; g.z = c.z; }
      let beams = 0;
      for (const h of H) {
        if (h.st !== 'ok' || !h.fl || h.bat <= 0) continue;
        const d = dist(h, g); if (d > C.BEAM_RANGE || d < 0.01) continue;
        const f = fwd(h.yaw);
        if (((g.x - h.x) * f.x + (g.z - h.z) * f.z) / d < C.BEAM_COS) continue;
        if (!M.los(h.x, h.z, g.x, g.z, closed)) continue;
        beams++; if (beams <= 2) hurtGhost(G, g, C.BEAM_DPS * dt * (d < 4 ? 1.3 : 1), h); // tối đa 2 tia cộng dồn
        if (g.banT > 0) break;
      }
      if (g.banT > 0) continue;
      g.beam = beams;
      if (g.inLit) hurtGhost(G, g, C.LIT_DPS * dt, null);
      if (g.banT > 0) continue;
      if (!beams) g.hp = Math.min(C.G_HP, g.hp + (g.inLit ? 0 : 3) * dt);
      let vis = g.inLit ? 1 : corridorDim(G, g.x, g.z) ? 0.3 : 0;
      if (beams) vis = Math.max(vis, 0.9);
      if (g.flashT > 0) vis = 1;
      if (g.phaseT > 0) vis *= 0.5;
      g.vis = vis;
      // đèn nhấp nháy khi ma ở trong phòng sáng
      const r = M.roomAt(g.x, g.z); if (r >= 0 && G.rooms[r].lit) G.rooms[r].flick = 0.6;
    }
    for (const r of G.rooms) r.flick = Math.max(0, r.flick - dt);
    // nghi lễ
    if (G.altar.n >= C.TAL_N) {
      const shrineLit = G.rooms[M.ROOM_ID.shrine].lit;
      const n = H.filter(h => h.st === 'ok' && dist(h, M.ALTAR) < M.ALTAR.r).length;
      if (shrineLit && n > 0) G.altar.prog = Math.min(1, G.altar.prog + dt * Math.min(n, 3) / 3 / C.RITUAL);
      if (G.altar.prog >= 1) return over(G, 'h', 'ritual');
    }
    // thắng thua
    const out = H.filter(h => h.st !== 'ok').length;
    if (H.length && out >= Math.max(1, H.length - 1)) return over(G, 'g', 'scared');
    if (left <= 0) return over(G, 'g', 'dawn');
  }
  function over(G, side, why) {
    G.phase = 'over'; G.winner = side; G.why = why;
    ev(G, { k: 'over', w: side, why }); narr(G, side === 'h' ? 'win_h' : why === 'dawn' ? 'win_g_dawn' : 'win_g');
  }

  // ── máy chơi ──
  function goTo(G, p, x, z) {
    const ai = p.ai;
    if (ai.goal && Math.hypot(ai.goal.x - x, ai.goal.z - z) < 0.5 && ai.path && ai.repath > 0) return;
    ai.goal = { x, z }; ai.repath = 2.5;
    ai.path = M.path(p.x, p.z, x, z, p.team === 'g' ? { ghost: true } : { closed: doorClosed(G) }) || [];
  }
  function follow(G, p, dt) {
    const ai = p.ai; ai.repath -= dt;
    const sp = speedOf(G, p); if (!sp || !ai.path || !ai.path.length) { p.mv = false; return; }
    // bỏ qua điểm đã tới; nhìn thẳng tới điểm xa hơn nếu thấy được
    while (ai.path.length > 1 && M.los(p.x, p.z, ai.path[1].x, ai.path[1].z) && Math.hypot(ai.path[1].x - p.x, ai.path[1].z - p.z) < 4) ai.path.shift();
    const w = ai.path[0], d = Math.hypot(w.x - p.x, w.z - p.z);
    if (d < 0.25) { ai.path.shift(); return; }
    const k = Math.min(1, sp * dt / d), [nx, nz] = M.move(p.x, p.z, (w.x - p.x) * k, (w.z - p.z) * k, C.RAD, moveOpt(G, p));
    if (!ai.look) p.yaw += angDiff(p.yaw, yawTo(p, w)) * Math.min(1, dt * 8);
    p.mv = true;
    // kẹt (cửa đóng…): tìm đường lại
    if (Math.hypot(nx - p.x, nz - p.z) < sp * dt * 0.2) { ai.stuckT += dt; if (ai.stuckT > 0.8) { ai.stuckT = 0; ai.path = null; ai.goal = null; } } else ai.stuckT = 0;
    p.x = nx; p.z = nz;
  }
  const atGoal = (p, x, z, r = 1.2) => Math.hypot(p.x - x, p.z - z) < r;
  function claimed(G, p, key) { return G.players.some(q => q !== p && q.team === p.team && isBot(q) && q.ai.job === key); }
  function botStep(G, p, dt) {
    const ai = p.ai; ai.look = null; p.jy = 0;
    ai.t -= dt;
    if (ai.t <= 0) { ai.t = rnd(0.25, 0.4); if (p.team === 'h') hunterThink(G, p); else ghostThink(G, p); }
    if (ai.look) p.yaw += angDiff(p.yaw, yawTo(p, ai.look)) * Math.min(1, dt * 7);
    if (ai.work) {
      p.mv = false;
      ai.work.t += dt;
      const need = C.BOT_WORK[ai.work.kind];
      if (ai.work.t >= need) { finishTask(G, p, ai.work.tg); ai.work = null; ai.job = null; }
      return;
    }
    if (p.hold) { p.mv = false; return; }
    follow(G, p, dt);
  }
  function hunterThink(G, p) {
    const ai = p.ai;
    if (p.st === 'down') { ai.path = null; return; }
    const H = hunters(G), closed = doorClosed(G);
    p.fl = p.st === 'ok' && !p.inLit && p.bat > 3;
    // thấy ma: rọi đèn vào
    if (p.st === 'ok') {
      let seen = null, sd = 1e9;
      for (const g of ghosts(G)) { if (g.banT > 0) continue; const d = dist(p, g); if (d < 10 && (g.vis > 0.25 || d < 3.2) && M.los(p.x, p.z, g.x, g.z, closed) && d < sd) { sd = d; seen = g; } }
      if (seen) {
        ai.look = seen; ai.work = null; p.hold = null; p.fl = p.bat > 0;
        const ang = Math.abs(angDiff(p.yaw, yawTo(p, seen)));
        if (p.cam > 0 && sd < 6.5 && ang < 0.4 && Math.random() < 0.5) act(G, p.id, { k: 'flash' });
        if (sd > 6) goTo(G, p, seen.x, seen.z); else ai.path = null;
        return;
      }
    }
    if (p.hold) {
      if (p.holdP > 0) ai.holdAt = G.t;
      else if (G.t - (ai.holdAt || 0) > 10) { ai.skip = { tg: p.hold, until: G.t + 20 }; p.hold = null; ai.job = null; }
      return;
    }
    if (ai.work) return;
    const skip = ai.skip && ai.skip.until > G.t ? ai.skip.tg : null;
    // sợ quá: chạy về phòng sáng
    if (p.st === 'ok' && p.fear > 70 && !p.inLit) {
      const lit = G.rooms.map((r, i) => i).filter(i => G.rooms[i].lit);
      if (lit.length) { const s = M.SWITCHES[lit.reduce((a, b) => (dist(p, M.SWITCHES[a]) < dist(p, M.SWITCHES[b]) ? a : b))]; goTo(G, p, s.x, s.z); return; }
    }
    const T = targets(G, p);
    // việc ngay trước mặt
    // (việc đang định làm → cứu người / đặt bùa → tiện tay lục chỗ giấu ngay cạnh → chưa có việc thì làm việc gần nhất)
    const usable = T.filter(t => t.kind !== 'need' && t.tg !== skip);
    const here = usable.find(t => t.tg === ai.job) || usable.find(t => t.tg.startsWith('rev') || t.tg === 'alt') || usable.find(t => t.tg.startsWith('sp') && t.d < 1.3) || (!ai.job ? usable[0] : null);
    if (here) {
      if (here.kind === 'tap') { act(G, p.id, { k: 'place' }); ai.job = null; return; }
      if (here.kind === 'mini') { ai.work = { tg: here.tg, t: 0, kind: here.tg === 'brk' ? 'brk' : here.tg.startsWith('sw') ? 'sw' : 'puz' }; ai.job = here.tg; return; }
      if (here.kind === 'hold') { act(G, p.id, { k: 'hold', tg: here.tg }); ai.job = here.tg; ai.holdAt = G.t; return; }
    }
    // 1. cứu đồng đội
    if (p.st === 'ok') {
      const v = H.filter(q => q !== p && q.st !== 'ok').sort((a, b) => dist(p, a) - dist(p, b))[0];
      if (v && dist(p, v) < 22 && !H.some(q => q !== p && q.st === 'ok' && isBot(q) && q.ai.job === 'rev' + v.id && dist(q, v) < dist(p, v))) { ai.job = 'rev' + v.id; goTo(G, p, v.x, v.z); return; }
    }
    // 2. mang bùa về bàn thờ
    if (p.carry >= 0) { ai.job = 'alt'; goTo(G, p, M.ALTAR.x, M.ALTAR.z + 1.4); return; }
    // 3. nghi lễ
    if (G.altar.n >= C.TAL_N && p.st === 'ok') {
      const sh = M.ROOM_ID.shrine;
      if (!G.rooms[sh].lit && G.breaker && !claimed(G, p, 'sw' + sh)) { ai.job = 'sw' + sh; goTo(G, p, M.SWITCHES[sh].x, M.SWITCHES[sh].z); return; }
      ai.job = 'ritual';
      if (!ai.spot || dist(ai.spot, M.ALTAR) > M.ALTAR.r) { const a = rnd(0, 6.28); ai.spot = { x: M.ALTAR.x + Math.cos(a) * 1.8, z: M.ALTAR.z + Math.sin(a) * 1.8 }; }
      if (!atGoal(p, ai.spot.x, ai.spot.z, 0.8)) goTo(G, p, ai.spot.x, ai.spot.z); else { ai.path = null; ai.look = ghosts(G).find(g => g.banT <= 0 && dist(g, p) < 8) || null; }
      return;
    }
    // 4. cầu dao tổng
    if (!G.breaker) {
      const going = H.filter(q => q !== p && isBot(q) && q.ai.job === 'brk').length;
      if (going < 2) { ai.job = 'brk'; goTo(G, p, M.BREAKER.x, M.BREAKER.z); return; }
    }
    // 5. bùa: biết chỗ (đã thấy / phòng sáng) thì đi lấy
    if (p.st === 'ok') {
      G.tals.forEach((t, i) => { if (t.st === 'ground' && !t.hid && (roomLit(G, t.x, t.z) || (dist(p, t) < 7 && M.los(p.x, p.z, t.x, t.z, closed)) || (t.kind === 'duo' && H.some(q => q.hold === 'tal' + i)))) ai.seen.add(i); });
      const known = [...ai.seen].filter(i => G.tals[i].st === 'ground' && !G.tals[i].hid).sort((a, b) => dist(p, G.tals[a]) - dist(p, G.tals[b]));
      for (const i of known) {
        const t = G.tals[i], key = 'tal' + i;
        if (key === skip) continue;
        if (t.kind !== 'duo' && claimed(G, p, key)) continue;
        if (t.kind === 'duo' && H.filter(q => q !== p && isBot(q) && q.ai.job === key).length >= 2) continue;
        ai.job = key; goTo(G, p, t.x, t.z); return;
      }
    }
    // 6. lục chỗ giấu tìm bùa (xen kẽ với bật đèn; đèn xong hết thì chỉ còn lục)
    const searching = () => {
      if (p.st !== 'ok' || !G.tals.some(t => t.hid && t.st === 'ground')) return false;
      let best = -1, bd = 1e9;
      M.SPOTS.forEach((s, i) => { if (G.spots[i] || 'sp' + i === skip || claimed(G, p, 'sp' + i)) return; const d = dist(p, s) + (ai.job === 'sp' + i ? -6 : 0); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return false;
      const s = M.SPOTS[best]; ai.job = 'sp' + best; goTo(G, p, s.x - s.wx * 0.6, s.z - s.wz * 0.6); return true;
    };
    if (ai.job && ai.job.startsWith('sp') && searching()) return;
    const preferSearch = (p.id + Math.floor(G.t / 25)) % 2 === 0;
    if (G.breaker && preferSearch && searching()) return;
    // 7. bật đèn phòng
    if (G.breaker) {
      const dark = G.rooms.map((r, i) => i).filter(i => !G.rooms[i].lit && !claimed(G, p, 'sw' + i)).sort((a, b) => dist(p, M.SWITCHES[a]) - dist(p, M.SWITCHES[b]));
      if (dark.length) { const r = dark[Math.random() < 0.8 ? 0 : Math.min(1, dark.length - 1)]; ai.job = 'sw' + r; goTo(G, p, M.SWITCHES[r].x, M.SWITCHES[r].z); return; }
    }
    if (searching()) return;
    // 8. đồ gần
    const it = G.items.filter(x => dist(x, p) < 9 && ((x.k === 'bat' && p.bat < 70) || (x.k === 'cam' && p.cam < 2))).sort((a, b) => dist(p, a) - dist(p, b))[0];
    if (it && p.st === 'ok') { ai.job = 'item'; goTo(G, p, it.x, it.z); return; }
    // 9. đi lùng phòng chưa xem
    if (!ai.path || !ai.path.length || ai.job !== 'explore') {
      ai.visited = ai.visited || {};
      const r0 = M.roomAt(p.x, p.z); if (r0 >= 0) ai.visited[r0] = G.t;
      const rooms = M.ROOM_DEFS.map((d, i) => i).sort((a, b) => (ai.visited[a] || -1e9) - (ai.visited[b] || -1e9) || Math.random() - 0.5);
      const r = rooms[(Math.random() * 3) | 0], sp = pick(M.roomTiles(r)), c = M.center(sp[0], sp[1]);
      ai.job = 'explore'; ai.visited[r] = G.t; goTo(G, p, c.x, c.z);
    }
  }
  function ghostThink(G, p) {
    const ai = p.ai;
    if (p.banT > 0) { ai.path = null; return; }
    const H = hunters(G).filter(h => h.st === 'ok');
    // hù được thì hù luôn
    if (p.cds.scare <= 0 && scareTarget(G, p)) { act(G, p.id, { k: 'scare' }); return; }
    // bị rọi / yếu: chạy trốn vào bóng tối
    if (p.beam || p.hp < 30 || p.inLit) {
      if (p.beam && p.cds.phase <= 0 && Math.random() < 0.5) act(G, p.id, { k: 'phase' });
      if (!ai.flee || ai.repath <= 0 || atGoal(p, ai.flee.x, ai.flee.z)) {
        const darkTiles = [...M.CORRIDOR.filter(() => !G.breaker), ...M.ROOM_DEFS.flatMap((d, r) => (G.rooms[r].lit ? [] : M.roomTiles(r, false)))];
        let best = null, bs = -1e9;
        for (let i = 0; i < 24 && darkTiles.length; i++) {
          const t = pick(darkTiles), c = M.center(t[0], t[1]);
          const s = Math.min(...H.map(h => dist(h, c)), 30) - dist(p, c) * 0.4;
          if (s > bs) { bs = s; best = c; }
        }
        if (best) { ai.flee = best; goTo(G, p, best.x, best.z); }
      }
      ai.job = 'flee';
      return;
    }
    ai.flee = null;
    const T = targets(G, p);
    // phá đèn: ưu tiên phòng thờ khi đang làm lễ, rồi phòng có người
    if (p.cds.sabo <= 0) {
      const s = T.find(t => t.ab === 'sabo');
      if (s) { act(G, p.id, { k: 'sabo', tg: s.tg }); return; }
    }
    // giấu lại bùa: lá đã lộ thì giấu ngay; lá còn giấu kín thì chỉ dời khi thợ săn sắp lục tới
    if (p.cds.hide <= 0) { const s = T.find(t => t.ab === 'hide' && (!G.tals[+t.tg.slice(4)].hid || H.some(h => dist(h, G.tals[+t.tg.slice(4)]) < 7))); if (s && Math.random() < 0.6) { act(G, p.id, { k: 'hide', tg: s.tg }); return; } }
    ai.fakeT -= 0.3;
    if (ai.fakeT <= 0 && p.cds.fake <= 0) { ai.fakeT = rnd(10, 20); p.yaw = rnd(0, 6.28); act(G, p.id, { k: 'fake' }); }
    if (G.altar.n >= C.TAL_N) {
      const sh = M.ROOM_ID.shrine, sw = M.SWITCHES[sh];
      if (G.rooms[sh].lit && p.cds.sabo <= 0) { ai.job = 'sabo'; goTo(G, p, sw.x, sw.z); return; }
    } else if (p.cds.sabo <= 0 && Math.random() < 0.25) {
      const lit = G.rooms.map((r, i) => i).filter(i => G.rooms[i].lit).sort((a, b) => dist(p, M.SWITCHES[a]) - dist(p, M.SWITCHES[b]));
      if (lit.length && dist(p, M.SWITCHES[lit[0]]) < 22) { ai.job = 'sabo'; goTo(G, p, M.SWITCHES[lit[0]].x, M.SWITCHES[lit[0]].z); return; }
    }
    if (ai.job === 'sabo' && ai.path && ai.path.length) return;
    // chọn nạn nhân: người đứng một mình, ở chỗ tối, đang sợ
    let best = null, bs = 1e9;
    for (const h of H) {
      let s = dist(p, h) - (alone(G, h) ? 8 : 0) - h.fear * 0.08 + (h.inLit ? 14 : 0);
      if (G.altar.n >= C.TAL_N && dist(h, M.ALTAR) < M.ALTAR.r) s -= 10;
      if (s < bs) { bs = s; best = h; }
    }
    if (best) {
      ai.job = 'hunt';
      // đóng sập cửa sau lưng nạn nhân
      if (p.cds.door <= 0 && dist(p, best) < 7) { const d = T.find(t => t.ab === 'door'); if (d && Math.random() < 0.3) act(G, p.id, { k: 'door', tg: d.tg }); }
      if (dist(p, best) < 1.6) { ai.path = null; ai.look = best; return; }
      ai.repath = Math.min(ai.repath, 0.6);
      goTo(G, p, best.x, best.z);
      return;
    }
    if (!ai.path || !ai.path.length) { const r = pick(M.ROOM_DEFS.map((d, i) => i)), sp = pick(M.roomTiles(r)), c = M.center(sp[0], sp[1]); goTo(G, p, c.x, c.z); }
  }

  // ── gửi cho khách ──
  const r2 = v => Math.round(v * 100) / 100;
  function snap(G) {
    return {
      t: r2(G.t), dur: G.dur, ph: G.phase, w: G.winner, why: G.why, br: G.breaker ? 1 : 0,
      lit: G.rooms.map(r => (r.lit ? 1 : 0) + (r.flick > 0 ? 2 : 0)), dr: G.doors.map(d => (d.closed > 0 ? 1 : 0)),
      tal: G.tals.map(t => [r2(t.x), r2(t.z), t.st, t.by, t.kind, t.hid ? 1 : 0]), sp: G.spots.join(''), it: G.items.map(i => [i.id, i.k, r2(i.x), r2(i.z)]),
      alt: [G.altar.n, r2(G.altar.prog)],
      P: G.players.map(p => ({
        id: p.id, n: p.name, cid: p.cid, tm: p.team, ci: p.ci, b: isBot(p) ? 1 : 0, afk: p.afk ? 1 : 0, x: r2(p.x), z: r2(p.z), jy: r2(p.jy), y: r2(p.yaw), pi: r2(p.pitch), st: p.st, f: Math.round(p.fear), dT: r2(p.downT),
        fl: p.fl ? 1 : 0, bat: Math.round(p.bat), cam: p.cam, c: p.carry, hp: Math.round(p.hp), ban: r2(p.banT), ho: p.hold, hp2: r2(p.holdP),
        cd: Object.fromEntries(Object.entries(p.cds).map(([k, v]) => [k, r2(v)])), ph: r2(p.phaseT), stn: r2(p.stunT), v: r2(p.vis), bm: p.beam, mv: p.mv ? 1 : 0, s8: p.st8,
      })),
    };
  }

  // dựng lại một "G" gọn từ bản snap để máy khách tự tính việc ở gần (targets / scareTarget)
  function fromSnap(s) {
    return {
      phase: s.ph, breaker: !!s.br, rooms: s.lit.map(v => ({ lit: !!(v & 1) })), doors: s.dr.map(v => ({ closed: v })),
      tals: s.tal.map(t => ({ x: t[0], z: t[1], st: t[2], by: t[3], kind: t[4], hid: !!t[5] })), spots: Array.from(s.sp || '', Number),
      players: s.P.map(p => ({ id: p.id, team: p.tm, st: p.st, x: p.x, z: p.z, carry: p.c, banT: p.ban, stunT: p.stn, inLit: false })),
    };
  }

  root.GHEngine = { C, newGame, step, act, setInput, snap, targets, scareTarget, isBot, fwd, yawTo, angDiff, fromSnap };
})(typeof window !== 'undefined' ? window : globalThis);
