// Gieo quẻ và an quẻ Lục Hào. Code thuần, không đụng DOM; cần data.js và calendar.js nạp trước. Test: test/chart.test.mjs.
// anQue() trả về một object dữ liệu thuần (JSON hóa được): giao diện chỉ việc hiển thị, lớp luận giải (giai đoạn 4) đọc lại chính object này.
(function (root) {
  const D = root.LHData, C = root.LHCalendar;

  // Các chỗ phái khác nhau gom về đây. Giá trị mặc định theo Tăng San Bốc Dịch.
  const MAC_DINH = {
    tz: 420,                        // phút lệch UTC của giờ gieo (Asia/Ho_Chi_Minh)
    doiNgay23: true,                // true: 23:00 sang ngày mới; false: 00:00 (xem calendar.js)
    thoTruongSinh: 'than',          // vòng trường sinh của hành Thổ: 'than' (theo Thủy) | 'dan' (theo Hỏa)
    amDongKhi: ['Vượng', 'Tướng'],  // hào tĩnh bị nhật xung: vượng suy theo tháng thuộc nhóm này thì là ám động, còn lại là nhật phá
  };

  // Gieo ba đồng xu bằng nguồn ngẫu nhiên an toàn: ngửa = 3, sấp = 2.
  // Tổng 6 = lão âm (động), 7 = thiếu dương, 8 = thiếu âm, 9 = lão dương (động).
  function gieoXu() {
    const b = new Uint8Array(3); root.crypto.getRandomValues(b);
    const xu = [...b].map(x => (x & 1 ? 3 : 2));
    return { xu, tong: xu[0] + xu[1] + xu[2] };
  }

  const nhan = (can, chi) => ({ can, chi, hanh: D.CHI_HANH[chi], ten: D.CAN[can] + ' ' + D.CHI[chi] });

  // Trạng thái của một chi (hào chính, hào biến hay phục thần) so với nguyệt kiến, nhật thần và tuần không.
  function trangThai(chi, cc, opt) {
    const h = D.CHI_HANH[chi], nguyet = cc.thang.chi, nhat = cc.ngay.chi, hn = D.CHI_HANH[nguyet];
    const ts = D.truongSinh(h, nhat, opt.thoTruongSinh);
    return {
      // vượng suy theo hành của tháng: đồng hành = vượng, tháng sinh hào = tướng, hào sinh tháng = hưu, hào khắc tháng = tù, tháng khắc hào = tử
      vuongSuy: { dong: 'Vượng', sinh: 'Tướng', duocSinh: 'Hưu', biKhac: 'Tù', khac: 'Tử' }[D.quanHe(hn, h)],
      lamNguyet: chi === nguyet,              // hào lâm nguyệt kiến
      nguyetPha: D.LUC_XUNG[chi] === nguyet,  // hào bị nguyệt kiến xung
      nguyetHop: D.LUC_HOP[chi] === nguyet,
      // nhật thần đối với hào: 'dong' (cùng hành), 'sinh' (nhật sinh hào), 'khac' (nhật khắc hào), 'duocSinh' (hào sinh nhật), 'biKhac' (hào khắc nhật)
      nhat: D.quanHe(D.CHI_HANH[nhat], h),
      lamNhat: chi === nhat,
      nhatXung: D.LUC_XUNG[chi] === nhat,
      nhatHop: D.LUC_HOP[chi] === nhat,
      truongSinh: ts, tenTruongSinh: D.TRUONG_SINH[ts],   // cung trường sinh của hành hào tại chi ngày (Trường Sinh, Đế Vượng, Mộ, Tuyệt…)
      tuanKhong: cc.tuanKhong.chi.includes(chi),
    };
  }

  const tomTatQue = q => ({
    khoa: q.khoa, ten: q.ten, cung: q.cung, tenCung: D.QUAI[q.cung].ten, hanhCung: D.QUAI[q.cung].hanh, loai: q.loai,
    noi: q.noi, ngoai: q.ngoai, the: q.the, ung: q.ung, lucXung: q.lucXung, lucHop: q.lucHop,
  });

  // Tam hợp cục có mặt trong quẻ. Mỗi chi của cục ghi rõ nó đến từ đâu: hào động, hào biến, hào tĩnh, nhật thần, nguyệt kiến.
  // Chỉ liệt kê khi đủ ba chi và có ít nhất một hào động. coHaoTinh = có chi chỉ nằm ở hào tĩnh (cục chưa thành ngay, phải chờ).
  // CẦN ĐỐI CHIẾU SÁCH: điều kiện "thành cục" mỗi sách nói một khác, nên ở đây chỉ liệt kê thành phần, việc kết luận để lớp luận giải.
  function timTamHop(hao, cc) {
    const kq = [];
    for (const cuc of D.TAM_HOP) {
      const thanhPhan = cuc.chi.map(chi => {
        const nguon = [];
        for (const x of hao) {
          if (x.chi === chi) nguon.push({ loai: x.dong ? 'dong' : 'tinh', hao: x.viTri });
          if (x.bien && x.bien.chi === chi) nguon.push({ loai: 'bien', hao: x.viTri });
        }
        if (cc.ngay.chi === chi) nguon.push({ loai: 'nhat' });
        if (cc.thang.chi === chi) nguon.push({ loai: 'nguyet' });
        return { chi, nguon };
      });
      if (thanhPhan.some(t => !t.nguon.length) || !thanhPhan.some(t => t.nguon.some(n => n.loai === 'dong'))) continue;
      kq.push({ hanh: cuc.hanh, ten: D.HANH[cuc.hanh] + ' cục', thanhPhan, coHaoTinh: thanhPhan.some(t => t.nguon.every(n => n.loai === 'tinh')) });
    }
    return kq;
  }

  // An quẻ.
  //   dauVao.hao      : 6 số 6/7/8/9, từ hào sơ lên hào thượng
  //   dauVao.thoiGian : {y, m, d, h, mi} giờ dân dụng lúc gieo (bỏ trống = bây giờ)
  //   dauVao.cauHoi, dauVao.tuyChon (xem MAC_DINH)
  function anQue(dauVao) {
    const opt = Object.assign({}, MAC_DINH, dauVao.tuyChon), gieo = dauVao.hao;
    if (!Array.isArray(gieo) || gieo.length !== 6 || gieo.some(v => ![6, 7, 8, 9].includes(v))) throw new Error('Cần đủ 6 hào, mỗi hào là 6, 7, 8 hoặc 9');
    const thoiGian = dauVao.thoiGian || C.bayGio(opt.tz), cc = C.canChi(thoiGian, opt);
    for (const k of ['nam', 'thang', 'ngay', 'gio']) cc[k].ten = D.tenCanChi(cc[k]);
    cc.tuanKhong.tuan.ten = D.tenCanChi(cc.tuanKhong.tuan);

    const chu = D.timQue(gieo.map(v => v % 2)), coDong = gieo.some(v => v === 6 || v === 9);
    const bien = coDong ? D.timQue(gieo.map(v => (v === 6 ? 1 : v === 9 ? 0 : v % 2))) : null;
    const hanhCung = D.QUAI[chu.cung].hanh, thuan = D.QUE[chu.cung * 8];   // lục thân của mọi hào (kể cả hào biến, phục thần) đều theo cung quẻ chủ
    const mot = (g, c) => { const x = nhan(g.can, g.chi); x.lucThan = D.lucThan(hanhCung, x.hanh); x.tenLucThan = D.LUC_THAN[x.lucThan]; x.trangThai = trangThai(g.chi, c, opt); return x; };

    const hao = gieo.map((v, i) => {
      const x = mot(chu.napGiap[i], cc), dong = v === 6 || v === 9, tt = x.trangThai;
      const lucThu = (D.LUC_THU_KHOI[cc.ngay.can] + i) % 6;
      Object.assign(x, {
        viTri: i + 1, giaTri: v, duong: v % 2 === 1, dong, lucThu, tenLucThu: D.LUC_THU[lucThu], the: chu.the === i + 1, ung: chu.ung === i + 1,
        // hào tĩnh bị nhật thần xung: vượng tướng thì thành ám động, hưu tù thì là nhật phá
        amDong: !dong && tt.nhatXung && opt.amDongKhi.includes(tt.vuongSuy),
        nhatPha: !dong && tt.nhatXung && !opt.amDongKhi.includes(tt.vuongSuy),
        bien: null, phucThan: null,
      });
      if (dong) {
        const b = mot(bien.napGiap[i], cc);
        Object.assign(b, {
          duong: !x.duong,
          hoaTien: D.HOA_TIEN[x.chi] === b.chi, hoaThoai: D.HOA_TIEN[b.chi] === x.chi,
          hoiDauSinh: D.sinh(b.hanh, x.hanh), hoiDauKhac: D.khac(b.hanh, x.hanh),
        });
        x.bien = b;
      }
      return x;
    });

    // Phục thần: lục thân nào quẻ chủ không có thì mượn ở quẻ bát thuần của cung, nằm phục dưới hào cùng vị trí (phi thần).
    // Nếu quẻ thuần có hai hào cùng lục thân ấy thì ghi cả hai.
    const thieu = [0, 1, 2, 3, 4].filter(lt => !hao.some(x => x.lucThan === lt));
    thuan.napGiap.forEach((g, i) => { const p = mot(g, cc); if (thieu.includes(p.lucThan)) hao[i].phucThan = p; });

    return {
      phienBan: 1, cauHoi: dauVao.cauHoi || '', thoiGian, tuyChon: opt, haoGieo: gieo.slice(), canChi: cc,
      queChu: tomTatQue(chu),
      queBien: bien && Object.assign(tomTatQue(bien), { hao: bien.napGiap.map((g, i) => Object.assign(mot(g, cc), { viTri: i + 1, duong: !!bien.hao[i] })) }),
      hao, lucThanThieu: thieu, tamHop: timTamHop(hao, cc),
      luanGiai: null,   // chỗ nối giai đoạn 4: lớp luận giải sẽ điền Dụng thần, Nguyên/Kỵ/Cừu thần và lời luận vào đây
    };
  }

  root.LHChart = { MAC_DINH, gieoXu, anQue };
})(typeof window !== 'undefined' ? window : globalThis);
