// Luận quẻ Lục Hào bằng quy tắc (không gọi AI). Code thuần, không đụng DOM; cần data.js nạp trước. Test: test/interpret.test.mjs.
// Đầu vào là object của LHChart.anQue; đầu ra là một object JSON thuần: Dụng thần, Nguyên / Kỵ / Cừu thần, lực sáu hào, kết luận, lời luận, gợi ý ứng kỳ.
// LƯU Ý: thang điểm lực hào và ngưỡng kết luận là thang TỰ ĐẶT để xếp hạng mạnh yếu, không có trong Tăng San Bốc Dịch.
// Các quy tắc (chọn Dụng thần, tuần không thật giả, tham sinh quên khắc, ứng kỳ…) viết theo hiểu biết chung, cần người biết Lục Hào đối chiếu — xem NOTES.md.
(function (root) {
  const D = root.LHData;
  const HD = 0, TT = 1, TAI = 2, QUAN = 3, PM = 4;   // chỉ số lục thân trong D.LUC_THAN

  // Loại việc → Dụng thần. dung: số = lục thân; 'the' = hào Thế; 'ung' = hào Ứng.
  const LOAI_VIEC = [
    { ma: 'banThan', ten: 'Việc của bản thân (chung)', dung: 'the' },
    { ma: 'taiLoc', ten: 'Tài lộc, buôn bán, tiền bạc', dung: TAI },
    { ma: 'congDanh', ten: 'Công danh, sự nghiệp, xin việc', dung: QUAN },
    { ma: 'thiCu', ten: 'Thi cử, giấy tờ, hợp đồng, tin tức', dung: PM },
    { ma: 'nhaXe', ten: 'Nhà cửa, xe cộ', dung: PM },
    { ma: 'vo', ten: 'Tình duyên — nam hỏi về vợ, người yêu', dung: TAI },
    { ma: 'chong', ten: 'Tình duyên — nữ hỏi về chồng, người yêu', dung: QUAN },
    { ma: 'conCai', ten: 'Con cái', dung: TT },
    { ma: 'chaMe', ten: 'Cha mẹ, bề trên, thầy', dung: PM },
    { ma: 'anhEm', ten: 'Anh chị em, bạn bè', dung: HD },
    { ma: 'benh', ten: 'Bệnh của bản thân', dung: 'the', ghiChu: 'Xem bệnh: Quan Quỷ là bệnh, Tử Tôn là thuốc và thầy thuốc — nên xem thêm lực của hai lục thân này ở bảng dưới.' },
    { ma: 'doiPhuong', ten: 'Đối phương, người ngoài', dung: 'ung' },
    { ma: 'dungHD', ten: 'Tự chọn Dụng thần: Huynh Đệ', dung: HD },
    { ma: 'dungTT', ten: 'Tự chọn Dụng thần: Tử Tôn', dung: TT },
    { ma: 'dungTAI', ten: 'Tự chọn Dụng thần: Thê Tài', dung: TAI },
    { ma: 'dungQUAN', ten: 'Tự chọn Dụng thần: Quan Quỷ', dung: QUAN },
    { ma: 'dungPM', ten: 'Tự chọn Dụng thần: Phụ Mẫu', dung: PM },
  ];

  const tenChi = c => D.CHI[c], tenHanh = h => D.HANH[h];
  const moTa = x => `${x.tenLucThan} ${x.ten} (${tenHanh(x.hanh)})`;
  // Xếp mức theo điểm (thang tự đặt).
  const MUC = [[4, 'mạnh'], [1, 'khá'], [-1, 'trung bình'], [-3, 'yếu'], [-Infinity, 'rất yếu']];
  const xepMuc = d => MUC.find(m => d >= m[0])[1];

  // Chấm lực của một hào (hoặc phục thần) theo nguyệt kiến, nhật thần, tuần không và hào biến. Trả về danh sách lý do kèm điểm.
  function chamCoBan(x) {
    const t = x.trangThai, ly = [], them = (diem, chu) => ly.push({ diem, chu });
    // nguyệt kiến
    if (t.nguyetPha) them(-3, 'bị nguyệt kiến xung (nguyệt phá)');
    else if (t.lamNguyet) them(3, 'lâm nguyệt kiến');
    else them({ 'Vượng': 2, 'Tướng': 2, 'Hưu': -1, 'Tù': -1, 'Tử': -2 }[t.vuongSuy],
      { 'Vượng': 'cùng hành với tháng (vượng)', 'Tướng': 'được tháng sinh (tướng)', 'Hưu': 'sinh cho tháng (hưu)', 'Tù': 'khắc tháng (tù)', 'Tử': 'bị tháng khắc (tử)' }[t.vuongSuy]);
    if (t.nguyetHop && !t.nguyetPha) them(1, 'hợp với nguyệt kiến');
    // nhật thần
    if (t.lamNhat) them(3, 'lâm nhật thần');
    else if (x.nhatPha) them(-3, 'hưu tù lại bị nhật thần xung (nhật phá)');
    else {
      if (x.amDong) them(1, 'vượng tướng được nhật thần xung (ám động)');
      if (t.nhat === 'sinh') them(2, 'được nhật thần sinh');
      if (t.nhat === 'dong' && !t.nhatXung) them(2, 'cùng hành với nhật thần (nhật phù)');
      if (t.nhat === 'khac') them(-2, 'bị nhật thần khắc');
      if (t.nhatHop && t.nhat !== 'khac') them(1, 'được nhật thần hợp');
      if (t.tenTruongSinh === 'Trường Sinh') them(1, 'trường sinh tại nhật');
      if (t.tenTruongSinh === 'Mộ') them(-1, 'nhập mộ tại nhật');
      if (t.tenTruongSinh === 'Tuyệt') them(-1, 'tuyệt tại nhật');
    }
    // tuần không: vượng hoặc động thì không coi là không thật ("vượng bất vi không, động bất vi không")
    if (t.tuanKhong) {
      const coKhi = x.dong || ly.reduce((s, l) => s + l.diem, 0) > 0;
      them(coKhi ? 0 : -2, coKhi ? 'tuần không nhưng có khí (giả không), ra khỏi tuần là dùng được' : 'tuần không lại hưu tù (chân không)');
    }
    // hào biến quay lại tác động hào động
    const b = x.bien;
    if (b) {
      if (b.hoiDauSinh) them(2, `hóa ${b.ten} hồi đầu sinh`);
      if (b.hoiDauKhac) them(-3, `hóa ${b.ten} hồi đầu khắc`);
      if (b.hoaTien) them(1, `hóa tiến thần (${tenChi(x.chi)} → ${tenChi(b.chi)})`);
      if (b.hoaThoai) them(-1, `hóa thoái thần (${tenChi(x.chi)} → ${tenChi(b.chi)})`);
      if (b.trangThai.tuanKhong) them(-1, 'hóa không');
      if (b.trangThai.nguyetPha) them(-1, 'hóa phá');
    }
    return ly;
  }
  const tong = ly => ly.reduce((s, l) => s + l.diem, 0);

  // Lực sáu hào: điểm cơ bản, rồi cộng trừ phần sinh khắc từ các hào động / ám động còn có lực.
  function chamSauHao(q) {
    const coBan = q.hao.map(chamCoBan), d0 = coBan.map(tong);
    return q.hao.map((x, i) => {
      const ly = coBan[i].slice();
      q.hao.forEach((y, j) => {
        if (i === j || !(y.dong || y.amDong) || d0[j] <= -2) return;   // hào động quá yếu thì không sinh khắc nổi ai
        const k = y.dong ? 2 : 1, ten = `hào ${y.viTri} ${y.tenLucThan} ${y.dong ? 'động' : 'ám động'}`;
        if (D.sinh(y.hanh, x.hanh)) ly.push({ diem: k, chu: `được ${ten} sinh` });
        if (D.khac(y.hanh, x.hanh)) ly.push({ diem: -k, chu: `bị ${ten} khắc` });
      });
      const diem = tong(ly);
      return { viTri: x.viTri, diem, diemCoBan: d0[i], muc: xepMuc(diem), lyDo: ly };
    });
  }

  // Nhóm hào theo hành (dùng cho Nguyên / Kỵ / Cừu thần).
  function nhom(q, luc, hanhCan, hanhCung) {
    const hao = q.hao.filter(x => x.hanh === hanhCan), lt = D.lucThan(hanhCung, hanhCan);
    const manh = hao.slice().sort((a, b) => (b.dong - a.dong) || (luc[b.viTri - 1].diem - luc[a.viTri - 1].diem))[0];
    return {
      lucThan: lt, tenLucThan: D.LUC_THAN[lt], hanh: hanhCan, hao: hao.map(x => x.viTri),
      dong: hao.filter(x => x.dong).map(x => x.viTri), amDong: hao.filter(x => x.amDong).map(x => x.viTri),
      chinh: manh ? manh.viTri : null, diem: manh ? luc[manh.viTri - 1].diem : null, muc: manh ? luc[manh.viTri - 1].muc : null,
    };
  }
  const coLuc = g => g.diem != null && g.diem > -2;

  // Gợi ý ứng kỳ của Dụng thần (chi ngày / tháng dễ ứng nghiệm).
  function goiYUngKy(x, dong, q) {
    const t = x.trangThai, c = x.chi, kq = [], chi = new Set(), xung = tenChi(D.LUC_XUNG[c]), hop = tenChi(D.LUC_HOP[c]);
    if (t.tuanKhong) { chi.add(c).add(D.LUC_XUNG[c]); } if (t.nguyetPha) { chi.add(c).add(D.LUC_HOP[c]); }
    if (t.tuanKhong) kq.push(`Dụng thần tuần không: chờ ra khỏi tuần ${q.canChi.tuanKhong.tuan.ten}, ứng vào ngày hoặc tháng ${tenChi(c)} (điền thực) hay ${xung} (xung không).`);
    if (t.nguyetPha) kq.push(`Dụng thần nguyệt phá: ứng vào ngày hoặc tháng ${tenChi(c)} (thực phá) hay ${hop} (hợp phá), hoặc khi qua khỏi tháng này.`);
    if (!t.lamNhat && t.tenTruongSinh === 'Mộ') chi.add(D.LUC_XUNG[q.canChi.ngay.chi]);
    if (!t.lamNhat && t.tenTruongSinh === 'Mộ') kq.push(`Dụng thần nhập mộ tại nhật: ứng lúc mộ bị xung mở, tức ngày hoặc tháng ${tenChi(D.LUC_XUNG[q.canChi.ngay.chi])}.`);
    if (t.nhatHop || (x.bien && D.LUC_HOP[c] === x.bien.chi)) chi.add(D.LUC_XUNG[c]);
    if (t.nhatHop || (x.bien && D.LUC_HOP[c] === x.bien.chi)) kq.push(`Dụng thần bị hợp giữ: ứng lúc gặp xung, tức ngày hoặc tháng ${xung}.`);
    if (!kq.length) chi.add(c).add(dong ? D.LUC_HOP[c] : D.LUC_XUNG[c]);
    if (!chi.size) chi.add(c);
    if (!kq.length) kq.push(dong ? `Dụng thần động: thường ứng vào ngày hoặc tháng ${tenChi(c)} (trị) hay ${hop} (hợp).`
      : `Dụng thần tĩnh: thường ứng vào ngày hoặc tháng ${tenChi(c)} (trị) hay ${xung} (xung động).`);
    return { loi: kq, chi: [...chi] };
  }

  // Luận quẻ. q: object của LHChart.anQue; maLoaiViec: một `ma` trong LOAI_VIEC.
  function luan(q, maLoaiViec) {
    const viec = LOAI_VIEC.find(v => v.ma === maLoaiViec);
    if (!viec) throw new Error('Chưa chọn loại việc');
    const luc = chamSauHao(q), cung = q.queChu.hanhCung, the = q.hao[q.queChu.the - 1], ung = q.hao[q.queChu.ung - 1];
    const loi = [], noi = (loai, chu) => loi.push({ loai, chu });
    const lucCua = x => luc[x.viTri - 1];

    // ── Dụng thần ──
    let dungHao, phuc = null, dungKieu = typeof viec.dung === 'number' ? 'lucThan' : viec.dung, dsKhac = [];
    if (dungKieu === 'the') dungHao = the;
    else if (dungKieu === 'ung') dungHao = ung;
    else {
      const ds = q.hao.filter(x => x.lucThan === viec.dung);
      if (ds.length) {
        // Dụng thần hiện hai nơi: ưu tiên hào trì Thế, rồi hào động, rồi hào có lực hơn. CẦN ĐỐI CHIẾU SÁCH.
        ds.sort((a, b) => (b.the - a.the) || (b.dong - a.dong) || (lucCua(b).diem - lucCua(a).diem));
        dungHao = ds[0]; dsKhac = ds.slice(1).map(x => x.viTri);
      } else {
        const phi = q.hao.find(x => x.phucThan && x.phucThan.lucThan === viec.dung);
        phuc = { phi: phi.viTri, lyDo: chamCoBan(phi.phucThan) };
        // phi thần (hào đè lên) sinh hay khắc phục thần
        if (D.sinh(phi.hanh, phi.phucThan.hanh)) phuc.lyDo.push({ diem: 1, chu: `được phi thần (hào ${phi.viTri}) sinh` });
        if (D.khac(phi.hanh, phi.phucThan.hanh)) phuc.lyDo.push({ diem: -2, chu: `bị phi thần (hào ${phi.viTri}) khắc` });
        phuc.lyDo.push({ diem: -1, chu: 'đang phục, chưa xuất hiện' });
        dungHao = phi.phucThan;
      }
    }
    const dungDiem = phuc ? tong(phuc.lyDo) : lucCua(dungHao).diem, dungLy = phuc ? phuc.lyDo : lucCua(dungHao).lyDo;
    const H = dungHao.hanh;
    const dungThan = {
      kieu: dungKieu, lucThan: dungHao.lucThan, tenLucThan: dungHao.tenLucThan, can: dungHao.can, chi: dungHao.chi, hanh: H, ten: dungHao.ten,
      hao: phuc ? null : dungHao.viTri, phucDuoiHao: phuc ? phuc.phi : null, haoKhac: dsKhac,
      dong: !phuc && dungHao.dong, diem: dungDiem, muc: xepMuc(dungDiem), lyDo: dungLy,
    };
    const viTriDung = phuc ? `phục dưới hào ${phuc.phi}` : `ở hào ${dungHao.viTri}`;
    noi(dungDiem >= 1 ? 'tot' : dungDiem <= -2 ? 'xau' : 'thuong',
      `Dụng thần là ${dungKieu === 'the' ? 'hào Thế' : dungKieu === 'ung' ? 'hào Ứng' : dungHao.tenLucThan}: ${dungHao.ten} (${tenHanh(H)}) ${viTriDung}`
      + `${!phuc && dungHao.the && dungKieu === 'lucThan' ? ', trì Thế' : ''}${dungThan.dong ? ', đang động' : ''}. Lực ${dungThan.muc}: ${dungLy.map(l => l.chu).join('; ')}.`);
    if (dsKhac.length) noi('thuong', `Quẻ có ${dsKhac.length + 1} hào ${dungHao.tenLucThan}; lấy hào ${dungHao.viTri} vì ${dungHao.the ? 'trì Thế' : dungHao.dong ? 'đang động' : 'có lực hơn'} (hào còn lại: ${dsKhac.join(', ')}).`);
    if (phuc) noi('xau', `Dụng thần không hiện trong quẻ, phải dùng phục thần: việc còn ẩn, chưa đến lúc. Chờ khi phục thần được nhật nguyệt trợ hoặc phi thần bị xung.`);

    // ── Nguyên thần (sinh Dụng), Kỵ thần (khắc Dụng), Cừu thần (khắc Nguyên, sinh Kỵ) ──
    const nguyen = nhom(q, luc, (H + 4) % 5, cung), ky = nhom(q, luc, (H + 3) % 5, cung), cuu = nhom(q, luc, (H + 2) % 5, cung);
    const noiHao = g => (g.hao.length ? `${g.tenLucThan} (${tenHanh(g.hanh)}, hào ${g.hao.join(', ')})` : `${g.tenLucThan} (${tenHanh(g.hanh)})`);
    const nguyenDong = nguyen.dong.length > 0 && coLuc(nguyen), kyDong = ky.dong.length > 0 && coLuc(ky), cuuDong = cuu.dong.length > 0 && coLuc(cuu);
    if (!nguyen.hao.length) noi('thuong', `Nguyên thần ${noiHao(nguyen)} không hiện trong quẻ: Dụng thần thiếu nguồn sinh.`);
    else if (nguyenDong) noi('tot', `Nguyên thần ${noiHao(nguyen)} động, sinh cho Dụng thần: việc có gốc, có người hoặc điều kiện trợ giúp.`);
    else if (nguyen.dong.length) noi('thuong', `Nguyên thần ${noiHao(nguyen)} có động nhưng lực ${nguyen.muc}, sinh không nổi Dụng thần.`);
    else noi(nguyen.diem >= 1 ? 'tot' : 'thuong', `Nguyên thần ${noiHao(nguyen)} tĩnh, lực ${nguyen.muc}${nguyen.diem >= 1 ? ': nguồn sinh còn đó, chờ lúc được xung động' : ': chưa giúp được gì'}.`);
    let thamSinh = false;
    if (!ky.hao.length) noi('tot', `Kỵ thần ${noiHao(ky)} không hiện trong quẻ.`);
    else if (kyDong && nguyenDong) { thamSinh = true; noi('tot', `Kỵ thần ${noiHao(ky)} động nhưng Nguyên thần cũng động: Kỵ sinh Nguyên, Nguyên sinh Dụng (tham sinh quên khắc), thành ra có lợi.`); }
    else if (kyDong) noi('xau', `Kỵ thần ${noiHao(ky)} động, khắc Dụng thần: đây là chỗ cản trở chính.`);
    else if (ky.dong.length) noi('thuong', `Kỵ thần ${noiHao(ky)} có động nhưng lực ${ky.muc}, khắc không mạnh.`);
    else noi('thuong', `Kỵ thần ${noiHao(ky)} tĩnh, lực ${ky.muc}: chưa gây hại${ky.diem >= 4 ? ', nhưng đang mạnh nên cần dè chừng khi nó được xung động' : ''}.`);
    if (cuuDong) noi('xau', `Cừu thần ${noiHao(cuu)} động: khắc Nguyên thần và tiếp sức cho Kỵ thần.`);

    // ── Tiến thần, thoái thần: hào động hóa sang chi cùng hành đứng sau (tiến) hay đứng trước (thoái) ──
    // Tiến mà hào biến gặp tuần không / nguyệt phá, hoặc hào động đang hưu tù, thì chưa tiến ngay; thoái mà đang vượng tướng thì chưa lùi ngay.
    const coKhi = x => ['Vượng', 'Tướng'].includes(x.trangThai.vuongSuy) || x.trangThai.lamNhat || x.trangThai.nhat === 'sinh';
    let diemTienThoai = 0;
    const VAI_TT = {
      'Dụng': ['việc càng về sau càng tiến triển', 'việc lùi dần, càng về sau càng giảm', 0],
      'Nguyên': ['nguồn sinh cho Dụng thần ngày càng mạnh', 'nguồn sinh cạn dần, sức giúp không bền', 1],
      'Kỵ': ['sức khắc Dụng thần ngày càng tăng', 'sức khắc giảm dần, trở ngại rồi sẽ lui', -1],
      'Cừu': ['sức phá Nguyên thần ngày càng tăng', 'sức phá Nguyên thần giảm dần', 0],
    };
    const xetTienThoai = (vai, dsHao) => {
      for (const x of dsHao) {
        const bn = x.bien; if (!bn || !(bn.hoaTien || bn.hoaThoai)) continue;
        const [yTien, yThoai, heSo] = VAI_TT[vai], doi = `${tenChi(x.chi)} → ${tenChi(bn.chi)}`, ten = `${vai} thần ${x.tenLucThan} (hào ${x.viTri})`;
        const loiCho = vai === 'Dụng' || vai === 'Nguyên';   // với Dụng, Nguyên: tiến là tốt; với Kỵ, Cừu: tiến là xấu
        if (bn.hoaTien) {
          const can = bn.trangThai.tuanKhong ? `hào biến ${tenChi(bn.chi)} đang tuần không` : bn.trangThai.nguyetPha ? `hào biến ${tenChi(bn.chi)} bị nguyệt phá` : !coKhi(x) ? 'hào động đang hưu tù' : '';
          noi(can ? 'thuong' : loiCho ? 'tot' : 'xau', `${ten} hóa tiến thần (${doi}): ${yTien}${can ? `; nhưng ${can} nên chưa tiến ngay, phải chờ thời` : ''}.`);
          if (!can) diemTienThoai += heSo;
        } else {
          const giu = coKhi(x);
          noi(giu ? 'thuong' : loiCho ? 'xau' : 'tot', `${ten} hóa thoái thần (${doi}): ${yThoai}${giu ? '; nhưng hào động đang vượng tướng nên trước mắt chưa lùi ngay' : ''}.`);
          if (!giu) diemTienThoai -= heSo;
        }
      }
    };
    const haoCua = g => g.hao.map(v => q.hao[v - 1]);
    if (!phuc) xetTienThoai('Dụng', [dungHao]);
    xetTienThoai('Nguyên', haoCua(nguyen)); xetTienThoai('Kỵ', haoCua(ky)); xetTienThoai('Cừu', haoCua(cuu));

    // ── Sinh khắc giữa các hào ──
    // Chỉ hào động (và hào ám động) mới sinh khắc, xung, hợp được hào khác; hào tĩnh không tác động lên hào nào.
    // Hào động mà quá yếu (hưu tù lại bị phá, bị khắc) thì sinh khắc không đáng kể.
    const sinhKhac = [], theUng = [];
    const vaiHao = x => {
      const v = [];
      if (!phuc && x.viTri === dungHao.viTri) v.push('Dụng thần');
      else if (x.hanh === nguyen.hanh) v.push('Nguyên thần'); else if (x.hanh === ky.hanh) v.push('Kỵ thần'); else if (x.hanh === cuu.hanh) v.push('Cừu thần');
      if (x.the) v.push('Thế'); if (x.ung) v.push('Ứng');
      return v.length ? ` [${v.join(', ')}]` : '';
    };
    const goi = x => `hào ${x.viTri} ${x.tenLucThan} ${tenChi(x.chi)}${vaiHao(x)}`;
    const duLuc = x => lucCua(x).diemCoBan > -2;
    const tacNhan = q.hao.filter(y => y.dong || y.amDong);
    if (!tacNhan.length) sinhKhac.push({ loai: 'thuong', chu: 'Quẻ không có hào động hay ám động: các hào tĩnh không sinh khắc nhau, chỉ xét từng hào với nguyệt kiến và nhật thần.' });
    for (const y of tacNhan) {
      const khac_ = q.hao.filter(x => x !== y), phan = [];
      const ds = (f, chu) => { const l = khac_.filter(f); if (l.length) phan.push(chu + ' ' + l.map(goi).join(', ')); };
      ds(x => D.sinh(y.hanh, x.hanh), 'sinh'); ds(x => D.khac(y.hanh, x.hanh), 'khắc');
      ds(x => D.LUC_XUNG[y.chi] === x.chi, 'xung'); ds(x => x.dong && D.LUC_HOP[y.chi] === x.chi, 'hợp với hào cùng động');
      if (phuc && D.sinh(y.hanh, H)) phan.push('sinh Dụng thần đang phục'); if (phuc && D.khac(y.hanh, H)) phan.push('khắc Dụng thần đang phục');
      const yeu = !duLuc(y), laDung = !phuc && y.viTri === dungHao.viTri;
      sinhKhac.push({
        loai: yeu || laDung ? 'thuong' : D.sinh(y.hanh, H) ? 'tot' : D.khac(y.hanh, H) ? 'xau' : 'thuong',
        chu: `Hào ${y.viTri} ${y.tenLucThan} ${y.ten} (${tenHanh(y.hanh)})${vaiHao(y)} ${y.dong ? 'động' : 'ám động'}: ${phan.length ? phan.join('; ') : 'không sinh khắc hào nào'}.`
          + (yeu ? ' Nhưng hào này đang quá yếu nên sinh khắc không đáng kể.' : ''),
      });
    }
    // liên tục tương sinh: hào động này sinh hào động kia, hào kia lại sinh Dụng thần
    for (const a of tacNhan) for (const bb of tacNhan) {
      if (a !== bb && a.dong && bb.dong && duLuc(a) && duLuc(bb) && D.sinh(a.hanh, bb.hanh) && D.sinh(bb.hanh, H))
        sinhKhac.push({ loai: 'tot', chu: `Liên tục tương sinh: hào ${a.viTri} ${a.tenLucThan} sinh hào ${bb.viTri} ${bb.tenLucThan}, hào ${bb.viTri} lại sinh Dụng thần.` });
    }

    // ── Thế và Ứng ──
    const lucThe = lucCua(the), lucUng = lucCua(ung), noiTU = (loai, chu) => theUng.push({ loai, chu });
    const hoaGi = x => (x.bien.hoiDauKhac ? 'hồi đầu khắc' : x.bien.hoiDauSinh ? 'hồi đầu sinh' : x.bien.hoaTien ? 'hóa tiến' : x.bien.hoaThoai ? 'hóa thoái' : '');
    noiTU(lucThe.diem >= 1 ? 'tot' : lucThe.diem <= -2 ? 'xau' : 'thuong', `Hào Thế (mình) là ${moTa(the)} ở hào ${the.viTri}, ${the.dong ? 'đang động' : the.amDong ? 'ám động' : 'tĩnh'}, lực ${lucThe.muc}.`);
    if (the.dong) {
      const g = hoaGi(the);
      noiTU(g === 'hồi đầu khắc' ? 'xau' : g === 'hồi đầu sinh' || g === 'hóa tiến' ? 'tot' : 'thuong', `Thế động hóa ${the.bien.tenLucThan} ${the.bien.ten}${g ? ' (' + g + ')' : ''}: `
        + (g === 'hồi đầu khắc' ? 'mình tự đổi ý hoặc tự làm khó mình.' : g === 'hồi đầu sinh' ? 'mình chủ động thay đổi và sự thay đổi ấy có lợi cho mình.' : 'mình đang muốn thay đổi, không ngồi yên.'));
    }
    if (dungKieu === 'lucThan' && !phuc && !dungHao.the) {
      const qh = D.quanHe(H, the.hanh), tinhDung = dungHao.dong || dungHao.amDong ? '' : ' Dụng thần đang tĩnh nên đây mới là thế, chưa thành việc.';
      if (D.LUC_HOP[dungHao.chi] === the.chi) noiTU('tot', 'Dụng thần hợp với Thế: việc gắn với mình.');
      else if (D.LUC_XUNG[dungHao.chi] === the.chi) noiTU('xau', 'Dụng thần xung Thế: việc và mình trái nhau, khó nắm giữ.');
      else if (qh === 'sinh') noiTU('tot', 'Dụng thần sinh Thế: việc tự tìm đến mình.' + tinhDung);
      else if (qh === 'khac') noiTU('thuong', 'Dụng thần khắc Thế: việc đến nhanh nhưng gây áp lực lên mình.' + tinhDung);
      else if (qh === 'duocSinh') noiTU('thuong', 'Thế sinh Dụng thần: mình phải bỏ công sức cho việc này.');
      else if (qh === 'biKhac') noiTU('thuong', 'Thế khắc Dụng thần: mình chủ động theo đuổi, được nhưng vất vả.');
      else noiTU('thuong', 'Dụng thần cùng hành với Thế.');
    } else if (dungKieu === 'lucThan' && !phuc) noiTU('tot', 'Dụng thần trì Thế: việc nằm trong tầm tay mình.');
    if (the.trangThai.tuanKhong) noiTU('xau', 'Thế lâm tuần không: lòng mình chưa quyết, hoặc việc chưa có thực.');

    noiTU('thuong', `Hào Ứng (đối phương, hoàn cảnh) là ${moTa(ung)} ở hào ${ung.viTri}, ${ung.dong ? 'đang động' : ung.amDong ? 'ám động' : 'tĩnh'}, lực ${lucUng.muc}.`);
    if (ung.dong) { const g = hoaGi(ung); noiTU('thuong', `Ứng động hóa ${ung.bien.tenLucThan} ${ung.bien.ten}${g ? ' (' + g + ')' : ''}: bên kia đang có biến chuyển${g === 'hồi đầu khắc' ? ', và tự gặp trở ngại' : g === 'hóa thoái' ? ', có ý lùi' : ''}.`); }
    if (ung.trangThai.tuanKhong) noiTU('xau', the.trangThai.tuanKhong ? 'Cả Thế lẫn Ứng đều tuần không: hai bên đều chưa thực lòng, việc khó thành.' : 'Ứng lâm tuần không: bên kia chưa thật lòng, vắng mặt hoặc không đáng trông cậy.');
    {
      // quan hệ Thế – Ứng: hợp, xung, sinh, khắc; bên nào tác động thì bên ấy phải động và đủ lực mới thành việc
      const qh = D.quanHe(ung.hanh, the.hanh);
      const ben = (x, ten) => (!(x.dong || x.amDong) ? ` ${ten} đang tĩnh nên đây mới là thế của hai bên, chưa thành việc.` : !duLuc(x) ? ` Nhưng ${ten} đang quá yếu nên sức ấy không lớn.` : ` ${ten} đang động nên việc này là thật.`);
      if (D.LUC_HOP[ung.chi] === the.chi) noiTU('tot', `Thế Ứng tương hợp (${tenChi(the.chi)} – ${tenChi(ung.chi)}): hai bên thuận lòng, dễ thỏa thuận.`);
      else if (D.LUC_XUNG[ung.chi] === the.chi) noiTU('xau', `Thế Ứng tương xung (${tenChi(the.chi)} – ${tenChi(ung.chi)}): hai bên trái ý, dễ đổ vỡ.`);
      else if (qh === 'sinh') noiTU('tot', `Ứng sinh Thế (${tenHanh(ung.hanh)} sinh ${tenHanh(the.hanh)}): bên kia có lợi cho mình.` + ben(ung, 'Ứng'));
      else if (qh === 'khac') noiTU('xau', `Ứng khắc Thế (${tenHanh(ung.hanh)} khắc ${tenHanh(the.hanh)}): bên kia gây khó cho mình.` + ben(ung, 'Ứng'));
      else if (qh === 'duocSinh') noiTU('thuong', `Thế sinh Ứng (${tenHanh(the.hanh)} sinh ${tenHanh(ung.hanh)}): mình chiều theo, hao sức vì bên kia.` + ben(the, 'Thế'));
      else if (qh === 'biKhac') noiTU('thuong', `Thế khắc Ứng (${tenHanh(the.hanh)} khắc ${tenHanh(ung.hanh)}): mình lấn được bên kia.` + ben(the, 'Thế'));
      else noiTU('thuong', `Thế Ứng cùng hành ${tenHanh(the.hanh)} (tỷ hòa): hai bên ngang nhau, không ai hại ai.`);
      const lech = lucThe.diem - lucUng.diem;
      if (lech >= 3) noiTU('tot', 'Thế mạnh hơn Ứng rõ rệt: mình ở thế chủ động.'); else if (lech <= -3) noiTU('thuong', 'Ứng mạnh hơn Thế rõ rệt: bên kia hoặc hoàn cảnh nắm phần quyết định.');
      // gián hào: hai hào nằm giữa Thế và Ứng
      const lo = Math.min(the.viTri, ung.viTri), gian = q.hao.filter(x => x.viTri > lo && x.viTri < lo + 3 && x.dong);
      for (const g of gian) {
        const k = D.khac(g.hanh, the.hanh) ? ', khắc Thế: gây trở ngại cho mình' : D.sinh(g.hanh, the.hanh) ? ', sinh Thế: giúp cho mình' : D.khac(g.hanh, ung.hanh) ? ', khắc Ứng: gây trở ngại cho bên kia' : '';
        noiTU(/khắc Thế/.test(k) ? 'xau' : /sinh Thế/.test(k) ? 'tot' : 'thuong', `Gián hào ${g.viTri} ${g.tenLucThan} (giữa Thế và Ứng) động: có người hoặc việc chen vào giữa hai bên${k}.`);
      }
    }

    // ── Thế quẻ ──
    const c = q.queChu, b = q.queBien;
    if (c.lucXung && b && b.lucHop) noi('tot', 'Quẻ lục xung biến lục hợp: trước trắc trở, tan rồi lại hợp, về sau thành.');
    else if (c.lucHop && b && b.lucXung) noi('xau', 'Quẻ lục hợp biến lục xung: trước thuận sau tan, khó bền.');
    else if (c.lucXung) noi('thuong', 'Quẻ lục xung: việc dễ tan, dễ đổi; việc xấu thì mau qua, việc mong bền thì khó giữ.');
    else if (c.lucHop) noi('thuong', 'Quẻ lục hợp: việc có chiều gắn kết, bền nhưng chậm.');
    const soDong = q.hao.filter(x => x.dong).length;
    if (!soDong) noi('thuong', 'Quẻ tĩnh: không hào nào động, việc chưa chuyển; xét Dụng thần với nhật nguyệt là chính.');
    else if (soDong >= 4) noi('thuong', `Quẻ có ${soDong} hào động (loạn động): việc rối, nhiều biến đổi, khó định.`);
    for (const t of q.tamHop) {
      const qh = D.quanHe(t.hanh, H);
      const y = qh === 'dong' ? 'chính là cục của Dụng thần, trợ lực lớn' : qh === 'sinh' ? 'sinh Dụng thần' : qh === 'khac' ? 'khắc Dụng thần' : qh === 'duocSinh' ? 'làm hao khí Dụng thần' : 'bị Dụng thần khắc';
      noi(qh === 'dong' || qh === 'sinh' ? 'tot' : qh === 'khac' ? 'xau' : 'thuong', `Có tam hợp ${t.ten}${t.coHaoTinh ? ' (còn chờ hào tĩnh)' : ''}: ${y}.`);
    }
    if (viec.ghiChu) noi('thuong', viec.ghiChu);

    // ── Kết luận: lực Dụng thần, cộng trừ theo Nguyên / Kỵ / Cừu thần và lực hào Thế ──
    let diem = dungDiem;
    if (nguyenDong) diem += 2;
    if (kyDong) diem += thamSinh ? 1 : -3;
    if (cuuDong && !thamSinh) diem -= 1;
    diem += diemTienThoai;   // Nguyên thần tiến / Kỵ thần thoái thì cộng, ngược lại thì trừ (tiến thoái của chính Dụng thần đã tính trong lực hào)
    if (dungKieu !== 'the') diem += lucThe.diem >= 4 ? 1 : lucThe.diem <= -4 ? -1 : 0;
    const uk = goiYUngKy(dungHao, dungThan.dong, q);
    const KL = [[4, 'Thuận lợi'], [1, 'Tương đối thuận'], [-1, 'Còn giằng co, chưa rõ'], [-3, 'Khó'], [-Infinity, 'Bất lợi']];
    const ketLuan = { diem, ten: KL.find(k => diem >= k[0])[1], loai: diem >= 1 ? 'tot' : diem <= -2 ? 'xau' : 'thuong' };

    return {
      loaiViec: viec.ma, tenLoaiViec: viec.ten, dungThan, nguyenThan: nguyen, kyThan: ky, cuuThan: cuu,
      lucHao: luc, ketLuan, loi, sinhKhac, theUng, ungKy: uk.loi, ungKyChi: uk.chi,   // ungKyChi: các chi nhắc tới trong gợi ý ứng kỳ, để tra ra ngày
    };
  }

  root.LHInterpret = { LOAI_VIEC, luan };
})(typeof window !== 'undefined' ? window : globalThis);
