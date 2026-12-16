// Giao diện: màn gieo xu / nhập tay, bảng quẻ, lịch sử, cài đặt. Mọi phép tính nằm ở data.js, calendar.js, chart.js.
(function () {
  const D = window.LHData, C = window.LHCalendar, Q = window.LHChart, V = window.LHView, h = V.h;
  const $ = id => document.getElementById(id);
  const S = window.LHStore.doc(), P = S.phien, luu = () => window.LHStore.ghi(S);
  const TEN_HAO = ['Hào sơ', 'Hào 2', 'Hào 3', 'Hào 4', 'Hào 5', 'Hào thượng'];
  const TEN_GIA_TRI = { 6: 'Lão âm', 7: 'Thiếu dương', 8: 'Thiếu âm', 9: 'Lão dương' };
  const tuyChon = () => ({ tz: S.caiDat.tz, doiNgay23: S.caiDat.doiNgay23, thoTruongSinh: S.caiDat.thoTruongSinh, amDongKhi: S.caiDat.amDong === 'v' ? ['Vượng'] : ['Vượng', 'Tướng'] });
  const tong = xu => xu[0] + xu[1] + xu[2];

  // ── tab ──
  const TAB = { gieo: 'pGieo', que: 'pQue', su: 'pSu', tra: 'pTra' };
  let traDaVe = false;
  function moTab(tab) {
    P.tab = TAB[tab] ? tab : 'gieo'; luu();
    for (const k in TAB) $(TAB[k]).hidden = k !== P.tab;
    for (const b of $('tabs').children) b.classList.toggle('bat', b.dataset.tab === P.tab);
    if (P.tab === 'que') veQue();
    if (P.tab === 'su') veLichSu();
    if (P.tab === 'tra' && !traDaVe) { window.LHLookup.ve($('pTra'), tuyChon); traDaVe = true; }
    window.scrollTo(0, 0);
  }
  $('tabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) moTab(b.dataset.tab); });

  // ── màn gieo ──
  const gioHienTai = () => { const t = C.bayGio(S.caiDat.tz); return `${t.y}-${V.p2(t.m)}-${V.p2(t.d)}T${V.p2(t.h)}:${V.p2(t.mi)}`; };
  function seg(id, khoa, sau) {
    const ve = () => { for (const b of $(id).children) b.classList.toggle('bat', b.dataset.v === P[khoa]); sau(); };
    $(id).addEventListener('click', e => { const b = e.target.closest('button'); if (b) { P[khoa] = b.dataset.v; luu(); ve(); } });
    ve();
  }
  const baoLoi = chu => { $('loiGieo').textContent = chu; $('loiGieo').hidden = !chu; };
  $('iHoi').value = P.cauHoi;
  $('iHoi').addEventListener('input', () => { P.cauHoi = $('iHoi').value; luu(); });
  $('iGio').addEventListener('change', () => { P.gio = $('iGio').value; luu(); });
  seg('sLuc', 'luc', () => { $('iGio').hidden = P.luc !== 'chon'; if (P.luc === 'chon' && !P.gio) P.gio = gioHienTai(); $('iGio').value = P.gio; });
  seg('sCheDo', 'cheDo', () => { $('kXu').hidden = P.cheDo !== 'xu'; $('kTay').hidden = P.cheDo !== 'tay'; $('kDan').hidden = P.cheDo !== 'dan'; baoLoi(''); });

  // ba đồng xu: mặt ngửa có chữ, mặt sấp trơn
  const xuEl = [0, 1, 2].map(() => {
    const trong = h('div', { class: 'xu-trong' }, h('div', { class: 'mat ngua' }, ['景', '興', '通', '寶'].map(c => h('span', null, c))), h('div', { class: 'mat sap' }));
    const nhan = h('small', null, ' ');
    $('baXu').append(h('div', { class: 'xu' }, trong, nhan));
    return { trong, nhan, goc: 0 };
  });
  let dangQuay = false;
  function datXu(xu) { xuEl.forEach((e, i) => { e.nhan.textContent = xu ? (xu[i] === 3 ? 'Ngửa · 3' : 'Sấp · 2') : ' '; }); }
  function veXu() {
    const n = P.xu.length;
    $('chong').replaceChildren(...[5, 4, 3, 2, 1, 0].map(i => {
      const xu = P.xu[i], v = xu && tong(xu);
      return h('div', { class: 'dong-hao' + (i === n ? ' ke' : '') + (i === n - 1 ? ' moi' : '') },
        h('span', { class: 'ten' }, TEN_HAO[i]),
        xu ? V.vach(v % 2 === 1, v === 6 || v === 9) : h('span', { class: 'vach cho' }),
        h('span', { class: 'gt' }, xu ? `${TEN_GIA_TRI[v]} · ${v}` : ''));
    }));
    $('bGieo').textContent = n < 6 ? 'Gieo ' + TEN_HAO[n].toLowerCase() : 'An quẻ';
    $('bGieoLai').hidden = !n;
  }
  $('bGieo').addEventListener('click', () => {
    if (dangQuay) return;
    if (P.xu.length >= 6) return anQue(P.xu.map(tong));
    const g = Q.gieoXu(); dangQuay = true; datXu(null);
    xuEl.forEach((e, i) => {
      // quay thêm vài vòng rồi dừng ở mặt ngửa (bội số 360°) hoặc mặt sấp (lệch 180°)
      e.goc = Math.ceil(e.goc / 360) * 360 + 1080 + 360 * i + (g.xu[i] === 3 ? 0 : 180);
      e.trong.style.transform = `rotateX(${e.goc}deg)`;
      e.trong.parentNode.classList.remove('nay'); void e.trong.offsetWidth; e.trong.parentNode.classList.add('nay');
    });
    setTimeout(() => { dangQuay = false; P.xu.push(g.xu); luu(); datXu(g.xu); veXu(); }, 1150);
  });
  $('bGieoLai').addEventListener('click', () => { if (dangQuay) return; P.xu = []; luu(); datXu(null); veXu(); });

  // nhập tay: sáu dòng, hào thượng ở trên
  function veTay() {
    $('nhapTay').replaceChildren(...[5, 4, 3, 2, 1, 0].map(i => h('div', { class: 'dong-tay' },
      h('span', { class: 'ten' }, TEN_HAO[i]),
      [6, 7, 8, 9].map(v => h('button', {
        type: 'button', class: 'nut-hao' + (P.tay[i] === v ? ' bat' : ''), title: `${TEN_GIA_TRI[v]} (${v})`,
        onclick: () => { P.tay[i] = v; luu(); veTay(); },
      }, V.vach(v % 2 === 1, v === 6 || v === 9), h('small', null, TEN_GIA_TRI[v]))))));
    $('bAnTay').disabled = P.tay.some(v => !v);
  }
  $('bAnTay').addEventListener('click', () => anQue(P.tay.slice()));
  $('bXoaTay').addEventListener('click', () => { P.tay = [null, null, null, null, null, null]; luu(); veTay(); });

  // dán kết quả gieo sẵn: đọc thử ngay khi gõ để người dùng thấy ứng dụng hiểu thành quẻ nào
  function veDan() {
    const o = $('xemDan'); let kq = null, loi = '';
    if (P.dan.trim()) { try { kq = Q.docKetQua(P.dan); } catch (e) { loi = e.message; } }
    $('bAnDan').disabled = !kq; o.hidden = !kq && !loi; o.classList.toggle('loi', !!loi);
    if (loi) return o.replaceChildren(loi);
    if (!kq) return;
    const chu = D.timQue(kq.hao.map(v => v % 2)), dong = kq.hao.map((v, i) => (v === 6 || v === 9 ? i + 1 : 0)).filter(Boolean);
    const bien = dong.length && D.timQue(kq.hao.map(v => (v === 6 ? 1 : v === 9 ? 0 : v % 2)));
    o.replaceChildren(
      h('div', { class: 'chong nho' }, [5, 4, 3, 2, 1, 0].map(i => { const v = kq.hao[i]; return h('div', { class: 'dong-hao' }, h('span', { class: 'ten' }, TEN_HAO[i]), V.vach(v % 2 === 1, v === 6 || v === 9), h('span', { class: 'gt' }, `${TEN_GIA_TRI[v]} · ${v}`)); })),
      h('p', null, 'Đọc được: ', h('b', null, chu.ten), bien ? [' → ', h('b', null, bien.ten), ` (động hào ${dong.join(', ')})`] : ' (quẻ tĩnh)'),
      kq.thoiGian && h('p', { class: 'mo' }, `Dùng ngày giờ gieo ghi trong dữ liệu: ${V.tenGio(kq.thoiGian)}${kq.tz == null ? '' : ' · ' + V.tenMuiGio(kq.tz)}.`),
      kq.cauHoi && h('p', { class: 'mo' }, 'Câu hỏi trong dữ liệu: ' + kq.cauHoi));
  }
  $('iDan').value = P.dan;
  $('iDan').addEventListener('input', () => { P.dan = $('iDan').value; luu(); veDan(); });
  $('bXoaDan').addEventListener('click', () => { P.dan = $('iDan').value = ''; luu(); veDan(); });
  $('bAnDan').addEventListener('click', () => { const kq = Q.docKetQua(P.dan); anQue(kq.hao, kq); });

  // An quẻ từ 6 hào vừa gieo / vừa nhập / vừa dán: lưu vào lịch sử rồi mở bảng quẻ.
  // san: phần có sẵn trong dữ liệu dán vào (ngày giờ gieo, múi giờ, câu hỏi) — được ưu tiên hơn ô chọn trên màn hình.
  function anQue(hao, san = {}) {
    let thoiGian = C.bayGio(S.caiDat.tz);
    if (san.thoiGian) thoiGian = san.thoiGian;
    else if (P.luc === 'chon') {
      const m = /^(\d{4})-(\d\d)-(\d\d)T(\d\d):(\d\d)/.exec($('iGio').value);
      if (!m || +m[1] < 1900 || +m[1] > 2100) return baoLoi('Hãy chọn ngày giờ gieo trong khoảng năm 1900–2100.');
      thoiGian = { y: +m[1], m: +m[2], d: +m[3], h: +m[4], mi: +m[5] };
    }
    const tc = tuyChon(); if (san.thoiGian && san.tz != null) tc.tz = san.tz;
    const ban = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), cauHoi: P.cauHoi.trim() || san.cauHoi || '', thoiGian, hao, tuyChon: tc, ghiChu: '', namSinh: S.caiDat.namSinh || undefined };
    S.lichSu.unshift(ban);
    Object.assign(P, { dangXem: ban.id, cauHoi: '', xu: [], tay: [null, null, null, null, null, null], dan: '' });
    $('iHoi').value = $('iDan').value = ''; baoLoi(''); datXu(null); veXu(); veTay(); veDan();
    moTab('que');
  }

  // ── bảng quẻ ──
  const trong = (chu, nut) => h('div', { class: 'the trong' }, h('p', null, chu), nut);
  const nutGieo = () => h('button', { class: 'btn chinh', onclick: () => moTab('gieo') }, 'Gieo quẻ mới');
  function veQue() {
    const ban = S.lichSu.find(x => x.id === P.dangXem), khung = $('pQue');
    if (!ban) return khung.replaceChildren(trong('Chưa mở quẻ nào. Gieo một quẻ hoặc chọn trong lịch sử.', nutGieo()));
    const q = Q.anQue(ban), o = q.tuyChon, L = window.LHInterpret;
    if (ban.loaiViec && L.LOAI_VIEC.some(v => v.ma === ban.loaiViec)) q.luanGiai = L.luan(q, ban.loaiViec, { namSinh: ban.namSinh });
    const chonViec = h('select', { 'aria-label': 'Loại việc', onchange: () => { ban.loaiViec = chonViec.value || undefined; luu(); veQue(); } },
      h('option', { value: '' }, '— Chọn loại việc để luận —'), L.LOAI_VIEC.map(v => h('option', { value: v.ma }, v.ten)));
    chonViec.value = q.luanGiai ? ban.loaiViec : '';
    // năm sinh người hỏi (tùy chọn) để xét bản mệnh; nhớ lại năm vừa nhập cho quẻ gieo sau
    const namSinh = h('input', { type: 'number', class: 'o-nam', inputmode: 'numeric', min: 1900, max: 2100, step: 1, placeholder: 'Ví dụ: 1990', 'aria-label': 'Năm sinh âm lịch của người hỏi',
      onchange: () => {
        const v = Math.round(+namSinh.value);
        if (namSinh.value.trim() && v >= 1900 && v <= 2100) ban.namSinh = S.caiDat.namSinh = v; else { delete ban.namSinh; delete S.caiDat.namSinh; }
        luu(); veQue();
      } });
    if (ban.namSinh) namSinh.value = ban.namSinh;
    const tuoi = ban.namSinh ? `Tuổi ${D.CAN[(ban.namSinh + 6) % 10]} ${D.CHI[(ban.namSinh + 8) % 12]}.` : 'Bỏ trống nếu không cần xét bản mệnh.';
    const ghiChu = h('textarea', { rows: 3, maxlength: 2000, placeholder: 'Sau này việc diễn ra thế nào? Ghi lại để chiêm nghiệm.', oninput: () => { ban.ghiChu = ghiChu.value; luu(); } });
    ghiChu.value = ban.ghiChu || '';
    const hien = h('input', { type: 'checkbox', checked: S.caiDat.anTrangThai ? null : true, onchange: () => { S.caiDat.anTrangThai = !hien.checked; luu(); veQue(); } });
    let choXoa = false;
    const nutXoa = h('button', { class: 'btn nguy', onclick: () => {
      if (!choXoa) { choXoa = true; nutXoa.textContent = 'Bấm lần nữa để xóa'; return; }
      S.lichSu = S.lichSu.filter(x => x !== ban); P.dangXem = null; luu(); moTab('su');
    } }, 'Xóa quẻ này');
    khung.replaceChildren(...[
      V.dauQue(q),
      h('label', { class: 'bat-tat' }, hien, ' Hiện trạng thái hào (vượng suy, không vong, nguyệt phá…)'),
      V.bangQue(q, !S.caiDat.anTrangThai),
      h('p', { class: 'mo chu-giai' }, 'Vạch đỏ là hào động (lão dương, lão âm) · chữ nghiêng "Phục" là phục thần nằm dưới hào đó.'),
      V.ghiChuQue(q),
      h('div', { class: 'the luan' }, h('label', { class: 'lbl' }, 'Luận quẻ — việc hỏi thuộc loại nào?'), chonViec,
        h('label', { class: 'lbl' }, 'Năm sinh âm lịch của người hỏi (tùy chọn)'), namSinh,
        h('p', { class: 'mo' }, tuoi + ' Sinh trước Tết thì nhập năm trước. Chỉ dùng địa chi của tuổi để xét bản mệnh' + (ban.namSinh && !q.luanGiai ? '; chọn loại việc ở trên để xem.' : '.')),
        q.luanGiai && V.luanQue(q)),
      h('div', { class: 'the' }, h('label', { class: 'lbl' }, 'Ghi chú kết quả thực tế'), ghiChu),
      h('p', { class: 'mo' }, `Cách tính: đổi ngày lúc ${o.doiNgay23 ? '23:00' : '00:00'} · Thổ trường sinh ở ${o.thoTruongSinh === 'dan' ? 'Dần' : 'Thân'} · ám động khi ${o.amDongKhi.join(' hoặc ')}.`),
      h('div', { class: 'hang-nut' }, nutGieo(), h('button', { class: 'btn', onclick: () => { ban.sao = !ban.sao; luu(); veQue(); } }, ban.sao ? '★ Bỏ đánh dấu sao' : '☆ Đánh dấu sao'), nutXoa)].filter(Boolean));
  }

  // ── lịch sử: mở quẻ, đánh dấu sao, xóa từng quẻ, xóa toàn bộ ──
  // Nút xóa nào cũng phải bấm hai lần: lần đầu chỉ đổi chữ trên nút để hỏi lại.
  function nutHaiLan(lop, chu, chuHoi, lam) {
    let cho = false;
    const b = h('button', { class: lop, type: 'button', onclick: () => { if (cho) return lam(); cho = true; b.textContent = chuHoi; b.classList.add('dang-hoi'); } }, chu);
    return b;
  }
  function veLichSu() {
    const khung = $('pSu');
    if (!S.lichSu.length) return khung.replaceChildren(trong('Chưa có quẻ nào được lưu. Mỗi quẻ gieo xong sẽ tự lưu trên máy này.', nutGieo()));
    const xoa = giu => { S.lichSu = S.lichSu.filter(giu); if (!S.lichSu.some(x => x.id === P.dangXem)) P.dangXem = null; luu(); veLichSu(); };
    const soSao = S.lichSu.filter(x => x.sao).length, chiSao = P.chiSao && soSao > 0;
    const loc = h('input', { type: 'checkbox', checked: chiSao ? true : null, onchange: () => { P.chiSao = loc.checked; luu(); veLichSu(); } });
    khung.replaceChildren(
      h('div', { class: 'dau-su' },
        h('p', { class: 'mo' }, `${S.lichSu.length} quẻ lưu trên máy này${soSao ? `, ${soSao} quẻ đánh dấu sao` : ''}.`),
        soSao > 0 && h('label', { class: 'bat-tat' }, loc, ' Chỉ hiện quẻ có sao'),
        h('div', { class: 'hang-nut' },
          soSao > 0 && soSao < S.lichSu.length && nutHaiLan('btn nguy nho', 'Xóa quẻ không có sao', `Bấm lần nữa để xóa ${S.lichSu.length - soSao} quẻ không có sao`, () => xoa(x => x.sao)),
          nutHaiLan('btn nguy nho', 'Xóa toàn bộ', `Bấm lần nữa để xóa cả ${S.lichSu.length} quẻ${soSao ? ', kể cả quẻ có sao' : ''}`, () => xoa(() => false)))),
      ...S.lichSu.filter(x => !chiSao || x.sao).map(ban => {
        const chu = D.timQue(ban.hao.map(v => v % 2)), coDong = ban.hao.some(v => v === 6 || v === 9);
        const bien = coDong && D.timQue(ban.hao.map(v => (v === 6 ? 1 : v === 9 ? 0 : v % 2)));
        return h('div', { class: 'the muc-su' + (ban.sao ? ' co-sao' : '') },
          h('button', { class: 'mo-que', type: 'button', onclick: () => { P.dangXem = ban.id; moTab('que'); } },
            V.hinhQue(chu.hao),
            h('span', { class: 'nd' },
              h('b', null, ban.cauHoi || '(không ghi câu hỏi)'),
              h('span', null, chu.ten + (bien ? ' → ' + bien.ten : '')),
              h('small', null, V.tenGioDay(ban.thoiGian)),
              ban.ghiChu && h('small', { class: 'gc' }, 'Ghi chú: ' + ban.ghiChu))),
          h('div', { class: 'nut-su' },
            h('button', { class: 'nut-sao', type: 'button', title: ban.sao ? 'Bỏ đánh dấu sao' : 'Đánh dấu sao', 'aria-label': ban.sao ? 'Bỏ đánh dấu sao' : 'Đánh dấu sao', 'aria-pressed': ban.sao ? 'true' : 'false',
              onclick: () => { ban.sao = !ban.sao; luu(); veLichSu(); } }, ban.sao ? '★' : '☆'),
            nutHaiLan('nut-xoa', 'Xóa', 'Xóa?', () => xoa(x => x !== ban))));
      }));
  }

  // ── cài đặt ──
  for (let g = -12; g <= 14; g++) $('cdTz').append(h('option', { value: g * 60 }, V.tenMuiGio(g * 60) + (g === 7 ? ' — Việt Nam' : '')));
  $('bCaiDat').addEventListener('click', () => {
    $('cdNgay').value = S.caiDat.doiNgay23 ? '1' : '0'; $('cdTho').value = S.caiDat.thoTruongSinh; $('cdAmDong').value = S.caiDat.amDong; $('cdTz').value = S.caiDat.tz;
    $('dCaiDat').showModal();
  });
  $('dCaiDat').addEventListener('change', () => {
    Object.assign(S.caiDat, { doiNgay23: $('cdNgay').value === '1', thoTruongSinh: $('cdTho').value, amDong: $('cdAmDong').value, tz: +$('cdTz').value });
    const ban = S.lichSu.find(x => x.id === P.dangXem);
    if (ban) ban.tuyChon = Object.assign(tuyChon(), { tz: ban.tuyChon.tz });   // giờ gieo đã ghi theo múi giờ cũ nên giữ nguyên
    luu(); traDaVe = false; moTab(P.tab);
  });
  $('cdDong').addEventListener('click', () => $('dCaiDat').close());

  veXu(); veTay(); veDan(); moTab(P.tab);
})();
