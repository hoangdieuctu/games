// Bản đồ toà nhà: lưới ô vuông, mỗi ô TILE mét. Toạ độ thế giới: x = cột * TILE, z = hàng * TILE (tâm ô cộng nửa ô).
// Dùng chung cho máy chủ (engine.js), hình 3D (view.js) và bài kiểm tra chạy bằng node.
(function (root) {
  const TILE = 1.5, W = 44, H = 30;
  const FLOOR = 0, WALL = 1, DOOR = 2, PROP = 3;
  // phòng: [khoá, x0, y0, x1, y1] (ô, tính cả hai đầu), màu tường / sàn
  const ROOM_DEFS = [
    ['meeting', 1, 1, 9, 8, '#7c8aa6', '#6b5a4a'],
    ['boss', 11, 1, 18, 8, '#8a6f5a', '#5a3a2a'],
    ['server', 23, 1, 31, 8, '#5f7f8f', '#3a4550'],
    ['print', 33, 1, 42, 8, '#8f8a6a', '#5f5a50'],
    ['office', 1, 13, 18, 18, '#7f9a8a', '#5a6670'],
    ['shrine', 23, 13, 31, 18, '#9a5a4a', '#5a2a22'],
    ['pantry', 33, 13, 42, 18, '#a09070', '#7a7068'],
    ['lobby', 1, 23, 9, 28, '#8a8fa8', '#6a6a72'],
    ['wc', 11, 23, 18, 28, '#7aa0a8', '#9aa8aa'],
    ['storage', 23, 23, 31, 28, '#7a6a5a', '#4f4840'],
    ['utility', 33, 23, 42, 28, '#6a6a60', '#45453f'],
  ];
  const DOORS = [
    [5, 9], [10, 4], [15, 9], [19, 4], [27, 9], [22, 4], [38, 9],
    [5, 12], [15, 12], [8, 19], [19, 15], [27, 12], [27, 19], [22, 15], [38, 12], [38, 19],
    [5, 22], [10, 25], [15, 22], [27, 22], [22, 25], [38, 22],
  ];
  // đồ đạc chắn đường người (ma bay qua được): [x0, y0, x1, y1, loại]
  const PROPS = [
    [4, 4, 6, 5, 'table'], [13, 3, 16, 3, 'desk'], [25, 3, 29, 3, 'rack'], [25, 6, 29, 6, 'rack'],
    [40, 2, 41, 2, 'printer'], [35, 5, 37, 5, 'desk'],
    [3, 15, 4, 16, 'desk'], [7, 15, 8, 16, 'desk'], [12, 15, 13, 16, 'desk'], [16, 14, 16, 16, 'desk'],
    [35, 14, 40, 14, 'counter'], [27, 15, 27, 15, 'altar'],
    [3, 24, 6, 24, 'desk'], [12, 27, 13, 27, 'stall'], [16, 27, 17, 27, 'stall'],
    [24, 24, 24, 27, 'shelf'], [30, 24, 30, 27, 'shelf'], [35, 25, 36, 26, 'generator'],
    [27, 25, 27, 27, 'shelf'],
    // tủ sắt dọc hành lang: cao, chắn tầm đèn — ma núp sau / trong tủ
    [7, 10, 7, 10, 'locker'], [30, 11, 30, 11, 'locker'], [13, 21, 13, 21, 'locker'], [34, 20, 34, 20, 'locker'], [20, 6, 20, 6, 'locker'], [21, 24, 21, 24, 'locker'], [41, 10, 41, 10, 'locker'], [2, 21, 2, 21, 'locker'],
  ];
  // vách ngăn / cột trong phòng (tường thật): tạo góc khuất
  const PARTITIONS = [
    [7, 1, 7, 2], [16, 6, 17, 6], [37, 1, 37, 2], [10, 16, 10, 18], [13, 13, 13, 14], [5, 17, 5, 18],
    [24, 17, 24, 17], [30, 14, 30, 14], [36, 17, 36, 18], [7, 26, 7, 26], [40, 23, 40, 24], [26, 5, 26, 5],
  ];
  const PROP_H = { table: 0.78, desk: 0.78, rack: 2.2, printer: 1.1, counter: 0.95, altar: 1.3, stall: 1.9, shelf: 2.1, generator: 1.4, locker: 2.0 };
  const TALL = 1.8; // đồ cao từ mức này trở lên thì chắn tầm nhìn / tia đèn
  const grid = new Uint8Array(W * H).fill(WALL);
  const roomOf = new Int8Array(W * H).fill(-1); // -1: hành lang / tường
  const propOf = new Array(W * H).fill(null);
  const idx = (x, y) => y * W + x;
  const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  ROOM_DEFS.forEach(([, x0, y0, x1, y1], r) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { grid[idx(x, y)] = FLOOR; roomOf[idx(x, y)] = r; } });
  // phòng làm việc chung rộng: bỏ bức tường giữa
  for (let y = 13; y <= 18; y++) { grid[idx(10, y)] = FLOOR; roomOf[idx(10, y)] = 4; }
  for (const [x0, y0, x1, y1] of PARTITIONS) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) grid[idx(x, y)] = WALL;
  const carve = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (roomOf[idx(x, y)] < 0) grid[idx(x, y)] = FLOOR; };
  carve(1, 10, 42, 11); carve(1, 20, 42, 21); carve(20, 1, 21, 28);
  const doorAt = new Int16Array(W * H).fill(-1);
  DOORS.forEach(([x, y], i) => { grid[idx(x, y)] = DOOR; doorAt[idx(x, y)] = i; });
  for (const [x0, y0, x1, y1, k] of PROPS) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { grid[idx(x, y)] = PROP; propOf[idx(x, y)] = k; }

  const cell = (x, y) => (inb(x, y) ? grid[idx(x, y)] : WALL);
  const roomAtTile = (x, y) => (inb(x, y) ? roomOf[idx(x, y)] : -1);
  const tileOf = v => Math.floor(v / TILE);
  const roomAt = (x, z) => roomAtTile(tileOf(x), tileOf(z));
  const center = (tx, ty) => ({ x: (tx + 0.5) * TILE, z: (ty + 0.5) * TILE });

  // phòng của một cửa: hai ô hai bên cửa
  const doorRooms = DOORS.map(([x, y]) => [roomAtTile(x - 1, y), roomAtTile(x + 1, y), roomAtTile(x, y - 1), roomAtTile(x, y + 1)].filter(r => r >= 0));

  // công tắc đèn mỗi phòng: cạnh cửa đầu tiên của phòng, phía trong, gắn lên tường
  const SWITCHES = ROOM_DEFS.map((d, r) => {
    for (const [dx, dy] of DOORS) {
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const ix = dx + ox, iy = dy + oy;
        if (roomAtTile(ix, iy) !== r) continue;
        // dịch dọc theo tường 1 ô cho khỏi chắn cửa
        const along = ox ? [[0, 1], [0, -1]] : [[1, 0], [-1, 0]];
        for (const [ax, ay] of along) {
          const sx = ix + ax, sy = iy + ay;
          if (roomAtTile(sx, sy) === r && cell(sx, sy) === FLOOR && cell(sx - ox, sy - oy) === WALL) {
            const c = center(sx, sy);
            return { r, tx: sx, ty: sy, x: c.x, z: c.z, wx: -ox, wz: -oy }; // (wx, wz): hướng ra phía tường
          }
        }
      }
    }
    throw new Error('no switch spot ' + d[0]);
  });
  const BREAKER = (() => { const c = center(42, 26); return { tx: 42, ty: 26, x: c.x, z: c.z, wx: 1, wz: 0 }; })();
  const ALTAR = (() => { const c = center(27, 15); return { x: c.x, z: c.z, r: 3.2 }; })();
  const ROOM_ID = Object.fromEntries(ROOM_DEFS.map((d, i) => [d[0], i]));
  const HUNTER_SPAWN = ROOM_ID.lobby, GHOST_SPAWN = ROOM_ID.server;

  // ô trống trong phòng (không sát cửa, không phải đồ đạc) — chỗ đặt bùa / đồ
  const tilesMemo = new Map();
  function roomTiles(r, margin = true) {
    const key = r * 2 + (margin ? 1 : 0);
    if (tilesMemo.has(key)) return tilesMemo.get(key);
    const out = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      if (roomOf[idx(x, y)] !== r || grid[idx(x, y)] !== FLOOR) continue;
      if (margin && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => cell(x + a, y + b) === DOOR)) continue;
      if (SWITCHES.some(s => s.tx === x && s.ty === y) || (BREAKER.tx === x && BREAKER.ty === y)) continue;
      out.push([x, y]);
    }
    tilesMemo.set(key, out);
    return out;
  }
  // ── chỗ giấu bùa: hộp, thùng rác, chậu cây, tủ hồ sơ kê sát tường. Chọn cố định (ngẫu nhiên có hạt giống) để máy nào cũng giống nhau ──
  const SPOT_KINDS = ['box', 'bin', 'plant', 'drawer'];
  const SPOTS = (() => {
    let seed = 20261205; const rand = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const out = [];
    const solid = (x, y) => { const c = cell(x, y); return c === WALL || (c === PROP && PROP_H[propOf[idx(x, y)]] >= TALL); };
    ROOM_DEFS.forEach(([key, x0, y0, x1, y1], r) => {
      const quota = key === 'office' ? 7 : key === 'lobby' || key === 'shrine' ? 2 : 4;
      const cand = [];
      for (const [x, y] of roomTiles(r)) {
        if (Math.hypot((x + 0.5) * TILE - ALTAR.x, (y + 0.5) * TILE - ALTAR.z) < ALTAR.r + 0.8) continue;
        const side = [[1, 0], [-1, 0], [0, 1], [0, -1]].find(([a, b]) => solid(x + a, y + b));
        if (side) cand.push([x, y, side, rand()]);
      }
      cand.sort((a, b) => a[3] - b[3]);
      const mine = [];
      for (const [x, y, side] of cand) {
        if (mine.length >= quota) break;
        if (mine.some(m => Math.max(Math.abs(m[0] - x), Math.abs(m[1] - y)) < 3)) continue;
        mine.push([x, y]);
        const c = center(x, y);
        out.push({ r, tx: x, ty: y, x: c.x + side[0] * 0.42, z: c.z + side[1] * 0.42, wx: side[0], wz: side[1], kind: SPOT_KINDS[out.length % SPOT_KINDS.length] });
      }
    });
    return out;
  })();
  const CORRIDOR = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (grid[idx(x, y)] === FLOOR && roomOf[idx(x, y)] < 0) CORRIDOR.push([x, y]);

  // có đi vào được ô này không. o.ghost: ma bay qua đồ đạc; o.phase: xuyên tường; o.closed(i): cửa i đang đóng
  function passable(tx, ty, o = {}) {
    if (!inb(tx, ty) || tx === 0 || ty === 0 || tx === W - 1 || ty === H - 1) return false;
    const c = grid[idx(tx, ty)];
    if (c === FLOOR) return true;
    if (c === PROP) return !!o.ghost || (o.top !== undefined && PROP_H[propOf[idx(tx, ty)]] <= o.top); // o.top: độ cao chân người đang nhảy
    if (c === DOOR) return !!o.ghost || !(o.closed && o.closed(doorAt[idx(tx, ty)]));
    return !!o.phase;
  }
  // đi có va chạm: thử từng trục để trượt dọc tường
  function move(x, z, dx, dz, rad, o) {
    const ok = (px, pz) => {
      const x0 = tileOf(px - rad), x1 = tileOf(px + rad), z0 = tileOf(pz - rad), z1 = tileOf(pz + rad);
      return passable(x0, z0, o) && passable(x1, z0, o) && passable(x0, z1, o) && passable(x1, z1, o);
    };
    let nx = x + dx, nz = z;
    if (!ok(nx, nz)) nx = x;
    let nz2 = nz + dz;
    if (!ok(nx, nz2)) nz2 = nz;
    return [nx, nz2];
  }
  // độ cao mặt đứng tại (x, z): 0 là sàn, đứng trên bàn thì bằng chiều cao bàn
  function groundAt(x, z, rad) {
    let h = 0;
    for (let i = 0; i < 4; i++) {
      const tx = tileOf(x + (i & 1 ? rad : -rad)), ty = tileOf(z + (i & 2 ? rad : -rad));
      if (inb(tx, ty) && grid[idx(tx, ty)] === PROP) h = Math.max(h, PROP_H[propOf[idx(tx, ty)]]);
    }
    return h;
  }
  // nhìn thấy nhau không (tường, cửa đóng và đồ cao chắn; đồ thấp không chắn)
  function los(ax, az, bx, bz, closed) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (TILE * 0.25));
    for (let i = 1; i < n; i++) {
      const t = i / n, tx = tileOf(ax + (bx - ax) * t), ty = tileOf(az + (bz - az) * t), c = cell(tx, ty);
      if (c === WALL || (c === PROP && PROP_H[propOf[idx(tx, ty)]] >= TALL)) return false;
      if (c === DOOR && closed && closed(doorAt[idx(tx, ty)])) return false;
    }
    return true;
  }
  // tia từ (x,z) theo hướng, dừng trước tường — điểm chạm
  function rayEnd(x, z, dx, dz, maxD) {
    const step = 0.2; let px = x, pz = z;
    for (let d = 0; d < maxD; d += step) {
      const nx = x + dx * d, nz = z + dz * d;
      if (cell(tileOf(nx), tileOf(nz)) === WALL) break;
      px = nx; pz = nz;
    }
    return { x: px, z: pz };
  }
  // BFS trên lưới, trả về danh sách điểm (tâm ô) từ a tới b
  const DX = [1, -1, 0, 0], DY = [0, 0, 1, -1];
  const bfsPrev = new Int32Array(W * H), bfsQ = new Int32Array(W * H);
  function path(ax, az, bx, bz, o = {}) {
    const sx = tileOf(ax), sy = tileOf(az); let tx = tileOf(bx), ty = tileOf(bz);
    if (!passable(tx, ty, o)) { // đích là đồ đạc / tường: lấy ô đi được gần nhất
      let best = null, bd = 1e9;
      for (let y = ty - 2; y <= ty + 2; y++) for (let x = tx - 2; x <= tx + 2; x++) if (passable(x, y, o)) { const d = Math.hypot(x - tx, y - ty); if (d < bd) { bd = d; best = [x, y]; } }
      if (!best) return null;
      [tx, ty] = best;
    }
    if (!inb(sx, sy)) return null;
    const prev = bfsPrev.fill(-1), q = bfsQ;
    let h = 0, tl = 0; q[tl++] = idx(sx, sy); prev[idx(sx, sy)] = idx(sx, sy);
    const goal = idx(tx, ty);
    while (h < tl) {
      const c = q[h++]; if (c === goal) break;
      const cx = c % W, cy = (c / W) | 0;
      for (let k = 0; k < 4; k++) {
        const nx = cx + DX[k], ny = cy + DY[k];
        if (!inb(nx, ny)) continue;
        const ni = idx(nx, ny);
        if (prev[ni] >= 0 || !passable(nx, ny, o)) continue;
        prev[ni] = c; q[tl++] = ni;
      }
    }
    if (prev[goal] < 0) return null;
    const out = [];
    for (let c = goal; c !== idx(sx, sy); c = prev[c]) out.push(center(c % W, (c / W) | 0));
    out.reverse();
    return out;
  }
  // ô đi được gần nhất (khi ma hết xuyên tường mà đang kẹt trong tường)
  function nearestOpen(x, z, o = {}) {
    const tx = tileOf(x), ty = tileOf(z);
    for (let r = 0; r < 6; r++) {
      let best = null, bd = 1e9;
      for (let y = ty - r; y <= ty + r; y++) for (let xx = tx - r; xx <= tx + r; xx++) if (passable(xx, y, o)) { const c = center(xx, y), d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; best = c; } }
      if (best) return best;
    }
    return { x, z };
  }

  root.GHMap = {
    TILE, W, H, FLOOR, WALL, DOOR, PROP, ROOM_DEFS, DOORS, PROPS, PROP_H, SWITCHES, BREAKER, ALTAR, ROOM_ID, HUNTER_SPAWN, GHOST_SPAWN, CORRIDOR, SPOTS, PARTITIONS,
    cell, roomAtTile, roomAt, tileOf, center, roomTiles, passable, move, groundAt, los, rayEnd, path, nearestOpen, doorRooms, propOf: (x, y) => (inb(x, y) ? propOf[idx(x, y)] : null),
  };
})(typeof window !== 'undefined' ? window : globalThis);
