// Mục Tra cứu: ngũ hành, địa chi, thiên can, tuần không, lục thân, 64 quẻ, lịch can chi.
// Mọi câu trả lời lấy thẳng từ các bảng của data.js / calendar.js / chart.js (đã có test), ở đây không có bảng riêng.
(function (root) {
  const D = root.LHData, C = root.LHCalendar, Q = root.LHChart, V = root.LHView, h = V.h;
  const hanh = i => h('span', { class: 'hanh h' + i }, D.HANH[i]);
  const amDuong = i => (i % 2 ? 'Âm' : 'Dương');
  const dong = (nhan, ...nd) => h('p', { class: 'dong-tra' }, h('span', { class: 'nhan-tra' }, nhan), h('span', null, nd));
  // Hàng nút chia đều: màn rộng xếp một hàng, điện thoại xếp hai hàng bằng nhau (không để lẻ vài nút rớt xuống dòng).
  const hangDeu = nut => h('div', { class: 'day-nut deu', style: `--n:${nut.length};--n2:${nut.length > 6 ? Math.ceil(nut.length / 2) : nut.length}` }, nut);
  const noi = (ds, f) => ds.flatMap((x, i) => (i ? [', ', f(x)] : [f(x)]));

  // Hàng nút chọn một trong nhiều; mỗi lần chọn thì vẽ lại ô kết quả bằng ve(i).
  function chonMot(ten, ve, dau = 0) {
    const kq = h('div', { class: 'kq' });
    const nut = ten.map((t, i) => h('button', { class: 'nut-chon', type: 'button', onclick: () => chon(i) }, t));
    function chon(i) { nut.forEach((b, j) => b.classList.toggle('bat', i === j)); kq.replaceChildren(...[ve(i)].flat().filter(Boolean)); }
    chon(dau);
    return [hangDeu(nut), kq];
  }
  const muc = (ten, ...nd) => h('details', { class: 'the tra' }, h('summary', null, ten), h('div', { class: 'tra-nd' }, nd));

  const veNguHanh = () => chonMot(D.HANH, a => [
    dong('Tương sinh', hanh(a), ' sinh ', hanh((a + 1) % 5), ' · ', hanh((a + 4) % 5), ' sinh ', hanh(a)),
    dong('Tương khắc', hanh(a), ' khắc ', hanh((a + 2) % 5), ' · ', hanh((a + 3) % 5), ' khắc ', hanh(a)),
    dong('Thiên can', D.CAN.filter((_, i) => D.CAN_HANH[i] === a).join(', ')),
    dong('Địa chi', D.CHI.filter((_, i) => D.CHI_HANH[i] === a).join(', ')),
    dong('Trường sinh', [0, 4, 8, 9].map(g => `${D.TRUONG_SINH[g]} ở ${D.CHI[(12 - D.truongSinh(a, 0, tuyChon().thoTruongSinh) + g) % 12]}`).join(' · ')),
    dong('Quái', D.QUAI.filter(q => q.hanh === a).map(q => q.ten).join(', ')),
  ]);

  const veDiaChi = () => chonMot(D.CHI, c => {
    const cuc = D.TAM_HOP.find(t => t.chi.includes(c)), hh = D.CHI_HANH[c];
    return [
      dong('Ngũ hành', hanh(hh), ' · ', amDuong(c)),
      dong('Nhị hợp', D.CHI[c] + ' hợp ' + D.CHI[D.LUC_HOP[c]]),
      dong('Lục xung', D.CHI[c] + ' xung ' + D.CHI[D.LUC_XUNG[c]]),
      dong('Tam hợp', cuc.chi.map(x => D.CHI[x]).join(' – ') + ' hợp thành ', hanh(cuc.hanh), ' cục'),
      dong('Được sinh bởi', noi(D.CHI.map((_, i) => i).filter(i => D.sinh(D.CHI_HANH[i], hh)), i => D.CHI[i])),
      dong('Bị khắc bởi', noi(D.CHI.map((_, i) => i).filter(i => D.khac(D.CHI_HANH[i], hh)), i => D.CHI[i])),
      dong('Giờ', gioCuaChi(c)),
      dong('Tháng', `tháng ${D.CHI[c]} bắt đầu từ tiết ${C.TIET_KHI[((c + 10) % 12) * 2]}`),
    ];
  });
  const gioCuaChi = c => { const a = (c * 2 + 23) % 24; return `${V.p2(a)}:00 – ${V.p2((a + 2) % 24)}:00`; };

  const veThienCan = () => chonMot(D.CAN, g => [
    dong('Ngũ hành', hanh(D.CAN_HANH[g]), ' · ', amDuong(g)),
    dong('Lục thú', `ngày ${D.CAN[g]} khởi ${D.LUC_THU[D.LUC_THU_KHOI[g]]} ở hào sơ:`, h('br'), [0, 1, 2, 3, 4, 5].map(i => D.LUC_THU[(D.LUC_THU_KHOI[g] + i) % 6]).join(' → ')),
    dong('Tháng Dần', `năm ${D.CAN[g]} khởi tháng ${D.CAN[((g % 5) * 2 + 2) % 10]} Dần`),
    dong('Giờ Tý', `ngày ${D.CAN[g]} khởi giờ ${D.CAN[(g % 5) * 2]} Tý`),
    dong('Nạp giáp', D.QUAI.filter(q => q.noi.can === g || q.ngoai.can === g)
      .map(q => q.ten + (q.noi.can === q.ngoai.can ? '' : q.noi.can === g ? ' (nội quái)' : ' (ngoại quái)')).join(', ') || 'không có'),
  ]);

  function veTuanKhong() {
    const kq = h('div', { class: 'kq' });
    const sel = h('select', { onchange: ve }, Array.from({ length: 60 }, (_, n) => h('option', { value: n }, D.tenCanChi(D.hoaGiap(n)))));
    function ve() {
      const r = D.tuanKhong(+sel.value);
      kq.replaceChildren(dong('Tuần', 'Giáp ' + D.CHI[r.tuan.chi]), dong('Không vong', h('b', null, r.chi.map(c => D.CHI[c]).join(', '))));
    }
    ve();
    return [h('label', { class: 'dong-chon' }, 'Ngày ', sel), kq];
  }

  const veLucThan = () => chonMot(D.HANH.map(x => 'Cung ' + x), a => D.LUC_THAN.map((lt, i) => dong(lt, hanh((a + i) % 5),
    ' — ', ['cùng hành với cung', 'cung sinh ra', 'cung khắc', 'khắc cung', 'sinh ra cung'][i])));

  function ve64Que() {
    const kq = h('div', { class: 'kq' });
    const chonQuai = () => h('select', { onchange: ve }, D.QUAI.map((q, i) => h('option', { value: i }, `${q.ten} (${q.tuong})`)));
    const ngoai = chonQuai(), noiQ = chonQuai();
    function ve() {
      const que = D.QUE.find(q => q.ngoai === +ngoai.value && q.noi === +noiQ.value);
      const q = Q.anQue({ hao: que.hao.map(b => (b ? 7 : 8)), thoiGian: { y: 2000, m: 1, d: 1, h: 12, mi: 0 } });
      kq.replaceChildren(...[
        h('p', { class: 'ten-que' }, h('b', null, que.ten), ` — cung ${D.QUAI[que.cung].ten} (`, hanh(D.QUAI[que.cung].hanh), `), ${que.loai.toLowerCase()}`,
          que.lucXung && V.chip('Lục xung', 'nhan'), que.lucHop && V.chip('Lục hợp', 'nhan')),
        dong('Thế / Ứng', `Thế hào ${que.the}, Ứng hào ${que.ung}`),
        h('div', { class: 'an-thu' }, V.bangQue(q, false)), V.ghiChuQue(q)].filter(Boolean));
      bang.querySelectorAll('button').forEach(b => b.classList.toggle('bat', b.dataset.khoa === que.khoa));
    }
    const bang = h('div', { class: 'bat-cung' }, D.QUAI.map((cung, c) => h('div', { class: 'cung' },
      h('b', null, 'Cung ' + cung.ten),
      D.QUE.filter(q => q.cung === c).map(q => h('button', {
        type: 'button', class: 'nut-que', 'data-khoa': q.khoa, title: q.ten + ' — ' + q.loai,
        onclick: () => { ngoai.value = q.ngoai; noiQ.value = q.noi; ve(); kq.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); },
      }, V.hinhQue(q.hao), h('span', null, q.thuTu ? q.ten.split(' ').slice(2).join(' ') : q.ten))))));
    ve();
    return [h('div', { class: 'dong-chon' }, h('label', null, 'Ngoại quái ', ngoai), h('label', null, 'Nội quái ', noiQ)), kq,
      h('p', { class: 'mo' }, 'Bát cung — mỗi cung xếp từ bát thuần, nhất thế… đến du hồn, quy hồn. Chạm vào quẻ để xem.'), bang];
  }

  function veLich() {
    const kq = h('div', { class: 'kq' }), opt = tuyChon(), t0 = C.bayGio(opt.tz);
    const o = h('input', { type: 'datetime-local', value: `${t0.y}-${V.p2(t0.m)}-${V.p2(t0.d)}T${V.p2(t0.h)}:${V.p2(t0.mi)}`, onchange: ve, oninput: ve });
    function ve() {
      const m = /^(\d+)-(\d+)-(\d+)T(\d+):(\d+)/.exec(o.value); if (!m) return;
      const t = { y: +m[1], m: +m[2], d: +m[3], h: +m[4], mi: +m[5] }, r = C.canChi(t, tuyChon());
      kq.replaceChildren(
        dong('Âm lịch', tenAm(C.amLich(t.y, t.m, t.d))),
        dong('Can chi', ['nam', 'thang', 'ngay', 'gio'].map((k, i) => ['năm ', 'tháng ', 'ngày ', 'giờ '][i] + D.tenCanChi(r[k])).join(' · ')),
        dong('Tuần không', r.tuanKhong.chi.map(c => D.CHI[c]).join(', ') + ` (tuần ${D.tenCanChi(r.tuanKhong.tuan)})`),
        dong('Tiết khí', `${r.tietKhi.ten} từ ${V.tenGio(r.tietKhi.batDau)}; ${r.tietKhi.ke.ten} lúc ${V.tenGio(r.tietKhi.ke.batDau)}`),
        h('p', { class: 'mo' }, `24 tiết khí năm ${t.y} (${V.tenMuiGio(tuyChon().tz)}); tiết in đậm mở đầu một tháng:`),
        h('div', { class: 'luoi-tiet' }, C.TIET_KHI.map((ten, k) => ({ ten, k, jd: C.timTietKhi(t.y, k) })).sort((a, b) => a.jd - b.jd)
          .map(x => h('span', { class: x.k % 2 ? '' : 'dam' }, x.ten + (x.k % 2 ? '' : ` (${D.CHI[(x.k / 2 + 2) % 12]})`), h('small', null, V.tenGio(C.gioTuJd(x.jd, tuyChon().tz)))))));
    }
    ve();
    return [h('label', { class: 'dong-chon' }, 'Ngày giờ ', o), kq];
  }

  const THU = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  const tenAm = a => `ngày ${a.ngay} tháng ${a.thang}${a.nhuan ? ' nhuận' : ''} năm ${D.tenCanChi(D.hoaGiap((((a.nam - 4) % 60) + 60) % 60))}`;
  const tenDuong = t => `${V.p2(t.d)}/${V.p2(t.m)}/${t.y}`;

  // Tìm ngày theo ứng kỳ: chọn một chi (tùy ý thêm can), ra các ngày, tháng, năm mang chi đó kể từ một ngày mốc — kèm ngày âm lịch.
  function veUngKy(san) {
    const kq = h('div', { class: 'kq' }), t0 = (san && san.tu) || C.bayGio(tuyChon().tz);
    let chi = san ? san.chi : C.canChi(t0, tuyChon()).ngay.chi;
    const tu = h('input', { type: 'date', value: `${t0.y}-${V.p2(t0.m)}-${V.p2(t0.d)}`, onchange: ve });
    const can = h('select', { onchange: ve }, h('option', { value: '' }, 'Can bất kỳ'), D.CAN.map((c, i) => h('option', { value: i }, c)));
    const nut = D.CHI.map((c, i) => h('button', { class: 'nut-chon', type: 'button', onclick: () => { chi = i; ve(); } }, c));
    function ve() {
      nut.forEach((b, i) => b.classList.toggle('bat', i === chi));
      const m = /^(\d+)-(\d+)-(\d+)/.exec(tu.value); if (!m) return;
      const y = +m[1], n0 = C.jdn(y, +m[2], +m[3]), g = can.value === '' ? null : +can.value, ten = (g == null ? '' : D.CAN[g] + ' ') + D.CHI[chi];
      const ds = [];
      // ngày: chi lặp lại mỗi 12 ngày; có can thì mỗi 60 ngày (can và chi phải cùng âm dương)
      if (g != null && g % 2 !== chi % 2) ds.push(h('p', { class: 'loi' }, `Không có can chi ${ten}: can dương chỉ đi với chi dương, can âm với chi âm.`));
      else {
        const ngay = [];
        for (let n = n0; ngay.length < (g == null ? 8 : 4); n++) { const so = (n + 49) % 60; if (so % 12 === chi && (g == null || so % 10 === g)) ngay.push(n); }
        ds.push(h('p', { class: 'lbl' }, `Ngày ${ten} sắp tới`), h('div', { class: 'luoi-ngay' }, ngay.map(n => {
          const t = C.ngayTuJdn(n), a = C.amLich(t.y, t.m, t.d), cc = C.canChi({ y: t.y, m: t.m, d: t.d, h: 12, mi: 0 }, tuyChon());
          return h('span', null, h('b', null, `${THU[(n + 1) % 7]} ${tenDuong(t)}`), h('small', null, `Âm lịch ${a.ngay}/${a.thang}${a.nhuan ? ' nhuận' : ''} · ngày ${D.tenCanChi(cc.ngay)} · tháng ${D.CHI[cc.thang.chi]}${n === n0 ? ' · ngày mốc' : ` · còn ${n - n0} ngày`}`));
        })));
      }
      // tháng: tháng chi ấy bắt đầu ở tiết tương ứng, kết thúc ở tiết kế (30° sau)
      const soTiet = ((chi + 10) % 12) * 2, thang = [];
      for (let nam = y - 1; thang.length < 2 && nam <= y + 2; nam++) {
        const dau = C.timTietKhi(nam, soTiet), cuoi = C.tietKhi(C.tietKhi(dau + 1).ke.batDau + 1).ke.batDau;
        if (cuoi > n0 - 0.5) thang.push({ dau, cuoi });
      }
      ds.push(h('p', { class: 'lbl' }, `Tháng ${D.CHI[chi]} sắp tới (theo tiết khí)`), h('div', { class: 'luoi-ngay' }, thang.map(x => {
        const a = C.gioTuJd(x.dau, tuyChon().tz), b = C.gioTuJd(x.cuoi, tuyChon().tz), cc = C.canChi(C.gioTuJd(x.dau + 1, tuyChon().tz), tuyChon());
        const al = t => { const r = C.amLich(t.y, t.m, t.d); return `${r.ngay}/${r.thang}${r.nhuan ? ' nhuận' : ''}`; };
        return h('span', null, h('b', null, `Tháng ${D.tenCanChi(cc.thang)}: ${V.tenGio(a)} → ${V.tenGio(b)}`),
          h('small', null, `Từ tiết ${C.TIET_KHI[soTiet]} · âm lịch ${al(a)} đến ${al(b)} năm ${D.tenCanChi(cc.nam)}${x.dau <= n0 ? ' · đang trong tháng này' : ''}`));
      })));
      // năm: tính từ Lập Xuân
      const namNay = C.canChi({ y, m: +m[2], d: +m[3], h: 12, mi: 0 }, tuyChon()).nam;
      let namTim = y - 1; while ((((namTim - 4) % 12) + 12) % 12 !== chi || C.timTietKhi(namTim + 1, 0) < n0) namTim++;
      ds.push(h('p', { class: 'lbl' }, `Năm ${D.CHI[chi]} gần nhất`), h('p', null, h('b', null, `Năm ${D.tenCanChi(D.hoaGiap((((namTim - 4) % 60) + 60) % 60))}`),
        `: từ Lập Xuân ${V.tenGio(C.gioTuJd(C.timTietKhi(namTim, 0), tuyChon().tz))} đến Lập Xuân ${V.tenGio(C.gioTuJd(C.timTietKhi(namTim + 1, 0), tuyChon().tz))}${namNay.chi === chi ? ' (đang trong năm này)' : ''}.`));
      ds.push(h('p', { class: 'mo' }, `Ngày tính theo can chi ngày lúc giữa trưa${tuyChon().doiNgay23 === false ? '' : '; với cách đổi ngày lúc 23:00, ngày ấy bắt đầu từ 23:00 hôm trước'}. Âm lịch theo lịch Việt Nam (UTC+7) chỉ để tiện tra; tháng dùng để luận là tháng tiết khí.`));
      kq.replaceChildren(...ds);
    }
    ve();
    return [hangDeu(nut), h('div', { class: 'dong-chon' }, h('label', null, 'Kể từ ngày ', tu), h('label', null, 'Can ', can)), kq];
  }

  let tuyChon = () => Q.MAC_DINH;
  // Vẽ mục tra cứu vào `khung`. layTuyChon() trả về tùy chọn theo phái đang dùng (múi giờ, đổi ngày, trường sinh của Thổ).
  // ungKy = { chi, tu } (tùy chọn): mở sẵn mục tìm ngày với chi và ngày mốc lấy từ phần luận quẻ.
  function ve(khung, layTuyChon, ungKy) {
    tuyChon = layTuyChon;
    const mucUngKy = muc('Tìm ngày theo ứng kỳ — dương lịch, âm lịch', veUngKy(ungKy));
    khung.replaceChildren(
      mucUngKy,
      muc('Ngũ hành — tương sinh, tương khắc', veNguHanh()),
      muc('Địa chi — nhị hợp, lục xung, tam hợp', veDiaChi()),
      muc('Thiên can — lục thú, khởi tháng, khởi giờ', veThienCan()),
      muc('Tuần không', veTuanKhong()),
      muc('Lục thân theo cung', veLucThan()),
      muc('64 quẻ — bát cung, nạp giáp, Thế Ứng', ve64Que()),
      muc('Lịch can chi, âm lịch và tiết khí', veLich()));
    if (ungKy) { mucUngKy.open = true; mucUngKy.scrollIntoView({ block: 'start' }); }
  }

  root.LHLookup = { ve };
})(window);
