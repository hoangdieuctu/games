// Hình 3D góc nhìn thứ nhất bằng three.js (nạp từ CDN lúc vào game).
// Ánh sáng phòng không dùng đèn thật (tốn), mà cộng thêm "độ sáng" aLit vào từng mảng tường / sàn / trần qua shader;
// chỉ đèn pin là đèn thật (SpotLight, số lượng cố định để khỏi biên dịch lại shader).
const View = (() => {
  const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
  let THREE = null, R = null, scene = null, cam = null, ready = false;
  const M = GHMap, TL = M.TILE, WALL_H = 3, EYE = 1.62;
  let litMeshes = []; // [{mesh, keys:Int16Array, attr}]
  const level = new Float32Array(M.ROOM_DEFS.length + 1); // độ sáng hiện tại mỗi phòng (+1: hành lang ở cuối)
  const sent = new Float32Array(M.ROOM_DEFS.length + 1).fill(-1); // độ sáng đã đẩy lên GPU
  let tmpCol = null;
  let myLight, myTarget, otherLights = [], flashLight, ambient, hand, fixtures;
  const avatars = new Map(); let talObjs = [], itemObjs = new Map(), doorObjs = [], swLeds = [], brkLed, altarRing, altarTals = [];

  // độ phân giải tự điều chỉnh: máy yếu (khung hình chậm) thì hạ dần, máy khoẻ thì giữ nét
  const PX = [1.5, 1.25, 1, 0.8, 0.65]; let pxI = 0, slowT = 0, fastT = 0;
  const pxRatio = () => Math.min(devicePixelRatio || 1, PX[pxI]);
  function adapt(dt) {
    if (dt > 1 / 40) { slowT += dt; fastT = 0; } else if (dt < 1 / 55) { fastT += dt; slowT = Math.max(0, slowT - dt * 0.5); } else fastT = 0;
    if (slowT > 1.5 && pxI < PX.length - 1) { pxI++; slowT = 0; fastT = 0; R.setPixelRatio(pxRatio()); resize(); }
    else if (fastT > 20 && pxI > 0) { pxI--; fastT = 0; slowT = 0; R.setPixelRatio(pxRatio()); resize(); }
  }
  async function init(canvas) {
    if (ready) return true;
    try { THREE = await import(THREE_URL); } catch (e) { return false; }
    R = new THREE.WebGLRenderer({ canvas, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
    R.setPixelRatio(pxRatio());
    R.outputColorSpace = THREE.SRGBColorSpace;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);
    scene.fog = new THREE.Fog(0x000000, 3, 24);
    cam = new THREE.PerspectiveCamera(72, 1, 0.05, 80);
    cam.rotation.order = 'YXZ';
    scene.add(cam);
    ambient = new THREE.AmbientLight(0x8a9ab8, 0.06); scene.add(ambient);
    // đèn pin của mình
    myLight = new THREE.SpotLight(0xfff0d0, 0, 20, 0.44, 0.55, 1.5);
    myTarget = new THREE.Object3D(); myTarget.position.set(0, 0, -5); cam.add(myTarget); myLight.target = myTarget;
    myLight.position.set(0.18, -0.2, 0); cam.add(myLight);
    for (let i = 0; i < 2; i++) { const l = new THREE.SpotLight(0xfff0d0, 0, 16, 0.42, 0.5, 1.5); const tg = new THREE.Object3D(); scene.add(l); scene.add(tg); l.target = tg; otherLights.push(l); }
    flashLight = new THREE.PointLight(0xffffff, 0, 18, 1.2); scene.add(flashLight);
    // tay cầm đèn pin
    hand = new THREE.Group();
    const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.32, 12), new THREE.MeshLambertMaterial({ color: 0x30343c, emissive: 0x0b0c10 }));
    torch.rotation.x = Math.PI / 2; hand.add(torch);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.036, 14), new THREE.MeshBasicMaterial({ color: 0xfff3c0 })); lens.position.z = -0.161; hand.add(lens);
    hand.position.set(0.3, -0.3, -0.62); hand.scale.setScalar(0.8); hand.rotation.set(0.08, 0.12, 0); cam.add(hand);
    tmpCol = new THREE.Color();
    build();
    ready = true; resize();
    return true;
  }

  // vật liệu có độ sáng theo phòng
  function litMaterial(opt) {
    const m = new THREE.MeshLambertMaterial(opt);
    m.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aLit;\nvarying float vLit;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit = aLit;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLit;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vLit;');
    };
    return m;
  }
  function canvasTex(w, h, draw, rep) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
    if (rep) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; }
    return tx;
  }
  function instanced(geo, mat, list, keyOf, colorOf) {
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const keys = new Int16Array(list.length), a = new Float32Array(list.length);
    const col = new THREE.Color();
    list.forEach((it, i) => { mesh.setMatrixAt(i, it.m); keys[i] = keyOf(it); if (colorOf) { col.set(colorOf(it)); mesh.setColorAt(i, col); } });
    const attr = new THREE.InstancedBufferAttribute(a, 1); attr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aLit', attr);
    mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.matrixAutoUpdate = false; mesh.frustumCulled = false;
    scene.add(mesh); litMeshes.push({ mesh, keys, attr });
    return mesh;
  }
  const keyAt = (x, y) => { const r = M.roomAtTile(x, y); return r >= 0 ? r : M.ROOM_DEFS.length; };
  const mat4 = (x, y, z, ry = 0, rx = 0, sx = 1, sy = 1, sz = 1) => {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ'));
    return m.compose(new THREE.Vector3(x, y, z), q, new THREE.Vector3(sx, sy, sz));
  };

  function build() {
    const floorTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.28)'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.06})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); } });
    const wallTex = canvasTex(128, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 6); } g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(0, h - 22, w, 22); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, 70, w, 4); });
    const ceilTex = canvasTex(128, 128, (g, w, h) => { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = `rgba(0,0,0,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } });
    const floors = [], ceils = [], walls = [], props = [], lintels = [];
    for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) {
      const c = M.cell(x, y), cx = (x + 0.5) * TL, cz = (y + 0.5) * TL;
      if (c !== M.WALL) {
        floors.push({ m: mat4(cx, 0, cz, 0, -Math.PI / 2), x, y });
        ceils.push({ m: mat4(cx, WALL_H, cz, 0, Math.PI / 2), x, y });
        if (c === M.PROP) { const k = M.propOf(x, y); if (k !== 'altar') props.push({ m: mat4(cx, M.PROP_H[k] / 2, cz, 0, 0, TL * 0.98, M.PROP_H[k], TL * 0.98), x, y, k }); }
        if (c === M.DOOR) lintels.push({ m: mat4(cx, WALL_H - 0.35, cz, 0, 0, TL, 0.7, TL), x, y });
        continue;
      }
      // mặt tường hướng ra từng ô trống bên cạnh
      for (const [ox, oy, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
        const nx = x + ox, ny = y + oy;
        if (nx < 0 || ny < 0 || nx >= M.W || ny >= M.H || M.cell(nx, ny) === M.WALL) continue;
        walls.push({ m: mat4(cx + ox * TL / 2, WALL_H / 2, cz + oy * TL / 2, ry), x: nx, y: ny });
      }
    }
    const roomCol = (x, y, i) => { const r = M.roomAtTile(x, y); return r >= 0 ? M.ROOM_DEFS[r][i] : i === 5 ? '#7a7d86' : '#5a5e66'; };
    instanced(new THREE.PlaneGeometry(TL, TL), litMaterial({ map: floorTex }), floors, it => keyAt(it.x, it.y), it => roomCol(it.x, it.y, 6));
    instanced(new THREE.PlaneGeometry(TL, TL), litMaterial({ map: ceilTex, color: 0x888888 }), ceils, it => keyAt(it.x, it.y));
    instanced(new THREE.PlaneGeometry(TL, WALL_H), litMaterial({ map: wallTex }), walls, it => keyAt(it.x, it.y), it => roomCol(it.x, it.y, 5));
    const propCol = { table: '#6b4a32', desk: '#8a6a4a', rack: '#2a2f36', printer: '#c8c8c0', counter: '#b0a898', stall: '#9ab0b8', shelf: '#5a4a3a', generator: '#4a5a4a', locker: '#4a5870' };
    instanced(new THREE.BoxGeometry(1, 1, 1), litMaterial({}), props, it => keyAt(it.x, it.y), it => propCol[it.k] || '#777');
    instanced(new THREE.BoxGeometry(1, 1, 1), litMaterial({ map: wallTex }), lintels, it => M.ROOM_DEFS.length, () => '#6a6e78');
    // đèn trần mỗi phòng (sáng trắng khi có điện)
    const fx = [];
    M.ROOM_DEFS.forEach(([, x0, y0, x1, y1], r) => { for (let y = y0 + 1; y <= y1; y += 3) for (let x = x0 + 1; x <= x1; x += 3) if (M.cell(x, y) !== M.WALL) fx.push({ m: mat4((x + 0.5) * TL, WALL_H - 0.03, (y + 0.5) * TL, 0, 0, 0.9, 0.05, 0.35), r }); });
    fixtures = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: 0xffffff }), fx.length);
    fx.forEach((f, i) => { fixtures.setMatrixAt(i, f.m); fixtures.setColorAt(i, new THREE.Color(0x222222)); });
    fixtures.userData.rooms = fx.map(f => f.r); scene.add(fixtures);
    // cửa (hiện khi bị ma đóng sập)
    const doorMat = new THREE.MeshLambertMaterial({ color: 0x5a3a22, emissive: 0x120804 });
    M.DOORS.forEach(([x, y]) => {
      const horiz = M.cell(x - 1, y) === M.WALL; // tường chạy ngang → cửa nằm ngang
      const d = new THREE.Mesh(new THREE.BoxGeometry(horiz ? TL : 0.12, WALL_H - 0.7, horiz ? 0.12 : TL), doorMat);
      d.position.set((x + 0.5) * TL, (WALL_H - 0.7) / 2, (y + 0.5) * TL); d.visible = false; scene.add(d); doorObjs.push(d);
    });
    // công tắc + đèn báo
    const panelMat = new THREE.MeshLambertMaterial({ color: 0xd8d4c8, emissive: 0x111111 });
    const ledGeo = new THREE.SphereGeometry(0.035, 8, 6);
    M.SWITCHES.forEach(s => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), panelMat);
      p.position.set(s.x + s.wx * TL * 0.5, 1.35, s.z + s.wz * TL * 0.5); scene.add(p);
      const led = new THREE.Mesh(ledGeo, new THREE.MeshBasicMaterial({ color: 0xff2020 }));
      led.position.set(s.x + s.wx * (TL * 0.5 - 0.13), 1.45, s.z + s.wz * (TL * 0.5 - 0.13)); scene.add(led); swLeds.push(led);
    });
    const B = M.BREAKER;
    const bx = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.7), new THREE.MeshLambertMaterial({ color: 0x777f70, emissive: 0x0c0d0a }));
    bx.position.set(B.x + B.wx * (TL / 2 - 0.15), 1.3, B.z); scene.add(bx);
    brkLed = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff2020 }));
    brkLed.position.set(B.x + B.wx * (TL / 2 - 0.37), 1.65, B.z); scene.add(brkLed);
    // bàn thờ
    const A = M.ALTAR;
    const alt = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1, 1.1), litMaterial({ color: 0x6a1a12 })); alt.position.set(A.x, 0.5, A.z);
    alt.geometry.setAttribute('aLit', new THREE.Float32BufferAttribute(new Float32Array(alt.geometry.attributes.position.count).fill(0.3), 1)); scene.add(alt);
    const incense = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 12), new THREE.MeshLambertMaterial({ color: 0xb08a30, emissive: 0x2a1a00 })); incense.position.set(A.x, 1.1, A.z); scene.add(incense);
    altarRing = new THREE.Mesh(new THREE.RingGeometry(A.r - 0.12, A.r, 48), new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false }));
    altarRing.rotation.x = -Math.PI / 2; altarRing.position.set(A.x, 0.02, A.z); scene.add(altarRing);
    // chỗ giấu bùa: hộp giấy, thùng rác, chậu cây, tủ hồ sơ — lục rồi thì xẹp xuống và sẫm màu
    spotMesh = instanced(new THREE.BoxGeometry(1, 1, 1), litMaterial({}), M.SPOTS.map((s, i) => ({ m: spotMat(i, 0), s })), it => keyAt(it.s.tx, it.s.ty), it => SPOT_LOOK[it.s.kind][3]);
    talTex = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#f2d24a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#b01010'; g.lineWidth = 4; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = '#b01010'; g.font = 'bold 34px serif'; g.textAlign = 'center'; g.fillText('敕', w / 2, 46); g.fillText('令', w / 2, 92); g.fillRect(w / 2 - 2, 98, 4, 22); });
  }
  let talTex = null, spotMesh = null, spotSent = '';
  const SPOT_LOOK = { box: [0.55, 0.45, 0.55, '#a07a4a'], bin: [0.38, 0.55, 0.38, '#5a6068'], plant: [0.42, 0.95, 0.42, '#3f7a3a'], drawer: [0.5, 1.0, 0.42, '#8a9098'] };
  function spotMat(i, searched) { const s = M.SPOTS[i], [w, h, d] = SPOT_LOOK[s.kind], hh = h * (searched ? 0.55 : 1); return mat4(s.x, hh / 2, s.z, s.wx ? Math.PI / 2 : 0, 0, w, hh, d); }

  function talMesh(kind) {
    const g = new THREE.Group();
    const s = kind === 'duo' ? 1.5 : 1;
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.28 * s, 0.56 * s), new THREE.MeshLambertMaterial({ map: talTex, side: THREE.DoubleSide, emissive: 0x3a2a00 }));
    g.add(paper);
    if (kind === 'puz') { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.02, 6, 32), new THREE.MeshBasicMaterial({ color: 0xff5030, transparent: true, opacity: 0.7 })); g.add(ring); g.userData.ring = ring; }
    if (kind === 'duo') { const chain = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.03, 6, 6), new THREE.MeshLambertMaterial({ color: 0x888888, emissive: 0x222222 })); chain.rotation.x = Math.PI / 2; chain.position.y = -0.5; g.add(chain); }
    scene.add(g); return g;
  }
  function itemMesh(k) {
    let m;
    if (k === 'bat') { m = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.26, 10), new THREE.MeshLambertMaterial({ color: 0x40c060, emissive: 0x0a3010 })); }
    else { m = new THREE.Group(); m.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.14), new THREE.MeshLambertMaterial({ color: 0x222222, emissive: 0x111111 }))); const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.08, 12), new THREE.MeshLambertMaterial({ color: 0x555555, emissive: 0x202020 })); l.rotation.x = Math.PI / 2; l.position.z = 0.1; m.add(l); }
    scene.add(m); return m;
  }
  const HUE = ['#e8323c', '#2f7bff', '#2e9d4f', '#f5c518', '#ff8a1f', '#9b4dff', '#18c7c7', '#ff5fb0', '#8a6a4a', '#e0e0e0'];
  function nameSprite() {
    const c = document.createElement('canvas'); c.width = 256; c.height = 64;
    const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false, fog: false }));
    sp.scale.set(1.2, 0.3, 1); sp.userData = { c, tx, key: '' };
    return sp;
  }
  function drawName(sp, name, fear, col) {
    const key = name + '|' + (fear < 0 ? -1 : Math.round(fear / 5)) + col; if (sp.userData.key === key) return; sp.userData.key = key;
    const { c, tx } = sp.userData, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    g.font = 'bold 30px system-ui, sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,.8)'; g.strokeText(name, 128, 32); g.fillStyle = col; g.fillText(name, 128, 32);
    if (fear >= 0) { g.fillStyle = 'rgba(0,0,0,.7)'; g.fillRect(48, 44, 160, 12); g.fillStyle = fear > 70 ? '#ff3030' : fear > 40 ? '#ffb020' : '#40d060'; g.fillRect(50, 46, 156 * fear / 100, 8); }
    tx.needsUpdate = true;
  }
  function makeAvatar(p) {
    const g = new THREE.Group(), o = { g, team: p.tm };
    if (p.tm === 'h') {
      const col = new THREE.Color(HUE[p.ci % HUE.length]);
      const bodyMat = new THREE.MeshLambertMaterial({ color: col, transparent: true }), skinMat = new THREE.MeshLambertMaterial({ color: 0xe0b090, transparent: true });
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.75, 4, 10), bodyMat); body.position.y = 0.75; g.add(body);
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), skinMat); head.position.y = 1.5; g.add(head);
      const torch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.3, 8), new THREE.MeshLambertMaterial({ color: 0x333333 })); torch.rotation.x = Math.PI / 2; torch.position.set(0.25, 1.15, -0.25); g.add(torch);
      const beam = new THREE.Mesh(new THREE.ConeGeometry(2.4, 8, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: 0.06, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      beam.geometry.translate(0, -4, 0); beam.rotation.x = Math.PI / 2; beam.position.set(0.25, 1.15, -0.4); g.add(beam);
      o.mats = [bodyMat, skinMat]; o.beam = beam; o.body = body;
    } else {
      const pts = []; for (let i = 0; i <= 16; i++) { const t = i / 16, r = t < 0.35 ? 0.42 * Math.sqrt(1 - (1 - t / 0.35) ** 2) : 0.42 + (t - 0.35) * 0.32; pts.push(new THREE.Vector2(Math.max(0.001, r), 2.0 - t * 1.75)); }
      const mat = new THREE.MeshLambertMaterial({ color: 0xdff4ff, emissive: 0x5a6a80, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false, fog: false });
      const sheet = new THREE.Mesh(new THREE.LatheGeometry(pts, 20), mat); g.add(sheet);
      const eyeMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, fog: false });
      for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), eyeMat); e.scale.set(1, 1.5, 0.5); e.position.set(s * 0.15, 1.68, -0.38); g.add(e); }
      const mouth = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), eyeMat); mouth.scale.set(1, 1.4, 0.4); mouth.position.set(0, 1.42, -0.42); g.add(mouth);
      o.mats = [mat, eyeMat]; o.sheet = sheet;
    }
    const tag = nameSprite(); tag.position.y = 2.15; g.add(tag); o.tag = tag;
    scene.add(g); return o;
  }

  function resize() { if (!ready) return; const w = innerWidth, h = innerHeight; R.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); }

  // vẽ một khung. S: trạng thái hiển thị (snap đã nội suy), me: người chơi của mình (vị trí đã dự đoán), now: giây
  function frame(S, me, now, dt) {
    if (!ready || !S) return;
    const ghostView = me && me.tm === 'g';
    // độ sáng từng phòng
    const nR = M.ROOM_DEFS.length;
    for (let r = 0; r < nR; r++) {
      const v = S.lit[r];
      let target = v & 1 ? 0.62 : 0;
      if (v & 2 && v & 1) target = Math.random() < 0.35 ? 0.05 : 0.62 * (0.6 + Math.random() * 0.4);
      level[r] += (target - level[r]) * Math.min(1, dt * (v & 2 ? 30 : 6));
    }
    level[nR] += ((S.br ? 0.1 : 0) - level[nR]) * Math.min(1, dt * 3);
    let dirty = false;
    for (let r = 0; r <= nR; r++) if (Math.abs(level[r] - sent[r]) > 0.004) { dirty = true; sent[r] = level[r]; }
    if (dirty) {
      for (const L of litMeshes) { const a = L.attr.array, k = L.keys; for (let i = 0; i < a.length; i++) a[i] = sent[k[i]]; L.attr.needsUpdate = true; }
      const rooms = fixtures.userData.rooms;
      for (let i = 0; i < rooms.length; i++) { tmpCol.setScalar(0.12 + sent[rooms[i]] * 1.4); fixtures.setColorAt(i, tmpCol); }
      fixtures.instanceColor.needsUpdate = true;
    }
    // tầm nhìn ma: thấy rõ hơn trong bóng tối
    ambient.intensity = ghostView ? 0.65 : 0.05; ambient.color.set(ghostView ? 0x6080c0 : 0x8a9ab8);
    scene.fog.color.set(ghostView ? 0x050a18 : 0x000000); scene.fog.far = ghostView ? 26 : 24; scene.background.set(ghostView ? 0x050a18 : 0x000000);
    // cửa, đèn báo
    S.dr.forEach((v, i) => { doorObjs[i].visible = !!v; });
    S.lit.forEach((v, r) => swLeds[r].material.color.set(v & 1 ? 0x20ff40 : S.br ? 0xffa020 : 0xff2020));
    brkLed.material.color.set(S.br ? 0x20ff40 : 0xff2020);
    altarRing.material.opacity = 0.18 + S.alt[1] * 0.6 + (S.alt[0] >= 5 ? 0.15 * Math.sin(now * 4) + 0.15 : 0);
    altarRing.material.color.set(S.alt[0] >= 5 ? 0xffc040 : 0xff3020);
    // bùa
    while (talObjs.length < S.tal.length) talObjs.push(talMesh(S.tal[talObjs.length][4]));
    if (S.sp !== spotSent) {
      spotSent = S.sp;
      for (let i = 0; i < M.SPOTS.length; i++) { const on = S.sp[i] === '1'; spotMesh.setMatrixAt(i, spotMat(i, on)); tmpCol.set(SPOT_LOOK[M.SPOTS[i].kind][3]); if (on) tmpCol.multiplyScalar(0.35); spotMesh.setColorAt(i, tmpCol); }
      spotMesh.instanceMatrix.needsUpdate = true; spotMesh.instanceColor.needsUpdate = true;
    }
    S.tal.forEach((tl, i) => {
      const o = talObjs[i]; let x = tl[0], z = tl[1], y = 1.0 + Math.sin(now * 2 + i) * 0.08;
      if (tl[2] === 'carried') { const c = S.P.find(p => p.id === tl[3]); if (c) { if (me && c.id === me.id) { o.visible = false; return; } x = c.x + 0.3; z = c.z; y = 2.0; } }
      if (tl[2] === 'placed') { const k = S.tal.slice(0, i).filter(q => q[2] === 'placed').length, a = now * 0.6 + k * Math.PI * 2 / 5; x = M.ALTAR.x + Math.cos(a) * 0.9; z = M.ALTAR.z + Math.sin(a) * 0.9; y = 1.5; }
      // bùa còn giấu kín: thợ săn không thấy; ma thì cảm nhận được (hiện nhỏ, chập chờn) để biết đường canh giữ / dời đi
      const hid = tl[2] === 'ground' && tl[5];
      if (hid && !ghostView) { o.visible = false; return; }
      o.scale.setScalar(hid ? 0.55 + Math.sin(now * 5 + i) * 0.08 : 1);
      o.visible = true; o.position.set(x, hid ? 0.7 : y, z); o.rotation.y = now * 0.8 + i;
      if (o.userData.ring) o.userData.ring.rotation.z = now;
    });
    // đồ
    const live = new Set();
    for (const [id, k, x, z] of S.it) { live.add(id); let o = itemObjs.get(id); if (!o) { o = itemMesh(k); itemObjs.set(id, o); } o.position.set(x, 0.35 + Math.sin(now * 3 + id) * 0.05, z); o.rotation.y = now + id; }
    for (const [id, o] of itemObjs) if (!live.has(id)) { scene.remove(o); itemObjs.delete(id); }
    // người chơi
    const seen = new Set();
    const others = [];
    for (const p of S.P) {
      seen.add(p.id);
      let o = avatars.get(p.id); if (!o) { o = makeAvatar(p); avatars.set(p.id, o); }
      const mine = me && p.id === me.id;
      o.g.visible = !mine;
      if (mine) continue;
      o.g.position.set(p.x, 0, p.z); o.g.rotation.set(0, p.y, 0);
      if (o.team === 'h') {
        const down = p.st === 'down';
        o.g.rotation.z = 0; o.body.rotation.x = 0;
        if (down) { o.g.rotation.x = -Math.PI / 2; o.g.position.y = 0.3; } else { o.g.rotation.x = 0; o.g.position.y = (p.jy || 0) + (p.mv && !p.jy ? Math.abs(Math.sin(now * 9 + p.id)) * 0.05 : 0); }
        const ghostly = p.st === 'lost';
        for (const m of o.mats) { m.opacity = ghostly ? 0.4 : 1; m.emissive && m.emissive.set(ghostView ? (p.f > 70 ? 0x801010 : 0x402020) : ghostly ? 0x203050 : 0x000000); }
        const beamOn = p.st === 'ok' && p.fl && p.bat > 0;
        o.beam.visible = beamOn; o.beam.rotation.x = Math.PI / 2 + (p.pi || 0) * 0.5;
        if (beamOn) others.push({ p, d: me ? Math.hypot(p.x - me.x, p.z - me.z) : 0 });
        const showTag = ghostView || (me && Math.hypot(p.x - me.x, p.z - me.z) < 12);
        o.tag.visible = !!showTag;
        if (showTag) drawName(o.tag, p.n + (p.b ? ' 🤖' : ''), ghostView ? p.f : -1, HUE[p.ci % HUE.length]);
      } else {
        // ma: người thường chỉ thấy khi có ánh sáng; đồng đội ma luôn thấy mờ
        const ally = ghostView;
        let vis = p.ban > 0 ? 0 : ally ? 0.55 : p.v;
        if (!ally && p.ban <= 0 && me && p.v < 0.1) { const d = Math.hypot(p.x - me.x, p.z - me.z); if (d < 3) vis = 0.06 * (1 - d / 3) * (0.5 + 0.5 * Math.sin(now * 13)); }
        o.g.visible = vis > 0.01;
        o.mats[0].opacity = vis * 0.8; o.mats[1].opacity = Math.min(1, vis * 1.2);
        o.mats[0].color.set(p.stn > 0 ? 0xffffff : p.bm ? 0xf4f8ff : 0xdff4ff);
        o.g.position.y = 0.15 + Math.sin(now * 2.2 + p.id) * 0.12;
        o.sheet.scale.set(1, 1 + Math.sin(now * 3 + p.id) * 0.03, 1);
        o.tag.visible = ally; if (ally) drawName(o.tag, p.n + (p.b ? ' 🤖' : ''), -1, '#bfe6ff');
      }
    }
    for (const [id, o] of avatars) if (!seen.has(id)) { scene.remove(o.g); avatars.delete(id); }
    // đèn pin người khác: 2 người gần nhất đang bật
    others.sort((a, b) => a.d - b.d);
    otherLights.forEach((l, i) => {
      const q = others[i]; if (!q) { l.intensity = 0; return; }
      const p = q.p, f = GHEngine.fwd(p.y);
      const jy = p.jy || 0;
      l.position.set(p.x + f.x * 0.4, 1.3 + jy, p.z + f.z * 0.4); l.target.position.set(p.x + f.x * 6, 1.3 + jy + (p.pi || 0) * 3, p.z + f.z * 6);
      l.intensity = 70 * Math.min(1, p.bat / 15);
    });
    flashLight.intensity = Math.max(0, flashLight.intensity - dt * 900);
    // máy quay
    if (me) {
      let eye = me.tm === 'g' ? 1.75 + Math.sin(now * 2) * 0.05 : EYE;
      if (me.st === 'down') eye = 0.35;
      const bob = me.tm === 'h' && me.mv && !me.air ? Math.sin(now * 10) * 0.035 : 0;
      cam.position.set(me.x, eye + bob + (me.st === 'down' ? 0 : me.jy || 0), me.z);
      cam.rotation.set(me.st === 'down' ? -0.2 : me.pi, me.y, me.st === 'down' ? 0.5 : 0);
      if (me.shake > 0) { cam.position.x += (Math.random() - 0.5) * me.shake * 0.12; cam.position.y += (Math.random() - 0.5) * me.shake * 0.12; }
      const fl = me.tm === 'h' && me.st === 'ok' && me.fl && me.bat > 0;
      myLight.intensity = fl ? 110 * Math.min(1, 0.25 + me.bat / 20) * (me.bat < 10 && Math.random() < 0.1 ? 0.2 : 1) : 0;
      hand.visible = me.tm === 'h' && me.st !== 'down';
      hand.children[1].material.color.set(fl ? 0xfff3c0 : 0x333333);
    }
    R.render(scene, cam);
    adapt(dt);
  }
  function reset() {
    if (!ready) return;
    for (const o of avatars.values()) { scene.remove(o.g); o.tag.material.map.dispose(); o.tag.material.dispose(); } avatars.clear();
    for (const o of talObjs) scene.remove(o); talObjs = [];
    for (const o of itemObjs.values()) scene.remove(o); itemObjs.clear();
    level.fill(0); sent.fill(-1); flashLight.intensity = 0; spotSent = '';
  }
  function flashAt(x, z) { if (!ready) return; flashLight.position.set(x, 1.6, z); flashLight.intensity = 250; }

  return { init, frame, resize, reset, flashAt, get ready() { return ready; }, HUE };
})();
