// Phần vẽ dùng chung: tạo phần tử, vạch hào, phần đầu quẻ và bảng quẻ. Chỉ hiển thị object của chart.js, không tính toán gì thêm.
(function (root) {
  const D = root.LHData, C = root.LHCalendar;

  // h('div', {class, onclick, …}, con…) — tạo phần tử DOM; chữ luôn đi qua textContent nên không sợ chèn mã.
  function h(tag, attrs, ...con) {
    const e = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') e.className = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? '' : v);
    }
    for (const c of con.flat(Infinity)) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
    return e;
  }

  const p2 = n => String(n).padStart(2, '0');
  const THU = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const tenGio = t => `${p2(t.d)}/${p2(t.m)}/${t.y} ${p2(t.h)}:${p2(t.mi)}`;
  const tenGioDay = t => THU[(C.jdn(t.y, t.m, t.d) + 1) % 7] + ', ' + tenGio(t);
  const tenMuiGio = tz => 'UTC' + (tz < 0 ? '−' : '+') + (Math.abs(tz) / 60 | 0) + (tz % 60 ? ':' + p2(Math.abs(tz) % 60) : '');

  // Vạch hào: dương liền, âm đứt. dong = hào động (tô đỏ).
  const vach = (duong, dong) => h('span', { class: 'vach' + (duong ? '' : ' am') + (dong ? ' dong' : '') }, h('i'), !duong && h('i'));
  // Sáu vạch của một quẻ xếp hào thượng ở trên. hao: mảng 6 phần tử từ hào sơ, 1 = dương.
  const hinhQue = hao => h('span', { class: 'hinh-que' }, hao.map(b => vach(!!b)).reverse());

  const chip = (chu, loai, goiY) => h('span', { class: 'chip' + (loai ? ' ' + loai : ''), title: goiY }, chu);
  const canChiHanh = x => [x.ten, ' ', h('span', { class: 'hanh h' + x.hanh }, D.HANH[x.hanh])];

  // Nhãn trạng thái của một hào (theo nguyệt kiến, nhật thần, tuần không, và hào biến nếu có).
  function nhanTrangThai(x) {
    const t = x.trangThai, k = [];
    k.push(chip(t.vuongSuy, { 'Vượng': 'tot', 'Tướng': 'tot', 'Tù': 'xau', 'Tử': 'xau' }[t.vuongSuy], 'Vượng suy theo nguyệt kiến'));
    if (t.lamNguyet) k.push(chip('Lâm nguyệt', 'tot', 'Hào trùng với nguyệt kiến'));
    if (t.nguyetPha) k.push(chip('Nguyệt phá', 'xau', 'Hào bị nguyệt kiến xung'));
    if (t.nguyetHop) k.push(chip('Nguyệt hợp', '', 'Hào lục hợp với nguyệt kiến'));
    if (t.lamNhat) k.push(chip('Lâm nhật', 'tot', 'Hào trùng với nhật thần'));
    else if (t.nhat === 'sinh') k.push(chip('Nhật sinh', 'tot', 'Nhật thần sinh hào'));
    else if (t.nhat === 'khac') k.push(chip('Nhật khắc', 'xau', 'Nhật thần khắc hào'));
    else if (t.nhat === 'dong' && !t.nhatXung) k.push(chip('Nhật phù', 'tot', 'Nhật thần cùng hành với hào'));
    if (t.nhatHop) k.push(chip('Nhật hợp', '', 'Hào lục hợp với nhật thần'));
    if (x.amDong) k.push(chip('Ám động', 'nhan', 'Hào tĩnh vượng tướng bị nhật thần xung'));
    if (x.nhatPha) k.push(chip('Nhật phá', 'xau', 'Hào tĩnh hưu tù bị nhật thần xung'));
    if (x.dong && t.nhatXung) k.push(chip('Nhật xung', '', 'Hào động bị nhật thần xung'));
    if (t.tuanKhong) k.push(chip('Tuần không', 'nhan', 'Hào rơi vào không vong'));
    if (!t.lamNhat && ['Trường Sinh', 'Mộ', 'Tuyệt'].includes(t.tenTruongSinh)) k.push(chip(t.tenTruongSinh + ' tại nhật', t.tenTruongSinh === 'Trường Sinh' ? 'tot' : 'xau', 'Vòng trường sinh của hành hào tại chi ngày'));
    if (x.nhapMo.dong.length) k.push(chip('Mộ ở hào ' + x.nhapMo.dong.join(', '), 'xau', 'Nhập mộ ở hào động'));
    const b = x.bien;
    if (b) {
      if (b.hoaTien) k.push(chip('Hóa tiến', 'tot', 'Biến sang chi cùng hành đứng sau'));
      if (b.hoaThoai) k.push(chip('Hóa thoái', 'xau', 'Biến lùi về chi cùng hành đứng trước'));
      if (b.hoiDauSinh) k.push(chip('Hồi đầu sinh', 'tot', 'Hào biến sinh lại hào động'));
      if (b.hoiDauKhac) k.push(chip('Hồi đầu khắc', 'xau', 'Hào biến khắc lại hào động'));
      if (b.trangThai.tuanKhong) k.push(chip('Hóa không', 'nhan', 'Hào biến rơi vào không vong'));
      if (b.trangThai.nguyetPha) k.push(chip('Hóa phá', 'xau', 'Hào biến bị nguyệt kiến xung'));
      if (b.hoaMo) k.push(chip('Hóa mộ', 'xau', 'Biến vào chi mộ của hành mình'));
      if (b.hoaTuyet) k.push(chip('Hóa tuyệt', 'xau', 'Biến vào chi tuyệt của hành mình'));
      if (b.hoaHop) k.push(chip('Hóa hợp', '', 'Hào biến lục hợp với hào động'));
      if (b.phanNgam) k.push(chip('Phản ngâm', 'xau', 'Biến sang chi xung với mình'));
      if (b.phucNgam) k.push(chip('Phục ngâm', 'nhan', 'Động mà chi không đổi'));
    }
    return k;
  }

  const moTaQue = q => [h('b', null, q.ten), ` — cung ${q.tenCung} (${D.HANH[q.hanhCung]}), ${q.loai.toLowerCase()}`,
    q.lucXung && chip('Lục xung', 'nhan'), q.lucHop && chip('Lục hợp', 'nhan')];

  // Phần đầu: câu hỏi, ngày giờ, tứ trụ can chi, tiết khí, tuần không, tên quẻ và cung.
  function dauQue(q) {
    const cc = q.canChi, tk = cc.tietKhi;
    const tru = (nhan, x) => h('div', { class: 'tru' }, h('small', null, nhan), h('b', null, D.CAN[x.can]), h('b', null, D.CHI[x.chi]));
    return h('div', { class: 'the dau-que' },
      q.cauHoi && h('p', { class: 'cau-hoi' }, q.cauHoi),
      h('p', { class: 'mo' }, tenGioDay(q.thoiGian) + ' · ' + tenMuiGio(q.tuyChon.tz)),
      h('div', { class: 'tu-tru' }, tru('Năm', cc.nam), tru('Tháng', cc.thang), tru('Ngày', cc.ngay), tru('Giờ', cc.gio)),
      h('p', null, 'Nguyệt kiến ', h('b', null, canChiHanh({ ten: D.CHI[cc.thang.chi], hanh: D.CHI_HANH[cc.thang.chi] })),
        ' · Nhật thần ', h('b', null, canChiHanh({ ten: D.CHI[cc.ngay.chi], hanh: D.CHI_HANH[cc.ngay.chi] }))),
      h('p', null, 'Tuần không ', h('b', null, cc.tuanKhong.chi.map(c => D.CHI[c]).join(', ')), ` (tuần ${cc.tuanKhong.tuan.ten})`),
      h('p', { class: 'mo' }, `Tiết ${tk.ten} từ ${tenGio(tk.batDau)}; ${tk.ke.ten} lúc ${tenGio(tk.ke.batDau)}`),
      h('p', { class: 'ten-que' }, 'Quẻ chủ: ', moTaQue(q.queChu)),
      q.queBien ? h('p', { class: 'ten-que' }, 'Quẻ biến: ', moTaQue(q.queBien),
        (q.phanNgam.noi || q.phanNgam.ngoai) && chip(`Phản ngâm ${[q.phanNgam.noi && 'nội', q.phanNgam.ngoai && 'ngoại'].filter(Boolean).join(', ')} quái`, 'nhan'),
        (q.phucNgam.noi || q.phucNgam.ngoai) && chip(`Phục ngâm ${[q.phucNgam.noi && 'nội', q.phucNgam.ngoai && 'ngoại'].filter(Boolean).join(', ')} quái`, 'nhan'))
        : h('p', { class: 'mo' }, 'Quẻ tĩnh, không có hào động.'));
  }

  // Bảng quẻ theo bố cục truyền thống, hào thượng ở trên.
  // Mỗi dòng: lục thú | lục thân, can chi, ngũ hành (kèm phục thần) | vạch hào (hào động tô đỏ) | Thế/Ứng | hào biến.
  function bangQue(q, hienTrangThai) {
    // nếu quẻ đã được luận thì gắn nhãn Dụng / Nguyên / Kỵ / Cừu thần vào từng hào
    const lg = q.luanGiai, vai = {};
    if (lg) {
      for (const [g, ten] of [[lg.cuuThan, 'Cừu'], [lg.kyThan, 'Kỵ'], [lg.nguyenThan, 'Nguyên']]) for (const v of g.hao) vai[v] = ten;
      if (lg.dungThan.hao) vai[lg.dungThan.hao] = 'Dụng';
    }
    const nhanVai = x => vai[x.viTri] && h('span', { class: 'vai v-' + vai[x.viTri], title: vai[x.viTri] + ' thần' }, vai[x.viTri]);
    const dong = x => h('div', { class: 'hao' + (x.the ? ' la-the' : '') + (x.dong ? ' la-dong' : '') },
      h('div', { class: 'o-thu' }, x.tenLucThu),
      h('div', { class: 'o-chu' },
        h('b', null, x.tenLucThan, nhanVai(x)), h('span', null, canChiHanh(x)),
        x.phucThan && h('em', { class: 'phuc', title: 'Phục thần nằm dưới hào này' }, lg && lg.dungThan.phucDuoiHao === x.viTri && h('span', { class: 'vai v-Dụng' }, 'Dụng'), 'Phục: ', x.phucThan.tenLucThan, ' ', canChiHanh(x.phucThan), x.phucThan.trangThai.tuanKhong && ' (không)')),
      h('div', { class: 'o-vach' }, vach(x.duong, x.dong)),
      h('div', { class: 'o-dau' },
        x.the && h('span', { class: 'dau the-ung', title: 'Hào Thế' }, 'Thế'), x.ung && h('span', { class: 'dau the-ung ung', title: 'Hào Ứng' }, 'Ứng')),
      x.bien ? [h('div', { class: 'o-vach bien' }, vach(x.bien.duong)), h('div', { class: 'o-chu bien' }, h('b', null, x.bien.tenLucThan), h('span', null, canChiHanh(x.bien)))]
        : q.queBien && [h('div', { class: 'o-vach bien mo-vach' }, vach(q.queBien.hao[x.viTri - 1].duong)), h('div', { class: 'o-chu bien' })],
      hienTrangThai && h('div', { class: 'o-tt' }, h('span', { class: 'thu-nho' }, x.tenLucThu), nhanTrangThai(x)));
    return h('div', { class: 'the bang-que' + (q.queBien ? '' : ' khong-bien') },
      h('div', { class: 'hao tieu-de' },
        h('div', { class: 'o-thu' }, 'Lục thú'), h('div', { class: 'o-chu' }, q.queChu.ten), h('div', { class: 'o-vach' }), h('div', { class: 'o-dau' }),
        q.queBien && [h('div', { class: 'o-vach bien' }), h('div', { class: 'o-chu bien' }, q.queBien.ten)]),
      q.hao.slice().reverse().map(dong));
  }

  // Tam hợp cục và lục thân vắng mặt.
  function ghiChuQue(q) {
    const NGUON = { dong: n => `hào ${n.hao} động`, bien: n => `hào ${n.hao} biến`, tinh: n => `hào ${n.hao} tĩnh`, nhat: () => 'nhật thần', nguyet: () => 'nguyệt kiến' };
    const dongs = q.tamHop.map(t => h('p', null, h('b', null, 'Tam hợp ' + t.ten + ': '),
      t.thanhPhan.map(x => `${D.CHI[x.chi]} (${x.nguon.map(n => NGUON[n.loai](n)).join(', ')})`).join(' – '),
      t.coHaoTinh ? ' — còn chờ hào tĩnh.' : '.'));
    if (q.lucThanThieu.length) dongs.push(h('p', null, 'Quẻ thiếu ', h('b', null, q.lucThanThieu.map(i => D.LUC_THAN[i]).join(', ')), ', lấy phục thần từ quẻ Thuần ' + q.queChu.tenCung + '.'));
    return dongs.length ? h('div', { class: 'the ghi-chu-que' }, dongs) : null;
  }

  // Phần luận quẻ: kết luận, Dụng / Nguyên / Kỵ / Cừu thần, lời luận, ứng kỳ, lực sáu hào. lg = q.luanGiai (object của LHInterpret.luan).
  function luanQue(q) {
    const lg = q.luanGiai, dau = d => (d > 0 ? '+' + d : d < 0 ? '−' + -d : '0');
    const than = (nhan, lop, g) => h('div', { class: 'than' }, h('span', { class: 'vai v-' + lop }, nhan), h('b', null, g.tenLucThan), ' ',
      h('span', { class: 'hanh h' + g.hanh }, D.HANH[g.hanh]), h('small', null, g.hao.length ? ` hào ${g.hao.join(', ')}${g.dong.length ? ' · động' : ''} · lực ${g.muc}` : ' không hiện'));
    const d = lg.dungThan;
    return [
      h('p', { class: 'ket-luan ' + lg.ketLuan.loai }, 'Nhận định: ', h('b', null, lg.thoNguyen ? lg.thoNguyen.ten : lg.ketLuan.ten)),
      h('div', { class: 'bon-than' },
        h('div', { class: 'than' }, h('span', { class: 'vai v-Dụng' }, 'Dụng'), h('b', null, d.kieu === 'the' ? 'Hào Thế' : d.kieu === 'ung' ? 'Hào Ứng' : d.tenLucThan), ' ',
          h('span', { class: 'hanh h' + d.hanh }, D.HANH[d.hanh]), h('small', null, ` ${d.ten} · ${d.hao ? 'hào ' + d.hao : 'phục dưới hào ' + d.phucDuoiHao}${d.dong ? ' · động' : ''} · lực ${d.muc}`)),
        than('Nguyên', 'Nguyên', lg.nguyenThan), than('Kỵ', 'Kỵ', lg.kyThan), than('Cừu', 'Cừu', lg.cuuThan)),
      h('ul', { class: 'loi-luan' }, lg.loi.map(l => h('li', { class: l.loai }, l.chu))),
      lg.thoNguyen && [
        h('p', { class: 'lbl' }, 'Thọ nguyên'),
        h('ul', { class: 'loi-luan' }, lg.thoNguyen.loi.map(l => h('li', { class: l.loai }, l.chu))),
        h('p', { class: 'mo' }, 'Chỉ luận gốc thọ vững hay yếu và lúc nên giữ gìn; ứng dụng không đoán số tuổi hay năm mất, và không thay cho việc khám sức khỏe.')],
      h('p', { class: 'lbl' }, 'Sinh khắc giữa các hào'),
      h('ul', { class: 'loi-luan' }, lg.sinhKhac.map(l => h('li', { class: l.loai }, l.chu))),
      h('p', { class: 'lbl' }, 'Thế và Ứng'),
      h('ul', { class: 'loi-luan' }, lg.theUng.map(l => h('li', { class: l.loai }, l.chu))),
      h('p', { class: 'lbl' }, 'Lục thú (tượng phụ)'),
      h('ul', { class: 'loi-luan' }, lg.lucThu.map(l => h('li', { class: l.loai }, l.chu))),
      h('p', { class: 'mo' }, 'Lục thú chỉ tả dáng vẻ, tính chất của việc; cát hung vẫn theo Dụng thần và sinh khắc, nên mục này không tính vào nhận định.'),
      lg.banMenh && [
        h('p', { class: 'lbl' }, `Bản mệnh người hỏi — tuổi ${lg.banMenh.ten} (${D.HANH[lg.banMenh.hanh]})`),
        h('ul', { class: 'loi-luan' }, lg.banMenh.loi.map(l => h('li', { class: l.loai }, l.chu))),
        h('p', { class: 'mo' }, 'Bản mệnh chỉ là phép xem thêm, lấy địa chi năm sinh so với quẻ; không tính vào nhận định ở trên và chưa đối chiếu với Tăng San Bốc Dịch (sách lấy Dụng thần làm chính).')],
      h('p', { class: 'lbl' }, 'Ứng kỳ (gợi ý)'),
      h('ul', { class: 'loi-luan' }, lg.ungKy.map(x => h('li', null, x))),
      h('p', { class: 'lbl' }, 'Ngày, tháng nên dè chừng'),
      h('ul', { class: 'loi-luan' }, lg.ngayTranh.map(x => h('li', { class: 'xau' }, x))),
      h('p', { class: 'mo' }, 'Mục này suy từ sinh khắc của quẻ cho riêng việc đang hỏi; không phải phép chọn ngày tốt xấu dùng chung, và không có sẵn trong Tăng San Bốc Dịch.'),
      h('details', { class: 'luc-hao' }, h('summary', null, 'Lực sáu hào và lý do'),
        lg.lucHao.slice().reverse().map(l => { const x = q.hao[l.viTri - 1]; return h('p', null, h('b', null, `Hào ${l.viTri} · ${x.tenLucThan} ${x.ten}`), ` — ${l.muc} (${dau(l.diem)}): `, l.lyDo.map(r => `${r.chu} ${dau(r.diem)}`).join('; '), '.'); })),
      h('p', { class: 'mo' }, 'Lời luận sinh tự động theo quy tắc, không dùng AI. Thang điểm lực là thang tự đặt để so mạnh yếu, chỉ để tham khảo; quẻ thật cần người luận xét thêm.'),
    ];
  }

  root.LHView = { h, p2, tenGio, tenGioDay, tenMuiGio, vach, hinhQue, chip, canChiHanh, dauQue, bangQue, ghiChuQue, luanQue };
})(window);
