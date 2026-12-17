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
    { ma: 'thoNguyen', ten: 'Thọ nguyên, sức khỏe lâu dài của bản thân', dung: 'the', ghiChu: 'Xem thọ nguyên: chỉ luận gốc thọ vững hay yếu và lúc nên giữ gìn, không đoán số tuổi. Xem cho người thân thì gieo quẻ riêng và chọn Dụng thần theo lục thân của người ấy (cha mẹ: Phụ Mẫu; vợ: Thê Tài; chồng: Quan Quỷ; con: Tử Tôn).' },
    { ma: 'doiPhuong', ten: 'Đối phương, người ngoài', dung: 'ung' },
    { ma: 'dungHD', ten: 'Dụng thần Huynh Đệ', dung: HD },
    { ma: 'dungTT', ten: 'Dụng thần Tử Tôn', dung: TT },
    { ma: 'dungTAI', ten: 'Dụng thần Thê Tài', dung: TAI },
    { ma: 'dungQUAN', ten: 'Dụng thần Quan Quỷ', dung: QUAN },
    { ma: 'dungPM', ten: 'Dụng thần Phụ Mẫu', dung: PM },
  ];

  const tenChi = c => D.CHI[c], tenHanh = h => D.HANH[h];
  const moTa = x => `${x.tenLucThan} ${x.ten} (${tenHanh(x.hanh)})`;
  // Xếp mức theo điểm (thang tự đặt).
  const MUC = [[4, 'mạnh'], [1, 'khá'], [-1, 'trung bình'], [-3, 'yếu'], [-Infinity, 'rất yếu']];
  const xepMuc = d => MUC.find(m => d >= m[0])[1];

  // ── Các phép xét theo Tăng San Bốc Dịch (bản chữ Hán trên Wikisource, chưa hiệu đính — xem NOTES.md) ──
  const laVuongTuong = x => ['Vượng', 'Tướng'].includes(x.trangThai.vuongSuy) || x.trangThai.lamNguyet;   // vượng tướng xét theo tháng (ch. 15)
  const nhatTro = t => t.lamNhat || t.nhat === 'sinh' || (t.nhat === 'dong' && !t.nhatXung);              // được nhật thần sinh, phù, hoặc lâm nhật
  // Hào động gặp nhật thần hay nguyệt kiến hợp thì bị giữ lại (hợp bán), tạm không tác động được hào khác; hào tĩnh gặp hợp thì được nâng lên (hợp khởi) — ch. 19.
  const biHopBan = x => !!x.dong && (x.trangThai.nhatHop || x.trangThai.nguyetHop);

  // Chấm lực của một hào (hoặc phục thần) theo nguyệt kiến, nhật thần, tuần không, mộ tuyệt và hào biến. Trả về danh sách lý do kèm điểm.
  // duocDongSinh: hào này có được một hào động (còn lực) sinh hay không — cần cho việc xét tuần không, nguyệt phá, nhập mộ.
  function chamCoBan(x, duocDongSinh) {
    const t = x.trangThai, ly = [], them = (diem, chu) => ly.push({ diem, chu });
    const vt = laVuongTuong(x), tro = nhatTro(t) || !!duocDongSinh, khoe = vt || tro;
    // nguyệt kiến. Nguyệt phá (ch. 27): phá mà động, hoặc được nhật thần / hào động sinh trợ, thì ra khỏi tháng hết phá; tĩnh mà không ai trợ mới là phá hẳn.
    if (t.nguyetPha) {
      if (x.dong) them(-1, 'nguyệt phá nhưng đang động: vẫn tác động được, ra khỏi tháng hoặc tới ngày điền thực, ngày hợp thì hết phá');
      else if (tro) them(-1, 'nguyệt phá nhưng được nhật thần hay hào động sinh trợ: chỉ phá trong tháng này');
      else them(-4, 'nguyệt phá, tĩnh mà không ai sinh trợ: phá hẳn');
    } else if (t.lamNguyet) them(3, 'lâm nguyệt kiến');
    else them({ 'Vượng': 2, 'Tướng': 2, 'Hưu': -1, 'Tù': -1, 'Tử': -2 }[t.vuongSuy],
      { 'Vượng': 'cùng hành với tháng (vượng)', 'Tướng': 'được tháng sinh (tướng)', 'Hưu': 'sinh cho tháng (hưu)', 'Tù': 'khắc tháng (tù)', 'Tử': 'bị tháng khắc (tử)' }[t.vuongSuy]);
    if (t.nguyetHop && !t.nguyetPha && !x.dong) them(1, 'tĩnh mà được nguyệt kiến hợp (hợp khởi)');
    // nhật thần
    if (t.lamNhat) them(3, 'lâm nhật thần');
    else if (x.nhatPha) them(-3, 'hưu tù lại bị nhật thần xung (nhật phá)');
    else {
      if (x.amDong) them(1, 'vượng tướng được nhật thần xung (ám động)');
      if (t.nhat === 'sinh') them(2, 'được nhật thần sinh');
      if (t.nhat === 'dong' && !t.nhatXung) them(2, 'cùng hành với nhật thần (nhật phù)');
      if (t.nhat === 'khac') them(-2, 'bị nhật thần khắc');
      if (t.nhatHop && t.nhat !== 'khac' && !x.dong) them(1, 'tĩnh mà được nhật thần hợp (hợp khởi)');
      if (t.tenTruongSinh === 'Trường Sinh') them(1, 'trường sinh tại nhật');
      // mộ, tuyệt chỉ đáng lo khi hào đang yếu (ch. 30)
      if (t.tenTruongSinh === 'Mộ' && !t.nhatXung) them(khoe ? 0 : -2, khoe ? 'nhập mộ tại nhật nhưng đang có khí, không đáng lo' : 'hưu tù lại nhập mộ tại nhật');
      if (t.tenTruongSinh === 'Tuyệt' && !khoe) them(-1, 'suy mà lại tuyệt tại nhật');
    }
    if (biHopBan(x)) them(0, `động mà bị ${t.nhatHop ? 'nhật thần' : 'nguyệt kiến'} hợp giữ (hợp bán): tạm chưa tác động được, chờ lúc gặp xung`);
    if (x.nhapMo && x.nhapMo.dong.length) them(khoe ? 0 : -1, `nhập mộ ở hào ${x.nhapMo.dong.join(', ')} đang động${khoe ? ', nhưng đang có khí nên không đáng lo' : ''}`);
    // tuần không (ch. 26): vượng, động, được nhật thần hay hào động sinh phù thì không coi là không; hành bị tháng khắc mới là chân không
    if (t.tuanKhong) {
      if (x.dong) them(0, 'tuần không nhưng đang động: không coi là không');
      else if (vt) them(0, 'tuần không nhưng đang vượng tướng: không coi là không, ra khỏi tuần là dùng được');
      else if (tro) them(0, 'tuần không nhưng được nhật thần hay hào động sinh phù: không coi là không');
      else if (t.vuongSuy === 'Tử' || t.nguyetPha) them(-3, t.nguyetPha ? 'tuần không lại nguyệt phá: không thật' : 'tuần không lại bị tháng khắc (chân không)');
      else them(-2, 'tuần không, hưu tù không ai sinh phù: coi là không, chờ ra khỏi tuần và tới ngày điền thực');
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
      if (b.hoaMo) them(khoe ? 0 : -1, `hóa mộ (${tenChi(b.chi)})${khoe ? ' nhưng đang có khí, không đáng lo' : ''}`);
      if (b.hoaTuyet && !khoe) them(-1, `hóa tuyệt (${tenChi(b.chi)})`);
      if (b.phanNgam) them(-1, `hóa ${tenChi(b.chi)} hồi đầu xung (hào phản ngâm)`);
      if (b.phucNgam) them(0, 'phục ngâm: động mà chi không đổi');
      if (b.hoaHop && !b.hoiDauKhac) them(1, `hóa ${tenChi(b.chi)} hợp với mình (hóa phù)`);   // hợp mà lại khắc (Tý hóa Sửu) thì không coi là được phù
    }
    return ly;
  }
  const tong = ly => ly.reduce((s, l) => s + l.diem, 0);

  // Lực sáu hào: điểm cơ bản, rồi cộng trừ phần sinh khắc từ các hào động / ám động còn có lực.
  function chamSauHao(q) {
    // lượt 1 để biết hào động nào còn đủ lực tác động; lượt 2 chấm lại khi đã biết hào nào được hào động sinh
    const d1 = q.hao.map(x => tong(chamCoBan(x, false)));
    const tacDong = (y, j, d) => (y.dong || y.amDong) && d[j] > -2 && !biHopBan(y);   // hào động quá yếu hoặc bị hợp giữ thì không sinh khắc nổi ai
    const duocSinh = q.hao.map((x, i) => q.hao.some((y, j) => i !== j && tacDong(y, j, d1) && D.sinh(y.hanh, x.hanh)));
    const coBan = q.hao.map((x, i) => chamCoBan(x, duocSinh[i])), d0 = coBan.map(tong);
    return q.hao.map((x, i) => {
      const ly = coBan[i].slice(); let biKhac = false;
      q.hao.forEach((y, j) => {
        if (i === j || !tacDong(y, j, d0)) return;
        const k = y.dong ? 2 : 1, ten = `hào ${y.viTri} ${y.tenLucThan} ${y.dong ? 'động' : 'ám động'}`;
        if (D.sinh(y.hanh, x.hanh)) ly.push({ diem: k, chu: `được ${ten} sinh` });
        if (D.khac(y.hanh, x.hanh)) { ly.push({ diem: -k, chu: `bị ${ten} khắc` }); biKhac = true; }
      });
      const diem = tong(ly);
      return { viTri: x.viTri, diem, diemCoBan: d0[i], muc: xepMuc(diem), lyDo: ly, duocDongSinh: duocSinh[i], biDongKhac: biKhac, hopBan: biHopBan(x) };
    });
  }

  // Nguyên thần có sinh nổi Dụng thần không, Kỵ thần có khắc nổi không — theo hai danh sách của chương 10 (Nguyên thần Kỵ thần suy vượng).
  // vai: 'nguyen' | 'ky'. banDong: hào bạn cùng động (với Nguyên thần là Kỵ thần; với Kỵ thần là Cừu thần). nguyenDong: Nguyên thần có động không (chỉ dùng cho Kỵ thần).
  function xetLuc(x, l, vai, banDong, nguyenDong) {
    const t = x.trangThai, b = x.bien, huu = [], vo = [];
    const vt = laVuongTuong(x), tro = nhatTro(t) || l.duocDongSinh, sinhVuong = ['Trường Sinh', 'Đế Vượng'].includes(t.tenTruongSinh);
    const suy = !(vt || tro || sinhVuong), biKhac = t.nhat === 'khac' || t.vuongSuy === 'Tử' || l.biDongKhac;
    const nhapMo = (x.nhapMo.nhat || x.nhapMo.dong.length > 0 || (b && b.hoaMo)), khongPha = t.tuanKhong || t.nguyetPha;
    const hoaXau = b && (b.hoaTuyet || b.hoiDauKhac || b.trangThai.nguyetPha || b.phanNgam);
    if (vt || tro) huu.push('vượng tướng hoặc được nhật nguyệt, hào động sinh phù');
    if (b && (b.hoiDauSinh || b.hoaTien)) huu.push(b.hoiDauSinh ? 'động hóa hồi đầu sinh' : 'động hóa tiến thần');
    if (sinhVuong) huu.push(`${t.tenTruongSinh.toLowerCase()} tại nhật thần`);
    if (x.dong && banDong) huu.push(vai === 'nguyen' ? 'cùng động với Kỵ thần' : 'cùng động với Cừu thần');
    if (vt && x.dong && (t.tuanKhong || b.trangThai.tuanKhong)) huu.push('vượng mà động, dù lâm không hay hóa không vẫn có lực');
    if (suy && !x.dong) vo.push('hưu tù lại không động');
    if (x.dong && biKhac && (suy || vai === 'ky')) vo.push('động mà bị nhật nguyệt hay hào động khắc');
    if (vai === 'nguyen' ? suy && khongPha : !x.dong && khongPha) vo.push(vai === 'nguyen' ? 'hưu tù lại gặp tuần không, nguyệt phá' : 'tĩnh lại lâm tuần không, nguyệt phá');
    if (suy && nhapMo) vo.push('suy mà nhập mộ');
    if (suy && b && b.hoaThoai) vo.push('suy mà động hóa thoái thần');
    if (suy && t.tenTruongSinh === 'Tuyệt') vo.push('suy mà lại tuyệt tại nhật');
    if (hoaXau && (suy || vai === 'ky')) vo.push('động hóa tuyệt, hóa khắc, hóa phá hoặc hóa xung');
    const thamSinh = vai === 'ky' && x.dong && nguyenDong;
    if (thamSinh) vo.push('cùng động với Nguyên thần');
    const coLuc = !thamSinh && huu.length > 0 && huu.length > vo.length;
    return { hao: x.viTri, dong: !!x.dong, coLuc, huuLuc: huu, voLuc: vo };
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

  // Gợi ý ứng kỳ của Dụng thần (chi ngày / tháng dễ ứng nghiệm) — theo chương Ứng kỳ tổng chú.
  // c: { x: hào Dụng thần, dong, q, diem: lực Dụng thần, ketLuan: điểm nhận định, kyHai: hào Kỵ thần đang khắc được Dụng thần (hoặc null), theKhongNguyenDong: hào Nguyên thần động khi Thế tuần không }
  function goiYUngKy(c) {
    const x = c.x, q = c.q, t = x.trangThai, chiX = x.chi, kq = [], chi = new Set(), b = x.bien;
    const ten = (...ds) => { ds.forEach(v => chi.add(v)); return ds.map(tenChi).join(' hay '); };
    const chiHanh = hs => D.CHI.map((_, i) => i).filter(i => hs.includes(D.CHI_HANH[i]));
    const xung = v => D.LUC_XUNG[v], hop = v => D.LUC_HOP[v];
    if (t.tuanKhong) kq.push(`Dụng thần tuần không: chờ ra khỏi tuần ${q.canChi.tuanKhong.tuan.ten}, ứng vào ngày hoặc tháng ${ten(chiX)} (điền thực) hay ${ten(xung(chiX))} (xung không).`);
    if (t.nguyetPha) kq.push(`Dụng thần nguyệt phá: ứng vào ngày hoặc tháng ${ten(chiX)} (thực phá) hay ${ten(hop(chiX))} (hợp phá), hoặc khi qua khỏi tháng này.`);
    if (!t.lamNhat && !t.nhatXung && t.tenTruongSinh === 'Mộ') kq.push(`Dụng thần nhập mộ tại nhật: ứng lúc mộ bị xung mở, tức ngày hoặc tháng ${ten(xung(q.canChi.ngay.chi))}.`);
    if (x.nhapMo && x.nhapMo.dong.length) kq.push(`Dụng thần nhập mộ ở hào động: ứng lúc mộ bị xung mở, tức ngày hoặc tháng ${ten(xung(q.hao[x.nhapMo.dong[0] - 1].chi))}.`);
    if (b && b.hoaMo) kq.push(`Dụng thần hóa mộ: ứng lúc mộ bị xung mở, tức ngày hoặc tháng ${ten(xung(b.chi))}.`);
    if (b && b.hoaTuyet) kq.push(`Dụng thần hóa tuyệt: chờ lúc được sinh vượng, tức ngày hoặc tháng ${ten(...chiHanh([x.hanh, (x.hanh + 4) % 5]))}.`);
    if (t.nhatHop || t.nguyetHop || (b && b.hoaHop)) kq.push(`Dụng thần đang gặp hợp (nhật thần, nguyệt kiến hoặc hào biến hợp): ứng lúc hợp bị xung mở, tức ngày hoặc tháng ${ten(xung(chiX))}.`);
    if (b && b.hoaTien) kq.push(`Dụng thần hóa tiến thần: ứng vào ngày hoặc tháng ${ten(chiX)} (trị) hay ${ten(hop(chiX))} (hợp).`);
    if (b && b.hoaThoai) kq.push(`Dụng thần hóa thoái thần: kỵ gặp trị, gặp xung — việc lùi rõ vào ngày hoặc tháng ${ten(b.chi)} hay ${ten(xung(b.chi))}.`);
    if (c.diem >= 6) kq.push(`Dụng thần quá vượng: ứng lúc gặp mộ (${ten((12 - D.truongSinh(x.hanh, 0, q.tuyChon.thoTruongSinh) + 8) % 12)}) hay gặp xung (${ten(xung(chiX))}).`);
    if (c.diem <= -2 && !t.tuanKhong && !t.nguyetPha && !(b && b.hoaTuyet)) kq.push(`Dụng thần suy yếu: chờ lúc được sinh vượng, tức ngày hoặc tháng ${ten(...chiHanh([x.hanh, (x.hanh + 4) % 5]))}.`);
    if (!kq.length) kq.push(c.dong ? `Dụng thần động: thường ứng vào ngày hoặc tháng ${ten(chiX)} (trị) hay ${ten(hop(chiX))} (hợp).`
      : `Dụng thần tĩnh: thường ứng vào ngày hoặc tháng ${ten(chiX)} (trị) hay ${ten(xung(chiX))} (xung động).`);
    if (c.kyHai && c.ketLuan >= 1) kq.push(`Đại thể tốt nhưng Dụng thần đang bị Kỵ thần ${tenChi(c.kyHai.chi)} khắc: chờ lúc Kỵ thần bị chế, tức ngày hoặc tháng ${ten(xung(c.kyHai.chi))}.`);
    if (c.kyHai && c.ketLuan <= -2) kq.push(`Đại thể xấu, Dụng thần lại bị Kỵ thần khắc: đề phòng lúc Kỵ thần được sinh vượng, tức ngày hoặc tháng ${ten(...chiHanh([c.kyHai.hanh]))}.`);
    if (c.theKhongNguyenDong) kq.push(`Thế tuần không mà Nguyên thần động: ứng lúc Nguyên thần gặp trị, tức ngày hoặc tháng ${ten(c.theKhongNguyenDong.chi)}.`);
    kq.push('Việc gần thì ứng theo ngày, giờ; việc xa thì ứng theo tháng, năm.');
    return { loi: kq, chi: [...chi] };
  }

  // Ngày, tháng nên dè chừng cho việc đang hỏi: lúc Dụng thần bị khắc, bị giam (mộ) hay hết khí (tuyệt), và lúc Kỵ thần nắm lệnh.
  // LƯU Ý: đây là suy ra từ sinh khắc của quẻ, KHÔNG phải một chương của Tăng San Bốc Dịch (sách chỉ nói ứng kỳ: "kỵ trị kỵ xung" với thoái thần,
  // và "phòng lúc thần khắc được sinh" khi đại thể xấu). Cũng không phải phép chọn ngày (trạch nhật) dùng chung cho mọi việc.
  function ngayNenTranh(c) {
    const x = c.x, q = c.q, H = x.hanh, kq = [], chi = new Set(), ts = q.tuyChon.thoTruongSinh;
    const ten = ds => { ds.forEach(v => chi.add(v)); return ds.map(tenChi).join(', '); };
    const chiHanh = h => D.CHI.map((_, i) => i).filter(i => D.CHI_HANH[i] === h);
    const hKy = (H + 3) % 5, yeu = c.diem <= 0;
    kq.push(`Ngày, tháng ${ten(chiHanh(hKy))} (${tenHanh(hKy)}, hành của Kỵ thần) khắc Dụng thần ${tenHanh(H)}`
      + (c.kyCoLuc ? ': Kỵ thần trong quẻ đang có lực, gặp lúc nó nắm lệnh thì trở ngại nặng nhất.' : ': Kỵ thần trong quẻ không có lực nên chỉ cần dè chừng.'));
    const mo = (12 - D.truongSinh(H, 0, ts) + 8) % 12, tuyet = (12 - D.truongSinh(H, 0, ts) + 9) % 12;
    if (yeu) kq.push(`Dụng thần đang yếu: ngày, tháng ${ten([mo])} (mộ của ${tenHanh(H)}) và ${ten([tuyet])} (tuyệt) dễ làm việc bế tắc.`);
    if (yeu && !c.dong && !x.trangThai.tuanKhong) kq.push(`Dụng thần tĩnh mà yếu: ngày ${ten([D.LUC_XUNG[x.chi]])} xung nó thì dễ vỡ (hưu tù bị xung là phá), dù đó cũng là lúc việc lộ ra.`);
    const b = x.bien;
    if (b && b.hoaThoai) kq.push(`Dụng thần hóa thoái thần: kỵ ngày, tháng ${ten([b.chi, D.LUC_XUNG[b.chi]])}.`);
    if (!yeu) kq.push('Dụng thần đang có lực nên các ngày trên chỉ gây chậm trễ, không đến mức hỏng việc.');
    return { loi: kq, chi: [...chi] };
  }

  // Lục thú (tượng phụ): chỉ tả dáng vẻ, tính chất của việc; KHÔNG định cát hung và không cộng trừ vào nhận định (Tăng San Bốc Dịch ch. 18).
  // Thứ tự theo D.LUC_THU: Thanh Long, Chu Tước, Câu Trần, Đằng Xà, Bạch Hổ, Huyền Vũ. Lời tượng viết theo hiểu biết chung, chưa đối chiếu nguyên văn.
  const TUONG_THU = [
    { viec: 'việc có vẻ vui, danh chính ngôn thuận, hay dính tới hỷ sự, tiền của', minh: 'mình đang vui vẻ, hòa nhã, giữ thể diện', dong: 'biến chuyển mang tin vui, hỷ sự', ky: 'trở ngại đến từ ham vui, tửu sắc, hoặc vui quá hóa hỏng' },
    { viec: 'việc dính tới lời nói, giấy tờ, tin tức, tranh luận', minh: 'mình nóng ruột, nói nhiều, đang chờ tin', dong: 'có tin tức, văn thư, lời qua tiếng lại', ky: 'trở ngại đến từ khẩu thiệt, thị phi, giấy tờ' },
    { viec: 'việc chậm, ì, hay dính tới đất đai, nhà cửa, việc cũ', minh: 'mình chậm chắc, do dự, đang bị ràng buộc', dong: 'có vướng mắc kéo dài, chuyện đất đai hoặc công quyền', ky: 'trở ngại đến từ sự trì trệ, thủ tục, tranh chấp đất đai' },
    { viec: 'việc quanh co, hư hư thực thực, nhiều lo nghĩ', minh: 'mình đa nghi, bất an, hay nghĩ quẩn', dong: 'có chuyện kinh sợ, kỳ lạ, vướng víu khó gỡ', ky: 'trở ngại đến từ lo sợ hão, dối trá, dây dưa' },
    { viec: 'việc gấp và gắt, dễ dính tới va chạm, bệnh tật, tang thương', minh: 'mình cứng rắn, nóng nảy, dễ làm quá tay', dong: 'biến chuyển nhanh và mạnh, đề phòng thương tổn, tang sự', ky: 'trở ngại hung và đến nhanh: tai nạn, bệnh tật, tranh đấu' },
    { viec: 'việc có phần khuất tất, kín đáo, chưa minh bạch', minh: 'mình giấu ý, tính toán ngầm, hoặc đang mờ mịt', dong: 'có chuyện ám muội, đề phòng mất mát, lừa gạt', ky: 'trở ngại đến từ trộm cắp, lừa dối, tiểu nhân ngầm hại' },
  ];
  // Lục thú gặp lục thân: [thú, lục thân, loại, lời]
  const THU_THAN = [
    [0, TAI, 'tot', 'tiền của đến trong vui vẻ, chính đáng'], [0, TT, 'tot', 'phúc lộc, vui về con cháu; xem bệnh là gặp thuốc hay thầy giỏi'], [0, QUAN, 'tot', 'hỷ sự về công danh, chức vị'],
    [1, QUAN, 'xau', 'khẩu thiệt, kiện tụng, rắc rối giấy tờ với cửa quan'], [1, PM, 'thuong', 'văn thư, tin tức, giấy tờ đang chuyển'],
    [2, QUAN, 'thuong', 'vướng công quyền, đất đai; bệnh thì dây dưa lâu khỏi'],
    [3, QUAN, 'xau', 'kinh sợ, ác mộng, chuyện quái lạ, lo âu triền miên'],
    [4, QUAN, 'xau', 'hung: đề phòng bệnh nặng, thương tích, tang sự, hình phạt'], [4, HD, 'xau', 'tranh đoạt gay gắt, phá tài'], [4, PM, 'thuong', 'đề phòng việc buồn về bề trên, hư hỏng nhà xe'],
    [5, QUAN, 'xau', 'đề phòng trộm cắp, kẻ gian, việc ám muội'], [5, TAI, 'thuong', 'tiền của khuất tất hoặc dễ hao ngầm'], [5, HD, 'xau', 'đề phòng bị lừa, mất của vì người quen'],
  ];
  // c: { q, dungHao, phuc, the, kyHao: hào Kỵ thần có lực (hoặc null), laBenh, dungLaLucThan: Dụng thần chọn theo lục thân (không phải Thế / Ứng) }
  function xetLucThu(c) {
    const q = c.q, loi = [], noi = (loai, chu) => loi.push({ loai, chu }), daNoi = new Set();
    const dung = c.phuc ? null : c.dungHao, ten = x => x.tenLucThu, T = x => TUONG_THU[x.lucThu];
    if (dung) { noi('thuong', `${ten(dung)} lâm Dụng thần (hào ${dung.viTri}): ${T(dung).viec}.`); daNoi.add(dung.viTri); }
    else noi('thuong', `Dụng thần đang phục nên không mang lục thú; phi thần hào ${c.phuc.phi} lâm ${ten(q.hao[c.phuc.phi - 1])}: bề ngoài ${T(q.hao[c.phuc.phi - 1]).viec}.`);
    if (!daNoi.has(c.the.viTri)) { noi('thuong', `${ten(c.the)} lâm Thế (hào ${c.the.viTri}): ${T(c.the).minh}.`); daNoi.add(c.the.viTri); }
    else noi('thuong', `Dụng thần cũng là hào Thế: ${T(c.the).minh}.`);
    if (c.kyHao && !daNoi.has(c.kyHao.viTri)) { noi('thuong', `${ten(c.kyHao)} lâm Kỵ thần (hào ${c.kyHao.viTri} ${c.kyHao.tenLucThan}): ${T(c.kyHao).ky}.`); daNoi.add(c.kyHao.viTri); }
    for (const x of q.hao) if ((x.dong || x.amDong) && !daNoi.has(x.viTri)) noi('thuong', `Hào ${x.viTri} ${x.tenLucThan} ${x.dong ? 'động' : 'ám động'} lâm ${ten(x)}: ${T(x).dong}.`);
    // lục thú gặp lục thân: xét hào động, ám động, Dụng thần; xem bệnh, xem thọ thì xét thêm mọi hào Quan Quỷ
    for (const x of q.hao) {
      if (!(x.dong || x.amDong || x === dung || (c.laBenh && x.lucThan === QUAN))) continue;
      const m = THU_THAN.find(v => v[0] === x.lucThu && v[1] === x.lucThan);
      // lục thân đang được cầu (Dụng thần chọn theo lục thân) thì không đọc theo nghĩa xấu của nó, ví dụ cầu công danh mà Chu Tước lâm Quan Quỷ
      if (m && !(x === dung && c.dungLaLucThan && m[2] === 'xau')) noi(m[2], `${ten(x)} lâm ${x.tenLucThan} (hào ${x.viTri}${x.dong ? ', động' : x.amDong ? ', ám động' : ', tĩnh'}): ${m[3]}${x.dong || x.amDong ? '' : ' — hào tĩnh nên mới là dấu hiệu'}.`);
    }
    return loi;
  }

  // Bản mệnh người hỏi: địa chi năm sinh (tuổi) đem so với quẻ, với năm tháng ngày gieo, hào động và Dụng thần.
  // LƯU Ý: phép tham khảo thêm theo cách dùng chung của Bốc Phệ, CHƯA đối chiếu Tăng San Bốc Dịch (sách lấy Dụng thần làm chính);
  // vì vậy KHÔNG cộng trừ vào nhận định chung. c: { q, luc, nam: năm sinh âm lịch, dungHao, laBenh }
  function xetBanMenh(c) {
    const q = c.q, cc = q.canChi, nam = c.nam, can = ((nam - 4) % 10 + 10) % 10, M = ((nam - 4) % 12 + 12) % 12, hM = D.CHI_HANH[M], tuoi = tenChi(M);
    const loi = [], noi = (loai, chu) => loi.push({ loai, chu });
    const cXung = D.LUC_XUNG[M], cHop = D.LUC_HOP[M], lucCua = x => c.luc[x.viTri - 1];
    // 1. hào mang chi của tuổi
    const ds = q.hao.filter(x => x.chi === M);
    for (const x of ds) {
      const l = lucCua(x), t = x.trangThai, b = x.bien, xau = [];
      if (t.tuanKhong) xau.push('lâm tuần không'); if (t.nguyetPha) xau.push('bị nguyệt phá'); if (x.nhatPha) xau.push('bị nhật phá');
      if (x.nhapMo.nhat || x.nhapMo.dong.length) xau.push('nhập mộ');
      if (b && b.hoiDauKhac) xau.push('động hóa hồi đầu khắc'); if (b && b.hoaMo) xau.push('hóa mộ'); if (b && b.hoaTuyet) xau.push('hóa tuyệt');
      const loai = l.diem <= -2 || xau.length ? 'xau' : l.diem >= 1 ? 'tot' : 'thuong';
      noi(loai, `Bản mệnh ${tuoi} hiện ở hào ${x.viTri} (${x.tenLucThan}${x.the ? ', trì Thế' : x.ung ? ', lâm Ứng' : ''}), ${x.dong ? 'đang động' : x.amDong ? 'ám động' : 'tĩnh'}, lực ${l.muc}${xau.length ? '; ' + xau.join(', ') : ''}: `
        + (loai === 'tot' ? 'gốc của người hỏi vững, đủ sức theo việc.' : loai === 'xau' ? 'gốc của người hỏi đang kém, nên giữ mình, không nên cố quá sức.' : 'gốc của người hỏi ở mức bình thường.')
        + (x.the ? ' Thế trì bản mệnh: việc gắn chặt với chính mình.' : ''));
    }
    if (!ds.length) {
      const bien = q.hao.filter(x => x.bien && x.bien.chi === M).map(x => x.viTri), phuc = q.hao.filter(x => x.phucThan && x.phucThan.chi === M).map(x => x.viTri);
      noi('thuong', `Bản mệnh ${tuoi} không hiện ở quẻ chủ` + (bien.length ? `, chỉ hiện ở hào biến của hào ${bien.join(', ')}` : '') + (phuc.length ? `${bien.length ? ' và' : ','} phục dưới hào ${phuc.join(', ')}` : '')
        + ': chỉ xét bản mệnh với năm tháng ngày và các hào động.');
    }
    // 2. Thái Tuế (năm gieo), nguyệt kiến, nhật thần, tuần không
    if (cc.nam.chi === M) noi('thuong', `Năm gieo quẻ là năm ${tuoi}, đúng năm tuổi của người hỏi (bản mệnh trị Thái Tuế): năm nhiều việc động đến thân, nên thận trọng việc lớn.`);
    else if (cc.nam.chi === cXung) noi('xau', `Thái Tuế ${tenChi(cc.nam.chi)} xung bản mệnh ${tuoi}: năm nay người hỏi dễ gặp xáo trộn, đổi dời.`);
    const voi = (ten, chi, khiXung) => {
      const qh = D.quanHe(D.CHI_HANH[chi], hM), n = `${ten} ${tenChi(chi)}`;
      if (chi === M) noi('tot', `${n} trùng bản mệnh: bản mệnh đang nắm lệnh, có khí.`);
      else if (chi === cXung) noi('xau', `${n} xung bản mệnh ${tuoi}: ${khiXung}`);
      else if (chi === cHop) noi('tot', `${n} hợp bản mệnh ${tuoi}: người hỏi được thời nâng đỡ.`);
      else if (qh === 'sinh') noi('tot', `${n} (${tenHanh(D.CHI_HANH[chi])}) sinh bản mệnh ${tuoi} (${tenHanh(hM)}).`);
      else if (qh === 'khac') noi('xau', `${n} (${tenHanh(D.CHI_HANH[chi])}) khắc bản mệnh ${tuoi} (${tenHanh(hM)}): người hỏi đang chịu sức ép của thời.`);
      else if (qh === 'dong') noi('tot', `${n} cùng hành ${tenHanh(hM)} với bản mệnh ${tuoi}: bản mệnh được phù trợ.`);
    };
    voi('Nguyệt kiến', cc.thang.chi, 'trong tháng này người hỏi dễ hao tổn, không nên mạo hiểm.');
    voi('Nhật thần', cc.ngay.chi, 'lòng người hỏi đang bị khuấy động, khó yên.');
    if (cc.tuanKhong.chi.includes(M)) noi('xau', `Bản mệnh ${tuoi} rơi vào tuần không (tuần ${cc.tuanKhong.tuan.ten}): người hỏi lòng chưa quyết hoặc sức chưa tới; rõ hơn khi ra khỏi tuần.`);
    // 3. hào động, ám động còn lực tác động lên bản mệnh
    const tac = q.hao.filter(y => (y.dong || y.amDong) && y.chi !== M && lucCua(y).diemCoBan > -2 && !lucCua(y).hopBan), goi = y => `hào ${y.viTri} ${y.tenLucThan} ${tenChi(y.chi)}`;
    const nhomTac = (f, loai, chu) => { const l = tac.filter(f); if (l.length) { const t = l.map(goi).join(', '); noi(loai, `${t[0].toUpperCase() + t.slice(1)} động ${chu}`); } };
    const laXung = y => y.chi === cXung, laHop = y => y.chi === cHop;
    nhomTac(laXung, 'xau', `xung bản mệnh ${tuoi}: có việc hoặc người thuộc ${[...new Set(tac.filter(laXung).map(y => y.tenLucThan))].join(', ')} làm người hỏi chao đảo.`);
    nhomTac(laHop, 'tot', `hợp bản mệnh ${tuoi}: có sự gắn bó, níu giữ với người hỏi.`);
    nhomTac(y => !laXung(y) && !laHop(y) && D.khac(y.hanh, hM), 'xau', `khắc bản mệnh ${tuoi} (${tenHanh(hM)}): gây hại cho người hỏi.`);
    nhomTac(y => !laXung(y) && !laHop(y) && D.sinh(y.hanh, hM), 'tot', `sinh bản mệnh ${tuoi} (${tenHanh(hM)}): trợ giúp cho người hỏi.`);
    // 4. Dụng thần với bản mệnh
    const x = c.dungHao, H = x.hanh, tenD = `Dụng thần ${tenChi(x.chi)}`;
    if (x.chi === M) noi('thuong', 'Dụng thần mang đúng chi của bản mệnh: việc hỏi gắn liền với thân người hỏi.');
    else if (x.chi === cHop) noi('tot', `${tenD} hợp bản mệnh ${tuoi}: việc hợp với người hỏi.`);
    else if (x.chi === cXung) noi('xau', `${tenD} xung bản mệnh ${tuoi}: việc trái với người hỏi, được cũng khó giữ.`);
    else if (D.sinh(H, hM)) noi('tot', `${tenD} (${tenHanh(H)}) sinh bản mệnh ${tuoi} (${tenHanh(hM)}): việc có lợi cho người hỏi.`);
    else if (D.khac(H, hM)) noi('xau', `${tenD} (${tenHanh(H)}) khắc bản mệnh ${tuoi} (${tenHanh(hM)}): việc gây áp lực lên người hỏi.`);
    else if (D.sinh(hM, H)) noi('thuong', `Bản mệnh ${tuoi} (${tenHanh(hM)}) sinh ${tenD} (${tenHanh(H)}): người hỏi phải bỏ công sức cho việc này.`);
    else if (D.khac(hM, H)) noi('thuong', `Bản mệnh ${tuoi} (${tenHanh(hM)}) khắc ${tenD} (${tenHanh(H)}): người hỏi nắm được việc nhưng vất vả.`);
    else noi('thuong', `${tenD} cùng hành ${tenHanh(H)} với bản mệnh ${tuoi}.`);
    if (c.laBenh && loi.some(l => l.loai === 'xau')) noi('xau', 'Xem bệnh, xem thọ thì cổ pháp coi trọng bản mệnh: bản mệnh đang có điểm xấu nêu trên nên cần thận trọng hơn.');
    return { nam, can, chi: M, hanh: hM, ten: D.CAN[can] + ' ' + tuoi, loi };
  }

  // Luận quẻ. q: object của LHChart.anQue; maLoaiViec: một `ma` trong LOAI_VIEC; tuy.namSinh: năm sinh âm lịch của người hỏi (không bắt buộc).
  function luan(q, maLoaiViec, tuy = {}) {
    const viec = LOAI_VIEC.find(v => v.ma === maLoaiViec);
    if (!viec) throw new Error('Chưa chọn loại việc');
    const luc = chamSauHao(q), cung = q.queChu.hanhCung, the = q.hao[q.queChu.the - 1], ung = q.hao[q.queChu.ung - 1];
    const loi = [], noi = (loai, chu) => loi.push({ loai, chu });
    const lucCua = x => luc[x.viTri - 1];

    // ── Dụng thần ──
    let dungHao, phuc = null, dungKieu = typeof viec.dung === 'number' ? 'lucThan' : viec.dung, dsKhac = [], lyDoChon = '';
    if (dungKieu === 'the') dungHao = the;
    else if (dungKieu === 'ung') dungHao = ung;
    else {
      const ds = q.hao.filter(x => x.lucThan === viec.dung);
      if (ds.length) {
        // Dụng thần hiện hai nơi (ch. 32). Dã Hạc nghiệm: bỏ hào không không mà dùng hào tuần không, bỏ hào không phá mà dùng hào nguyệt phá
        // (việc ứng ở chỗ không, chỗ phá). Không có hào nào như thế thì theo cổ pháp: bỏ tĩnh dùng động, bỏ hưu tù dùng vượng tướng.
        const khongPha = x => (x.trangThai.tuanKhong || x.trangThai.nguyetPha ? 1 : 0);
        ds.sort((a, b) => (khongPha(b) - khongPha(a)) || (b.dong - a.dong) || (lucCua(b).diem - lucCua(a).diem));
        dungHao = ds[0]; dsKhac = ds.slice(1).map(x => x.viTri);
        if (ds.length > 1) lyDoChon = khongPha(ds[0]) > khongPha(ds[1]) ? `đang ${ds[0].trangThai.tuanKhong ? 'tuần không' : 'nguyệt phá'} (theo nghiệm của Dã Hạc: việc ứng ở chỗ không, chỗ phá)`
          : ds[0].dong && !ds[1].dong ? 'đang động' : 'vượng hơn';
      } else {
        // Phục thần (ch. 28): 6 trường hợp dùng được, 5 trường hợp vô dụng
        const phi = q.hao.find(x => x.phucThan && x.phucThan.lucThan === viec.dung), P = phi.phucThan, tp = P.trangThai, tf = phi.trangThai, lf = lucCua(phi);
        const tacNhan = q.hao.filter(y => y !== phi && (y.dong || y.amDong) && lucCua(y).diemCoBan > -2 && !lucCua(y).hopBan);
        const duocDongSinh = tacNhan.some(y => D.sinh(y.hanh, P.hanh)), ts = chi => D.truongSinh(P.hanh, chi, q.tuyChon.thoTruongSinh);
        const ly = chamCoBan(P, duocDongSinh), dungDuoc = [], voDung = [];
        const pVT = laVuongTuong(P), fVT = laVuongTuong(phi);
        if (nhatTro(tp) || tp.vuongSuy === 'Tướng' || tp.lamNguyet) dungDuoc.push('được nhật nguyệt sinh phù');
        if (pVT) dungDuoc.push('vượng tướng');
        if (D.sinh(phi.hanh, P.hanh)) { dungDuoc.push('được phi thần sinh'); ly.push({ diem: 1, chu: `được phi thần (hào ${phi.viTri}) sinh` }); }
        if (duocDongSinh) { dungDuoc.push('được hào động sinh'); ly.push({ diem: 1, chu: 'được hào động sinh' }); }
        if (tf.nguyetPha || tf.nhatXung || tf.nhat === 'khac' || tf.vuongSuy === 'Tử' || lf.biDongKhac || tacNhan.some(y => D.LUC_XUNG[y.chi] === phi.chi)) { dungDuoc.push('phi thần bị nhật nguyệt hay hào động xung khắc'); ly.push({ diem: 1, chu: 'phi thần bị xung khắc nên phục thần dễ ra' }); }
        if (tf.tuanKhong || tf.nguyetPha || !fVT || ['Mộ', 'Tuyệt'].includes(tf.tenTruongSinh)) { dungDuoc.push('phi thần không, phá, hưu tù hoặc mộ tuyệt'); ly.push({ diem: 1, chu: 'phi thần yếu (không, phá, hưu tù hoặc mộ tuyệt)' }); }
        if (!pVT && !nhatTro(tp)) voDung.push('hưu tù vô khí');
        if (tp.nguyetPha || tp.nhatXung || tp.nhat === 'khac' || tp.vuongSuy === 'Tử') voDung.push('bị nhật nguyệt xung khắc');
        if (D.khac(phi.hanh, P.hanh) && fVT) { voDung.push('bị phi thần vượng tướng khắc'); ly.push({ diem: -2, chu: `bị phi thần (hào ${phi.viTri}) vượng tướng khắc` }); }
        if ([8, 9].includes(ts(q.canChi.ngay.chi)) || [8, 9].includes(ts(q.canChi.thang.chi)) || [8, 9].includes(ts(phi.chi))) { voDung.push('mộ tuyệt tại nhật nguyệt hoặc tại phi thần'); if ([8, 9].includes(ts(phi.chi))) ly.push({ diem: -1, chu: 'mộ tuyệt tại phi thần' }); }
        if (!pVT && !nhatTro(tp) && (tp.tuanKhong || tp.nguyetPha)) voDung.push('hưu tù lại gặp tuần không, nguyệt phá');
        ly.push({ diem: -1, chu: 'đang phục, chưa xuất hiện' });
        // Quẻ không có Dụng thần mà nguyệt kiến hoặc nhật thần chính là Dụng thần thì dùng luôn, không cần tìm phục thần (chương Nguyệt tướng)
        const nn = [['nguyệt kiến', q.canChi.thang.chi], ['nhật thần', q.canChi.ngay.chi]].filter(v => D.lucThan(cung, D.CHI_HANH[v[1]]) === viec.dung);
        if (nn.length) ly.push({ diem: 3, chu: `${nn.map(v => v[0] + ' ' + tenChi(v[1])).join(', ')} chính là ${P.tenLucThan}` });
        phuc = { phi: phi.viTri, lyDo: ly, dungDuoc, voDung, coDung: dungDuoc.length > voDung.length, nhatNguyet: nn };
        dungHao = P;
      }
    }
    const dungDiem = phuc ? tong(phuc.lyDo) : lucCua(dungHao).diem, dungLy = phuc ? phuc.lyDo : lucCua(dungHao).lyDo;
    const H = dungHao.hanh;
    const dungThan = {
      kieu: dungKieu, lucThan: dungHao.lucThan, tenLucThan: dungHao.tenLucThan, can: dungHao.can, chi: dungHao.chi, hanh: H, ten: dungHao.ten,
      hao: phuc ? null : dungHao.viTri, phucDuoiHao: phuc ? phuc.phi : null, haoKhac: dsKhac,
      dong: !phuc && dungHao.dong, diem: dungDiem, muc: xepMuc(dungDiem), lyDo: dungLy,
      phucThan: phuc && { coDung: phuc.coDung, dungDuoc: phuc.dungDuoc, voDung: phuc.voDung },
    };
    const viTriDung = phuc ? `phục dưới hào ${phuc.phi}` : `ở hào ${dungHao.viTri}`;
    noi(dungDiem >= 1 ? 'tot' : dungDiem <= -2 ? 'xau' : 'thuong',
      `Dụng thần là ${dungKieu === 'the' ? 'hào Thế' : dungKieu === 'ung' ? 'hào Ứng' : dungHao.tenLucThan}: ${dungHao.ten} (${tenHanh(H)}) ${viTriDung}`
      + `${!phuc && dungHao.the && dungKieu === 'lucThan' ? ', trì Thế' : ''}${dungThan.dong ? ', đang động' : ''}. Lực ${dungThan.muc}: ${dungLy.map(l => l.chu).join('; ')}.`);
    if (dsKhac.length) noi('thuong', `Quẻ có ${dsKhac.length + 1} hào ${dungHao.tenLucThan}; lấy hào ${dungHao.viTri} vì ${lyDoChon} (hào còn lại: ${dsKhac.join(', ')}).`);
    if (phuc) {
      if (phuc.nhatNguyet.length) noi('tot', `Quẻ không hiện ${dungHao.tenLucThan} nhưng ${phuc.nhatNguyet.map(v => v[0] + ' ' + tenChi(v[1])).join(' và ')} chính là ${dungHao.tenLucThan}: lấy luôn làm Dụng thần, đang nắm lệnh nên có lực, không cần chờ phục thần.`);
      noi(phuc.coDung ? 'thuong' : 'xau', `Dụng thần không hiện trong quẻ, phải xét phục thần dưới hào ${phuc.phi}. `
        + (phuc.coDung ? `Phục thần dùng được (${phuc.dungDuoc.join('; ')})${phuc.voDung.length ? `, dù còn ${phuc.voDung.join('; ')}` : ''}: việc còn ẩn nhưng rồi sẽ lộ ra.`
          : `Phục thần khó dùng (${phuc.voDung.join('; ') || 'không được ai sinh trợ'})${phuc.dungDuoc.length ? `, tuy có ${phuc.dungDuoc.join('; ')}` : ''}: việc khó thành.`));
    }

    // ── Nguyên thần (sinh Dụng), Kỵ thần (khắc Dụng), Cừu thần (khắc Nguyên, sinh Kỵ) ──
    const nguyen = nhom(q, luc, (H + 4) % 5, cung), ky = nhom(q, luc, (H + 3) % 5, cung), cuu = nhom(q, luc, (H + 2) % 5, cung);
    const noiHao = g => (g.hao.length ? `${g.tenLucThan} (${tenHanh(g.hanh)}, hào ${g.hao.join(', ')})` : `${g.tenLucThan} (${tenHanh(g.hanh)})`);
    // có lực hay không: xét từng hào theo hai danh sách của chương 10, lấy hào tiêu biểu (ưu tiên hào có lực, rồi hào động)
    const xetNhom = (g, vai, banDong) => {
      g.xet = g.hao.map(v => xetLuc(q.hao[v - 1], luc[v - 1], vai, banDong, nguyen.dong.length > 0));
      const tb = g.xet.slice().sort((a, b) => (b.coLuc - a.coLuc) || (b.dong - a.dong))[0];
      g.coLuc = !!tb && tb.coLuc; g.tieuBieu = tb ? tb.hao : null;
      return tb;
    };
    const xN = xetNhom(nguyen, 'nguyen', ky.dong.length > 0), xK = xetNhom(ky, 'ky', cuu.dong.length > 0), xC = xetNhom(cuu, 'ky', false);
    const nguyenDong = nguyen.coLuc && xN.dong, kyDong = ky.coLuc && xK.dong, cuuDong = cuu.coLuc && xC.dong;
    const thamSinh = ky.dong.length > 0 && nguyen.dong.length > 0;   // Kỵ thần và Nguyên thần cùng động: Kỵ sinh Nguyên, Nguyên sinh Dụng
    const vi = (ds, truoc = ': ') => (ds.length ? truoc + ds.join('; ') : '');
    if (!nguyen.hao.length) noi('thuong', `Nguyên thần ${noiHao(nguyen)} không hiện trong quẻ: Dụng thần thiếu nguồn sinh.`);
    else if (nguyenDong) noi('tot', `Nguyên thần ${noiHao(nguyen)} động và có lực, sinh cho Dụng thần: việc có gốc, có người hoặc điều kiện trợ giúp${vi(xN.huuLuc, ' — ')}.`);
    else if (nguyen.coLuc) noi('tot', `Nguyên thần ${noiHao(nguyen)} tĩnh nhưng có lực${vi(xN.huuLuc, ' (')}): vẫn sinh được Dụng thần, rõ hơn khi nó động hoặc tới ngày trị.`);
    else noi('thuong', `Nguyên thần ${noiHao(nguyen)} không có lực${vi(xN.voLuc, ' (')}${xN.voLuc.length ? ')' : ''}: không sinh nổi Dụng thần.`);
    if (!ky.hao.length) noi('tot', `Kỵ thần ${noiHao(ky)} không hiện trong quẻ.`);
    else if (thamSinh) noi('tot', `Kỵ thần ${noiHao(ky)} động nhưng Nguyên thần cũng động: Kỵ sinh Nguyên, Nguyên sinh Dụng (tham sinh quên khắc), thành ra có lợi.`);
    else if (kyDong) noi('xau', `Kỵ thần ${noiHao(ky)} động và có lực, khắc Dụng thần: đây là chỗ cản trở chính${vi(xK.huuLuc, ' — ')}.`);
    else if (ky.coLuc) noi('xau', `Kỵ thần ${noiHao(ky)} tĩnh nhưng có lực${vi(xK.huuLuc, ' (')}): vẫn khắc được Dụng thần, nặng lên khi nó động hoặc tới ngày trị.`);
    else noi('tot', `Kỵ thần ${noiHao(ky)} không hại được Dụng thần${vi(xK.voLuc, ' (')}${xK.voLuc.length ? ')' : ''}.`);
    if (cuuDong) noi('xau', `Cừu thần ${noiHao(cuu)} động và có lực: khắc Nguyên thần và tiếp sức cho Kỵ thần.`);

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
    const duLuc = x => lucCua(x).diemCoBan > -2 && !lucCua(x).hopBan;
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
          + (lucCua(y).hopBan ? ' Nhưng hào này đang bị nhật nguyệt hợp giữ (hợp bán), chưa tác động được cho tới khi gặp xung.' : yeu ? ' Nhưng hào này đang quá yếu nên sinh khắc không đáng kể.' : ''),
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
    // phản ngâm, phục ngâm (ch. 25)
    const quai = o => [o.noi && 'nội', o.ngoai && 'ngoại'].filter(Boolean).join(' và ');
    if (q.phanNgam.noi || q.phanNgam.ngoai) noi('xau', `Quẻ phản ngâm ở ${quai(q.phanNgam)} quái: việc lật đi lật lại, thành rồi bại, bại rồi thành`
      + `${q.phanNgam.noi ? '; phía mình, trong nhà không yên' : ''}${q.phanNgam.ngoai ? '; bên ngoài, phía người không yên' : ''}.`);
    if (q.phucNgam.noi || q.phucNgam.ngoai) noi(dungDiem >= 1 ? 'thuong' : 'xau', `Quẻ phục ngâm ở ${quai(q.phucNgam)} quái: động mà như không động, việc trì trệ`
      + `${q.phucNgam.noi ? ', lòng mình không toại' : ''}${q.phucNgam.ngoai ? ', bên ngoài không yên' : ''}; ${dungDiem >= 1 ? 'Dụng thần còn vượng nên chờ năm tháng xung khai' : 'Dụng thần lại yếu nên dễ u uất, khó thành'}.`);
    if (!phuc && dungHao.bien && dungHao.bien.phanNgam) noi('xau', `Dụng thần động hóa ${tenChi(dungHao.bien.chi)} hồi đầu xung (hào phản ngâm): việc dễ lật ngược, được rồi lại mất.`);
    if (!phuc && dungHao.bien && dungHao.bien.phucNgam) noi('thuong', 'Dụng thần phục ngâm: động mà chi không đổi, loay hoay tại chỗ.');
    const soDong = q.hao.filter(x => x.dong).length;
    if (!soDong) noi('thuong', 'Quẻ tĩnh: không hào nào động, việc chưa chuyển; xét Dụng thần với nhật nguyệt là chính.');
    else if (soDong >= 4) noi('thuong', `Quẻ có ${soDong} hào động (loạn động): việc rối, nhiều biến đổi, khó định.`);
    for (const t of q.tamHop) {
      const qh = D.quanHe(t.hanh, H);
      const y = qh === 'dong' ? 'chính là cục của Dụng thần, trợ lực lớn' : qh === 'sinh' ? 'sinh Dụng thần' : qh === 'khac' ? 'khắc Dụng thần' : qh === 'duocSinh' ? 'làm hao khí Dụng thần' : 'bị Dụng thần khắc';
      noi(qh === 'dong' || qh === 'sinh' ? 'tot' : qh === 'khac' ? 'xau' : 'thuong', `Có tam hợp ${t.ten}${t.coHaoTinh ? ' (còn chờ hào tĩnh)' : ''}: ${y}.`);
    }
    if (viec.ghiChu) noi('thuong', viec.ghiChu);

    // ── Kết luận: lực Dụng thần, cộng trừ theo Nguyên / Kỵ / Cừu thần có lực hay không và lực hào Thế ──
    let diem = dungDiem;
    if (nguyen.coLuc) diem += nguyenDong ? 2 : 1;
    if (thamSinh) diem += 1; else if (ky.coLuc) diem += kyDong ? -3 : -1;
    if (cuuDong && !thamSinh) diem -= 1;
    diem += diemTienThoai;   // Nguyên thần tiến / Kỵ thần thoái thì cộng, ngược lại thì trừ (tiến thoái của chính Dụng thần đã tính trong lực hào)
    if (dungKieu !== 'the') diem += lucThe.diem >= 4 ? 1 : lucThe.diem <= -4 ? -1 : 0;
    const KL = [[4, 'Thuận lợi'], [1, 'Tương đối thuận'], [-1, 'Còn giằng co, chưa rõ'], [-3, 'Khó'], [-Infinity, 'Bất lợi']];
    const ketLuan = { diem, ten: KL.find(k => diem >= k[0])[1], loai: diem >= 1 ? 'tot' : diem <= -2 ? 'xau' : 'thuong' };
    const uk = goiYUngKy({
      x: dungHao, dong: dungThan.dong, q, diem: dungDiem, ketLuan: diem,
      kyHai: ky.coLuc && !thamSinh ? q.hao[ky.tieuBieu - 1] : null,
      theKhongNguyenDong: the.trangThai.tuanKhong && nguyenDong ? q.hao[nguyen.tieuBieu - 1] : null,
    });
    const tranh = ngayNenTranh({ x: dungHao, dong: dungThan.dong, q, diem: dungDiem, kyCoLuc: ky.coLuc && !thamSinh });

    // ── Thọ nguyên: đọc riêng cho việc xem thọ của bản thân (Thế là thân mình, Nguyên thần là nguồn nuôi thọ, Quan Quỷ là bệnh, Tử Tôn là phúc thần) ──
    // Chỉ nói gốc thọ vững hay yếu và lúc nên giữ gìn; cố ý KHÔNG suy số tuổi hay năm mất. Viết theo hiểu biết chung, chưa đối chiếu chương Thọ nguyên của sách.
    let thoNguyen = null;
    if (viec.ma === 'thoNguyen') {
      const tl = [], n2 = (loai, chu) => tl.push({ loai, chu }), t = the.trangThai, bt = the.bien, dT = lucThe.diem;
      const MT = [[4, 'Gốc thọ vững'], [1, 'Gốc thọ khá'], [-1, 'Gốc thọ trung bình, cần giữ gìn'], [-Infinity, 'Gốc thọ yếu, cần chăm sóc sức khỏe kỹ']];
      n2(dT >= 1 ? 'tot' : dT <= -2 ? 'xau' : 'thuong', `Hào Thế ${the.ten} (${tenHanh(H)}) là thân mình, lực ${lucThe.muc}: `
        + (dT >= 1 ? 'khí lực đầy, nền sức khỏe tốt.' : dT <= -2 ? 'khí lực kém, thân thể dễ suy, cần bồi dưỡng.' : 'khí lực vừa phải.'));
      if (!nguyen.hao.length) n2('thuong', `Nguyên thần ${noiHao(nguyen)} không hiện: thiếu nguồn nuôi dưỡng lâu dài, sức khỏe trông vào việc tự giữ gìn.`);
      else if (nguyen.coLuc) n2('tot', `Nguyên thần ${noiHao(nguyen)} có lực${nguyenDong ? ' và đang động' : ''}: nguồn nuôi thọ còn dồi dào, có bệnh cũng dễ hồi phục.`);
      else n2('thuong', `Nguyên thần ${noiHao(nguyen)} không có lực: nguồn nuôi thọ mỏng, hồi phục chậm.`);
      if (kyDong && !thamSinh) n2('xau', `Kỵ thần ${noiHao(ky)} động và có lực, khắc Thế: có điều đang bào mòn sức khỏe, nên tìm ra và trừ sớm.`);
      if (t.tuanKhong) n2('xau', 'Thế lâm tuần không: tinh thần trống trải, sức chưa thực; rõ hơn khi ra khỏi tuần.');
      if (t.nguyetPha) n2('xau', 'Thế bị nguyệt phá: sức khỏe đang lúc tổn hao, trước mắt nên nghỉ ngơi.');
      if (the.nhapMo.nhat || the.nhapMo.dong.length) n2('xau', 'Thế nhập mộ: tinh thần u uất, người trì trệ, nên vận động và cởi mở hơn.');
      if (bt && bt.hoiDauKhac) n2('xau', 'Thế động hóa hồi đầu khắc: tự mình làm tổn mình — nếp sống, thói quen đang hại sức.');
      if (bt && (bt.hoaMo || bt.hoaTuyet)) n2('xau', `Thế động hóa ${bt.hoaMo ? 'mộ' : 'tuyệt'}: sức khỏe về sau dễ sa sút nếu không đổi nếp sống.`);
      if (bt && bt.hoaThoai) n2('xau', 'Thế hóa thoái thần: sức giảm dần theo năm tháng, cần bồi dưỡng đều.');
      if (bt && bt.hoiDauSinh) n2('tot', 'Thế động hóa hồi đầu sinh: biết tự bồi dưỡng, càng giữ gìn càng khỏe.');
      if (bt && bt.hoaTien) n2('tot', 'Thế hóa tiến thần: sức khỏe về sau còn khá lên.');
      if (the.lucThan === QUAN) n2('xau', 'Quan Quỷ trì Thế: bệnh tật hoặc lo âu hay đeo theo thân, nên khám định kỳ.');
      if (the.lucThan === TT) n2('tot', 'Tử Tôn trì Thế: phúc thần ở ngay thân mình, ít bệnh, tâm an.');
      const dongCoLuc = lt => q.hao.filter(x => x.lucThan === lt && !x.the && (x.dong || x.amDong) && duLuc(x));
      const quy = dongCoLuc(QUAN).filter(x => D.khac(x.hanh, H)), phuc_ = dongCoLuc(TT);
      if (quy.length) n2('xau', `Quan Quỷ hào ${quy.map(x => x.viTri).join(', ')} động khắc Thế: đề phòng bệnh hoặc tai nạn từ bên ngoài đưa tới.`);
      if (phuc_.length) n2('tot', `Tử Tôn hào ${phuc_.map(x => x.viTri).join(', ')} động: phúc thần chế Quan Quỷ, có thuốc có thầy, gặp bệnh dễ qua.`);
      n2('thuong', `Xem thọ là việc dài nên ứng theo năm: những năm ${tranh.chi.map(tenChi).join(', ')} (lý do ở mục "Ngày, tháng nên dè chừng") là lúc nên giữ gìn sức khỏe hơn thường lệ.`);
      thoNguyen = { ten: MT.find(m => diem >= m[0])[1], loai: ketLuan.loai, loi: tl };
    }

    // bản mệnh người hỏi (tùy chọn): chỉ để tham khảo, không tính vào nhận định
    const banMenh = Number.isInteger(tuy.namSinh) ? xetBanMenh({ q, luc, nam: tuy.namSinh, dungHao, laBenh: viec.ma === 'benh' || viec.ma === 'thoNguyen' }) : null;

    return {
      lucThu: xetLucThu({ q, dungHao, phuc, the, dungLaLucThan: dungKieu === 'lucThan', kyHao: ky.coLuc && !thamSinh ? q.hao[ky.tieuBieu - 1] : null, laBenh: viec.ma === 'benh' || viec.ma === 'thoNguyen' }),   // tượng phụ, không tính vào nhận định
      banMenh, thoNguyen,   // thoNguyen: chỉ có khi loại việc là 'thoNguyen'
      loaiViec: viec.ma, tenLoaiViec: viec.ten, dungThan, nguyenThan: nguyen, kyThan: ky, cuuThan: cuu,
      ngayTranh: tranh.loi, ngayTranhChi: tranh.chi,   // ngày, tháng nên dè chừng (suy từ sinh khắc, không phải ứng kỳ của sách)
      lucHao: luc, ketLuan, loi, sinhKhac, theUng, ungKy: uk.loi, ungKyChi: uk.chi,   // ungKyChi: các chi nhắc tới trong gợi ý ứng kỳ, để tra ra ngày
    };
  }

  root.LHInterpret = { LOAI_VIEC, luan };
})(typeof window !== 'undefined' ? window : globalThis);
