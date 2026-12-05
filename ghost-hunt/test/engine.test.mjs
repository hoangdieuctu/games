// Chạy: node ghost-hunt/test/engine.test.mjs
// Cho toàn máy chơi nhiều ván, kiểm tra ván nào cũng kết thúc, luật chính chạy đúng.
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
for (const f of ['map.js', 'engine.js']) vm.runInThisContext(readFileSync(join(dir, f), 'utf8'), { filename: f });
const M = globalThis.GHMap, E = globalThis.GHEngine;

// bản đồ: mọi ô đi được đều tới được từ sảnh
{
  const s = M.center(4, 26); let bad = 0;
  for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (M.passable(x, y)) { const c = M.center(x, y); if (!M.path(s.x, s.z, c.x, c.z)) bad++; }
  assert.equal(bad, 0, 'có ô không tới được');
  assert.equal(M.SWITCHES.length, M.ROOM_DEFS.length);
}

// nhảy: bàn thấp chỉ bước lên được khi chân đủ cao; kệ cao thì không
{
  const desk = M.center(4, 24), shelf = M.center(24, 25);
  assert.equal(M.passable(4, 24, {}), false);
  assert.equal(M.passable(4, 24, { top: 0.5 }), false);
  assert.equal(M.passable(4, 24, { top: 0.85 }), true);
  assert.equal(M.passable(24, 25, { top: 1.1 }), false, 'kệ cao không nhảy lên được');
  assert.equal(M.passable(27, 15, { top: 1.1 }), false, 'không nhảy lên bàn thờ');
  assert.equal(M.groundAt(desk.x, desk.z, 0.3), 0.78);
  assert.equal(M.groundAt(M.center(2, 26).x, M.center(2, 26).z, 0.3), 0);
  assert.ok(shelf);
}

const bots = (n, g) => ({ players: Array.from({ length: n }, (_, i) => ({ name: 'B' + i, bot: true })), ghosts: g, minutes: 7 });

// luật cơ bản
{
  const G = E.newGame(bots(8, 2));
  assert.equal(G.players.filter(p => p.team === 'g').length, 2);
  assert.equal(G.tals.length, 5);
  const h = G.players.find(p => p.team === 'h'), g = G.players.find(p => p.team === 'g');
  h.bot = false; g.bot = false;
  // hù: đặt ma sát người, phòng tối
  g.x = h.x + 1; g.z = h.z; g.cds.scare = 0;
  G.players.filter(p => p.team === 'h' && p !== h).forEach(p => { p.x = 60; p.z = 4; p.bot = false; });
  assert.ok(E.act(G, g.id, { k: 'scare' }));
  assert.equal(h.fear, 68, 'một mình bị hù gấp đôi');
  g.cds.scare = 0; E.act(G, g.id, { k: 'scare' });
  assert.equal(h.st, 'down');
  // đồng đội lay dậy
  const h2 = G.players.find(p => p.team === 'h' && p !== h); h2.bot = false; h2.x = h.x + 0.5; h2.z = h.z;
  g.x = 60; g.z = 40; g.bot = false;
  assert.ok(E.act(G, h2.id, { k: 'hold', tg: 'rev' + h.id }));
  for (let i = 0; i < 40; i++) E.step(G, 0.1);
  assert.equal(h.st, 'ok', 'lay dậy được');
  // công tắc cần cầu dao trước
  const sw = M.SWITCHES[0]; h2.x = sw.x; h2.z = sw.z;
  assert.equal(E.act(G, h2.id, { k: 'done', tg: 'sw0' }), false);
  h2.x = M.BREAKER.x; h2.z = M.BREAKER.z;
  assert.ok(E.act(G, h2.id, { k: 'done', tg: 'brk' }));
  h2.x = sw.x; h2.z = sw.z;
  assert.ok(E.act(G, h2.id, { k: 'done', tg: 'sw0' }));
  assert.ok(G.rooms[0].lit);
  // tia đèn làm ma mất máu
  g.x = h2.x; g.z = h2.z - 3; g.hp = 100; h2.yaw = 0; h2.fl = true; h2.bat = 100;
  const hp0 = g.hp; E.step(G, 0.5);
  assert.ok(g.hp < hp0, 'tia đèn trúng ma');
  // bùa giấu kín: chưa lục thì không lấy được; lục chỗ trống không ra bùa; lục đúng chỗ thì bùa lộ ra
  {
    const t = G.tals[0], s = M.SPOTS[t.spot];
    assert.ok(t.hid);
    h2.x = t.x; h2.z = t.z; h2.carry = -1;
    assert.ok(!E.targets(G, h2).some(x => x.tg === 'tal0'), 'bùa còn giấu thì không có nút lấy');
    const emptyI = M.SPOTS.findIndex((sp, i) => !G.tals.some(q => q.spot === i));
    h2.x = M.SPOTS[emptyI].x; h2.z = M.SPOTS[emptyI].z;
    assert.ok(E.act(G, h2.id, { k: 'done', tg: 'sp' + emptyI }));
    assert.equal(G.spots[emptyI], 1); assert.ok(t.hid, 'lục chỗ trống không làm lộ bùa');
    assert.ok(!E.targets(G, h2).some(x => x.tg === 'sp' + emptyI), 'chỗ đã lục không lục lại');
    h2.x = s.x; h2.z = s.z;
    assert.ok(E.act(G, h2.id, { k: 'done', tg: 'sp' + t.spot }));
    assert.equal(t.hid, false);
    h2.x = t.x; h2.z = t.z;
    assert.ok(E.targets(G, h2).some(x => x.tg === 'tal0'));
    // ma giấu lại: bùa chui vào chỗ giấu khác, chỗ đó thành chưa lục
    g.x = t.x + 1; g.z = t.z; g.cds.hide = 0; g.banT = 0; g.hp = 100;
    assert.ok(E.act(G, g.id, { k: 'hide', tg: 'hide0' }));
    assert.ok(t.hid); assert.equal(G.spots[t.spot], 0);
    g.x = 60; g.z = 40;
  }
  // tủ cao chắn tia đèn: ma núp trong tủ rack thì không nhìn thấy
  {
    const a = M.center(24, 4), b = M.center(30, 4), inRack = M.center(27, 3);
    assert.ok(M.los(a.x, a.z, b.x, b.z));
    assert.equal(M.los(a.x, M.center(24, 3).z, b.x, M.center(30, 3).z), false, 'tủ rack chắn tầm nhìn');
    assert.equal(M.los(a.x, a.z, inRack.x, inRack.z), false);
  }
  // snap / fromSnap
  const s = JSON.parse(JSON.stringify(E.snap(G)));
  const L = E.fromSnap(s);
  assert.equal(L.players.length, 8);
}

// cả ván toàn máy: phải kết thúc
const res = { h: 0, g: 0 }, why = {};
for (let k = 0; k < 12; k++) {
  const G = E.newGame(bots(8, 2));
  let n = 0;
  while (G.phase === 'play' && n < 7 * 60 * 20 + 10) { E.step(G, 0.05); G.ev.length = 0; n++; }
  assert.equal(G.phase, 'over', 'ván phải kết thúc');
  res[G.winner]++; why[G.why] = (why[G.why] || 0) + 1;
  const H = G.players.filter(p => p.team === 'h');
  if (k < 3) console.log(`ván ${k + 1}: ${G.winner} (${G.why}) t=${G.t.toFixed(0)}s, đèn ${G.rooms.filter(r => r.lit).length}/11, bùa ${G.altar.n}/5 (lục ${G.spots.filter(Boolean).length}/${G.spots.length} chỗ), lễ ${(G.altar.prog * 100) | 0}%, ngất ${H.filter(h => h.st !== 'ok').length}`);
}
console.log('kết quả 12 ván:', res, why);
console.log('OK');
